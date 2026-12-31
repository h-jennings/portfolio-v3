'use client';
import { colorScheme } from '@/app/_theme/color-scheme';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { usePreference } from '@ui-sdk/react/preferences';
import * as React from 'react';
import { Color, LinearSRGBColorSpace, type Texture, Vector2 } from 'three';
import { createPass, Fluid, FullscreenQuad } from './fluid';
import { tideShader } from './shaders';

const REST_LIFT = 34;
const MAX_PULL = 130;
const NEAR_END = 100;
const DARK_QUERY = '(prefers-color-scheme: dark)';

interface TideCanvasProps {
  pageRef: React.RefObject<HTMLDivElement | null>;
  artRef: React.RefObject<HTMLDivElement | null>;
  active: boolean;
  still: boolean;
}

export default function TideCanvas({
  active,
  still,
  ...refs
}: TideCanvasProps) {
  return (
    <Canvas
      aria-hidden
      dpr={[1, 2]}
      frameloop={active && !still ? 'always' : 'demand'}
      gl={{ alpha: true, antialias: false, depth: false, stencil: false }}
      style={{ pointerEvents: 'none' }}
    >
      <Tide active={active} still={still} {...refs} />
    </Canvas>
  );
}

const Tide = ({ pageRef, artRef, active, still }: TideCanvasProps) => {
  const gl = useThree((state) => state.gl);
  const size = useThree((state) => state.size);
  const invalidate = useThree((state) => state.invalidate);
  const { value: theme } = usePreference(colorScheme);
  const sim = React.useRef<Simulation | null>(null);

  React.useEffect(() => {
    const next = createSimulation(gl);
    sim.current = next;
    invalidate();
    return () => {
      sim.current = null;
      next.dispose();
    };
  }, [gl, invalidate]);

  React.useEffect(() => {
    sim.current?.resize(size.width, size.height);
    invalidate();
  }, [gl, size.width, size.height, invalidate]);

  React.useEffect(() => {
    const read = () => {
      const art = artRef.current;
      if (art == null || sim.current == null) return;
      const styles = getComputedStyle(art);
      const { uInk, uMuted, uAccent } = sim.current.tide.uniforms;
      setColor(uInk.value, styles, '--colors-slate12');
      setColor(uMuted.value, styles, '--colors-slate8');
      setColor(uAccent.value, styles, '--colors-gold9');
      invalidate();
    };
    read();
    const query = window.matchMedia(DARK_QUERY);
    query.addEventListener('change', read);
    return () => query.removeEventListener('change', read);
  }, [gl, artRef, theme, invalidate]);

  const input = React.useRef(createInput());

  React.useEffect(() => {
    if (still) return;
    return listen(input.current);
  }, [still]);

  React.useEffect(() => {
    invalidate();
  }, [active, invalidate]);

  React.useEffect(() => {
    if (still) return;
    const page = pageRef.current;
    return () => {
      page?.style.removeProperty('translate');
      document.documentElement.style.removeProperty('overscroll-behavior-y');
    };
  }, [still, pageRef]);

  useFrame((state, frameDelta) => {
    const art = artRef.current;
    const page = pageRef.current;
    if (art == null || page == null || sim.current == null) return;

    const { quad, fluid, tide } = sim.current;
    const delta = Math.min(frameDelta, 1 / 30);
    const rect = art.getBoundingClientRect();
    const m = input.current;

    if (still) {
      m.level = 1;
    } else {
      if (performance.now() - m.pulledAt > 90) m.pull *= Math.exp(-delta * 5);
      const shown = clamp((window.innerHeight - rect.top) / rect.height);
      const lift = (isAtEnd() ? REST_LIFT : 0) + m.pull;
      for (let i = 0; i < 2; i++) {
        const dt = delta / 2;
        m.liftSpeed += ((lift - m.lift) * 95 - m.liftSpeed * 17) * dt;
        m.lift += m.liftSpeed * dt;
        m.levelSpeed += ((shown - m.level) * 45 - m.levelSpeed * 11) * dt;
        m.level += m.levelSpeed * dt;
      }
      // Off screen, keep drawing until the water has drained out of the canvas.
      if (!active && !isSettled(m)) invalidate();

      // The browser's own bounce would fight the stretch.
      document.documentElement.style.overscrollBehaviorY =
        active && distanceToEnd() < NEAR_END ? 'none' : '';

      if (Math.abs(m.lift) < 0.1) page.style.removeProperty('translate');
      else page.style.translate = `0 ${(-m.lift).toFixed(2)}px`;

      if (m.pointer != null) {
        const canvas = gl.domElement.getBoundingClientRect();
        m.follower ??= { ...m.pointer };
        const follow = 1 - Math.exp(-delta * 9);
        const dx = (m.pointer.x - m.follower.x) * follow;
        const dy = (m.pointer.y - m.follower.y) * follow;
        m.follower.x += dx;
        m.follower.y += dy;
        const x = (m.follower.x - canvas.left) / canvas.width;
        const y = 1 - (m.follower.y - canvas.top) / canvas.height;
        if (Math.hypot(dx, dy) > 0.05 && y > -0.1 && y < 1.1) {
          fluid.push({ x, y, dx, dy: -dy });
        }
      }
      fluid.step(delta);
    }

    const { uniforms } = tide;
    uniforms.uVelocity.value = fluid.velocityTexture;
    uniforms.uWake.value = fluid.wakeTexture;
    uniforms.uPixelRatio.value = state.viewport.dpr;
    uniforms.uTime.value = still ? 20 : state.clock.elapsedTime + 20;
    uniforms.uLevel.value = Math.max(0, m.level * rect.height + m.lift);
    quad.render(gl, tide.material, null);
  }, 1);

  return null;
};

type Simulation = ReturnType<typeof createSimulation>;

const createSimulation = (gl: ConstructorParameters<typeof Fluid>[0]) => {
  const tide = createPass(tideShader, {
    uTexel: { value: new Vector2() },
    uVelocity: { value: null as Texture | null },
    uWake: { value: null as Texture | null },
    uSize: { value: new Vector2(1, 1) },
    uPixelRatio: { value: 1 },
    uTime: { value: 0 },
    uLevel: { value: 0 },
    uInk: { value: new Color() },
    uMuted: { value: new Color() },
    uAccent: { value: new Color() },
  });
  const quad = new FullscreenQuad(tide.material);
  const fluid = new Fluid(gl, quad);

  return {
    tide,
    quad,
    fluid,
    resize: (width: number, height: number) => {
      tide.uniforms.uSize.value.set(width, height);
      fluid.resize(width, height);
    },
    dispose: () => {
      fluid.dispose();
      quad.dispose();
      tide.material.dispose();
    },
  };
};

interface Point {
  x: number;
  y: number;
}

const createInput = () => ({
  lift: 0,
  liftSpeed: 0,
  level: 0,
  levelSpeed: 0,
  pull: 0,
  pulledAt: 0,
  pointer: null as Point | null,
  follower: null as Point | null,
});

const listen = (input: ReturnType<typeof createInput>) => {
  const controller = new AbortController();
  const options = { passive: true, signal: controller.signal };
  let touchY = 0;

  const pull = (distance: number) => {
    input.pull = clamp(
      input.pull + distance * (1 - input.pull / MAX_PULL),
      0,
      MAX_PULL,
    );
    input.pulledAt = performance.now();
  };

  window.addEventListener(
    'pointermove',
    (event) => {
      input.pointer = { x: event.clientX, y: event.clientY };
    },
    options,
  );
  window.addEventListener(
    'wheel',
    (event) => {
      if (event.deltaY > 0 && isAtEnd()) pull(event.deltaY * 0.22);
    },
    options,
  );
  window.addEventListener(
    'touchstart',
    (event) => {
      touchY = event.touches[0]?.clientY ?? 0;
    },
    options,
  );
  window.addEventListener(
    'touchmove',
    (event) => {
      const y = event.touches[0]?.clientY ?? touchY;
      if (y < touchY && isAtEnd()) pull((touchY - y) * 0.5);
      touchY = y;
    },
    options,
  );

  return () => controller.abort();
};

const setColor = (color: Color, styles: CSSStyleDeclaration, name: string) => {
  color.setStyle(styles.getPropertyValue(name).trim(), LinearSRGBColorSpace);
};

const distanceToEnd = () =>
  document.documentElement.scrollHeight - window.innerHeight - window.scrollY;

const isAtEnd = () => distanceToEnd() <= 3;

const isSettled = (input: ReturnType<typeof createInput>) =>
  input.level < 0.002 &&
  Math.abs(input.levelSpeed) < 0.01 &&
  Math.abs(input.lift) < 0.1 &&
  Math.abs(input.liftSpeed) < 1;

const clamp = (value: number, min = 0, max = 1) =>
  Math.min(max, Math.max(min, value));
