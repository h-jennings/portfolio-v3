import {
  BufferAttribute,
  BufferGeometry,
  GLSL3,
  HalfFloatType,
  type IUniform,
  Mesh,
  NoBlending,
  OrthographicCamera,
  RawShaderMaterial,
  Scene,
  type Texture,
  Vector2,
  Vector3,
  type WebGLRenderer,
  WebGLRenderTarget,
} from 'three';
import {
  advectShader,
  divergenceShader,
  pressureShader,
  projectShader,
  splatShader,
  vertexShader,
} from './shaders';

export const createPass = <Uniforms extends Record<string, IUniform>>(
  fragmentShader: string,
  uniforms: Uniforms,
) => {
  const material = new RawShaderMaterial({
    vertexShader,
    fragmentShader,
    uniforms,
    glslVersion: GLSL3,
    blending: NoBlending,
    depthTest: false,
    depthWrite: false,
  });
  return { material, uniforms };
};

export class FullscreenQuad {
  private camera = new OrthographicCamera();
  private scene = new Scene();
  private geometry = new BufferGeometry();
  private mesh: Mesh<BufferGeometry, RawShaderMaterial>;

  constructor(material: RawShaderMaterial) {
    this.geometry.setAttribute(
      'position',
      new BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3),
    );
    this.mesh = new Mesh(this.geometry, material);
    this.mesh.frustumCulled = false;
    this.scene.add(this.mesh);
  }

  render(
    gl: WebGLRenderer,
    material: RawShaderMaterial,
    target: WebGLRenderTarget | null,
  ) {
    this.mesh.material = material;
    gl.setRenderTarget(target);
    gl.render(this.scene, this.camera);
  }

  dispose() {
    this.geometry.dispose();
  }
}

const COLUMNS = 160;
const PRESSURE_STEPS = 14;

class DoubleTarget {
  read: WebGLRenderTarget;
  write: WebGLRenderTarget;

  constructor(columns: number, rows: number) {
    const options = { type: HalfFloatType, depthBuffer: false };
    this.read = new WebGLRenderTarget(columns, rows, options);
    this.write = new WebGLRenderTarget(columns, rows, options);
  }

  swap() {
    [this.read, this.write] = [this.write, this.read];
  }

  dispose() {
    this.read.dispose();
    this.write.dispose();
  }
}

export interface Stroke {
  x: number;
  y: number;
  dx: number;
  dy: number;
}

export class Fluid {
  private aspect: number;
  private velocity: DoubleTarget;
  private wake: DoubleTarget;
  private pressure: DoubleTarget;
  private divergence: WebGLRenderTarget;
  private passes;

  constructor(
    private gl: WebGLRenderer,
    private quad: FullscreenQuad,
    width: number,
    height: number,
  ) {
    const rows = Math.max(32, Math.round((COLUMNS * height) / width));
    const uTexel = { value: new Vector2(1 / COLUMNS, 1 / rows) };
    const texture = (): IUniform<Texture | null> => ({ value: null });

    this.aspect = width / height;
    this.velocity = new DoubleTarget(COLUMNS, rows);
    this.wake = new DoubleTarget(COLUMNS, rows);
    this.pressure = new DoubleTarget(COLUMNS, rows);
    this.divergence = new WebGLRenderTarget(COLUMNS, rows, {
      type: HalfFloatType,
      depthBuffer: false,
    });
    this.passes = {
      advect: createPass(advectShader, {
        uTexel,
        uVelocity: texture(),
        uSource: texture(),
        uDelta: { value: 0 },
        uDecay: { value: 0 },
        uViscosity: { value: 0 },
      }),
      splat: createPass(splatShader, {
        uTexel,
        uSource: texture(),
        uPoint: { value: new Vector2() },
        uAspect: { value: this.aspect },
        uForce: { value: new Vector3() },
        uRadius: { value: 0 },
      }),
      divergence: createPass(divergenceShader, {
        uTexel,
        uVelocity: texture(),
      }),
      pressure: createPass(pressureShader, {
        uTexel,
        uPressure: texture(),
        uDivergence: texture(),
      }),
      project: createPass(projectShader, {
        uTexel,
        uPressure: texture(),
        uVelocity: texture(),
      }),
    };
  }

  get velocityTexture() {
    return this.velocity.read.texture;
  }

  get wakeTexture() {
    return this.wake.read.texture;
  }

  push({ x, y, dx, dy }: Stroke) {
    this.splat(this.velocity, x, y, 0.013, dx * 1.5, dy * 1.5);
    this.splat(
      this.wake,
      x,
      y,
      0.0065,
      Math.min(0.12, Math.hypot(dx, dy) * 0.008),
      0,
    );
  }

  step(delta: number) {
    const { divergence, pressure, project } = this.passes;

    this.advect(this.velocity, delta, 0.7, 0.22);

    divergence.uniforms.uVelocity.value = this.velocityTexture;
    this.quad.render(this.gl, divergence.material, this.divergence);

    pressure.uniforms.uDivergence.value = this.divergence.texture;
    for (let i = 0; i < PRESSURE_STEPS; i++) {
      pressure.uniforms.uPressure.value = this.pressure.read.texture;
      this.quad.render(this.gl, pressure.material, this.pressure.write);
      this.pressure.swap();
    }

    project.uniforms.uPressure.value = this.pressure.read.texture;
    project.uniforms.uVelocity.value = this.velocityTexture;
    this.quad.render(this.gl, project.material, this.velocity.write);
    this.velocity.swap();

    this.advect(this.wake, delta, 0.55, 0.03);
  }

  dispose() {
    this.velocity.dispose();
    this.wake.dispose();
    this.pressure.dispose();
    this.divergence.dispose();
    for (const pass of Object.values(this.passes)) pass.material.dispose();
  }

  private advect(
    target: DoubleTarget,
    delta: number,
    decay: number,
    viscosity: number,
  ) {
    const { material, uniforms } = this.passes.advect;
    uniforms.uVelocity.value = this.velocityTexture;
    uniforms.uSource.value = target.read.texture;
    uniforms.uDelta.value = delta;
    uniforms.uDecay.value = decay;
    uniforms.uViscosity.value = viscosity;
    this.quad.render(this.gl, material, target.write);
    target.swap();
  }

  private splat(
    target: DoubleTarget,
    x: number,
    y: number,
    radius: number,
    fx: number,
    fy: number,
  ) {
    const { material, uniforms } = this.passes.splat;
    uniforms.uSource.value = target.read.texture;
    uniforms.uPoint.value.set(x, y);
    uniforms.uForce.value.set(fx, fy, 0);
    uniforms.uRadius.value = radius;
    this.quad.render(this.gl, material, target.write);
    target.swap();
  }
}
