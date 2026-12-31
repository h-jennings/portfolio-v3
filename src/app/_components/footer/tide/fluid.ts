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
const MIN_ROWS = 32;
const ROW_STEP = 8;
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

  setSize(columns: number, rows: number) {
    this.read.setSize(columns, rows);
    this.write.setSize(columns, rows);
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
  private rows = MIN_ROWS;
  private texel = new Vector2(1 / COLUMNS, 1 / MIN_ROWS);
  private velocity = new DoubleTarget(COLUMNS, MIN_ROWS);
  private wake = new DoubleTarget(COLUMNS, MIN_ROWS);
  private pressure = new DoubleTarget(COLUMNS, MIN_ROWS);
  private divergence = new WebGLRenderTarget(COLUMNS, MIN_ROWS, {
    type: HalfFloatType,
    depthBuffer: false,
  });
  private passes;

  constructor(
    private gl: WebGLRenderer,
    private quad: FullscreenQuad,
  ) {
    const uTexel = { value: this.texel };
    const texture = (): IUniform<Texture | null> => ({ value: null });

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
        uAspect: { value: 1 },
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

  resize(width: number, height: number) {
    this.passes.splat.uniforms.uAspect.value = width / height;

    const ideal = (COLUMNS * height) / width;
    const rows = Math.max(MIN_ROWS, Math.round(ideal / ROW_STEP) * ROW_STEP);
    if (rows === this.rows) return;

    this.rows = rows;
    this.texel.set(1 / COLUMNS, 1 / rows);
    this.velocity.setSize(COLUMNS, rows);
    this.wake.setSize(COLUMNS, rows);
    this.pressure.setSize(COLUMNS, rows);
    this.divergence.setSize(COLUMNS, rows);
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
    uniforms.uViscosity.value = 1 - Math.pow(1 - viscosity, delta * 60);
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
