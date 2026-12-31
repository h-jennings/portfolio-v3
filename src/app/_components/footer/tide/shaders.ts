export const vertexShader = /* glsl */ `
in vec3 position;
out vec2 vUv;
void main() {
  vUv = position.xy * 0.5 + 0.5;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}`;

const header = /* glsl */ `
precision highp float;
in vec2 vUv;
out vec4 fragColor;
uniform vec2 uTexel;
`;

export const advectShader = /* glsl */ `${header}
uniform sampler2D uVelocity;
uniform sampler2D uSource;
uniform float uDelta;
uniform float uDecay;
uniform float uViscosity;
void main() {
  vec2 from = vUv - uDelta * texture(uVelocity, vUv).xy * uTexel;
  vec4 center = texture(uSource, from);
  vec4 around = 0.25 * (
    texture(uSource, from + vec2(uTexel.x, 0.0)) +
    texture(uSource, from - vec2(uTexel.x, 0.0)) +
    texture(uSource, from + vec2(0.0, uTexel.y)) +
    texture(uSource, from - vec2(0.0, uTexel.y))
  );
  fragColor = mix(center, around, uViscosity) / (1.0 + uDecay * uDelta);
}`;

export const splatShader = /* glsl */ `${header}
uniform sampler2D uSource;
uniform vec2 uPoint;
uniform float uAspect;
uniform vec3 uForce;
uniform float uRadius;
void main() {
  vec2 offset = (vUv - uPoint) * vec2(uAspect, 1.0);
  float falloff = exp(-dot(offset, offset) / uRadius);
  fragColor = vec4(texture(uSource, vUv).xyz + uForce * falloff, 1.0);
}`;

export const divergenceShader = /* glsl */ `${header}
uniform sampler2D uVelocity;
void main() {
  float dx = texture(uVelocity, vUv + vec2(uTexel.x, 0.0)).x - texture(uVelocity, vUv - vec2(uTexel.x, 0.0)).x;
  float dy = texture(uVelocity, vUv + vec2(0.0, uTexel.y)).y - texture(uVelocity, vUv - vec2(0.0, uTexel.y)).y;
  fragColor = vec4(0.5 * (dx + dy), 0.0, 0.0, 1.0);
}`;

export const pressureShader = /* glsl */ `${header}
uniform sampler2D uPressure;
uniform sampler2D uDivergence;
void main() {
  float sum =
    texture(uPressure, vUv + vec2(uTexel.x, 0.0)).x +
    texture(uPressure, vUv - vec2(uTexel.x, 0.0)).x +
    texture(uPressure, vUv + vec2(0.0, uTexel.y)).x +
    texture(uPressure, vUv - vec2(0.0, uTexel.y)).x;
  fragColor = vec4(0.25 * (sum - texture(uDivergence, vUv).x), 0.0, 0.0, 1.0);
}`;

export const projectShader = /* glsl */ `${header}
uniform sampler2D uPressure;
uniform sampler2D uVelocity;
void main() {
  vec2 gradient = 0.5 * vec2(
    texture(uPressure, vUv + vec2(uTexel.x, 0.0)).x - texture(uPressure, vUv - vec2(uTexel.x, 0.0)).x,
    texture(uPressure, vUv + vec2(0.0, uTexel.y)).x - texture(uPressure, vUv - vec2(0.0, uTexel.y)).x
  );
  fragColor = vec4(texture(uVelocity, vUv).xy - gradient, 0.0, 1.0);
}`;

export const tideShader = /* glsl */ `${header}
uniform sampler2D uVelocity;
uniform sampler2D uWake;
uniform vec2 uSize;
uniform float uPixelRatio;
uniform float uTime;
uniform float uLevel;
uniform vec3 uInk;
uniform vec3 uMuted;
uniform vec3 uAccent;

const float CELL = 3.0;

float bayer2(vec2 a) { a = floor(a); return fract(a.x / 2.0 + a.y * a.y * 0.75); }
float bayer4(vec2 a) { return bayer2(0.5 * a) * 0.25 + bayer2(a); }
float bayer8(vec2 a) { return bayer4(0.5 * a) * 0.25 + bayer2(a) + 0.0078; }

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
    mix(hash(i + vec2(0.0, 1.0)), hash(i + 1.0), f.x),
    f.y
  );
}
float fbm(vec2 p) {
  return 0.53 * noise(p) + 0.28 * noise(p * 2.1 + 7.0) + 0.19 * noise(p * 4.3 + 3.0);
}

void main() {
  vec2 id = floor(gl_FragCoord.xy / uPixelRatio / CELL);
  vec2 cell = (id + 0.5) * CELL;
  vec2 uv = cell / uSize;
  float wake = texture(uWake, uv).x;
  vec2 p = cell - texture(uVelocity, uv).xy * 1.2;

  float swell =
    0.65 * noise(vec2(p.x * 0.0036 + uTime * 0.03, uTime * 0.08)) +
    0.35 * noise(vec2(p.x * 0.009 - uTime * 0.05, uTime * 0.12 + 9.0));
  float surface = uLevel * (0.42 + 0.72 * swell) + wake * 26.0;
  float depth = (surface - cell.y) / max(uLevel * 0.95, 1.0);

  float body = smoothstep(0.0, 1.0, depth) * 1.1 + smoothstep(0.0, 0.03, depth) * 0.08;
  body *= 0.42 + 0.9 * fbm(p * 0.0075 + vec2(uTime * 0.025, -uTime * 0.03));
  body = min(body, 0.68);

  float hollow = smoothstep(0.1, 0.8, wake);
  float rim = smoothstep(0.03, 0.22, wake) * (1.0 - hollow) * step(0.0, depth);
  body = body * (1.0 - hollow * 0.9) + rim * 0.1;

  vec3 color = mix(uMuted, uInk, smoothstep(0.08, 0.7, body) * 0.82);
  color = mix(color, uAccent, smoothstep(0.35, 1.0, rim) * 0.75);
  float on = step(bayer8(id), body) * step(0.001, body);
  fragColor = vec4(color * on, on);
}`;
