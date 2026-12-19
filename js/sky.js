// Shared sky and lighting for the 3D viewers: midday for the light theme, dusk for the dark theme.
// Colours are linear values (set with THREE.LinearSRGBColorSpace) so the sky horizon matches the fog exactly.
export const LOOKS = {
  day: {
    skyTop: '#4f86c6', horizon: '#dde6ea', glow: '#fff4dc', sunColor: '#fff6ea', sunDir: [-0.5, 0.72, 0.48],
    sunI: 3.0, hemiSky: '#cfe2ff', hemiGround: '#8a8170', hemiI: 0.55, exposure: 0.9, lit: 0, lamps: 0,
    water: '#3b7381', env: { top: '#5d93cf', horizon: '#e6edf0', ground: '#7a7563' }, envSun: 6,
  },
  dusk: {
    skyTop: '#16264a', horizon: '#d89a74', glow: '#ff9d55', sunColor: '#ffb27a', sunDir: [-0.42, 0.1, -0.9],
    sunI: 1.7, hemiSky: '#6a7cab', hemiGround: '#3a342e', hemiI: 0.95, exposure: 1.18, lit: 1, lamps: 1,
    water: '#1b2d3a', env: { top: '#22355c', horizon: '#a08c84', ground: '#262421' }, envSun: 3,
  },
};

export const SKY_VS = /* glsl */ `
varying vec3 vDir;
void main() {
  vDir = position;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;
// Not tone mapped, so the horizon matches the fog colour exactly (three.js applies fog after tone mapping).
export const SKY_FS = /* glsl */ `
uniform vec3 uTop;
uniform vec3 uHorizon;
uniform vec3 uGlow;
uniform vec3 uSun;
uniform vec3 uSunDir;
varying vec3 vDir;
void main() {
  vec3 d = normalize(vDir);
  float h = d.y;
  vec3 col = mix(uHorizon, uTop, pow(smoothstep(0.0, 0.62, h), 0.6));
  float sd = max(dot(d, normalize(uSunDir)), 0.0);
  col = mix(col, uGlow, pow(sd, 7.0) * 0.55 * (1.0 - smoothstep(0.0, 0.6, h)));
  col += uSun * smoothstep(0.99968, 0.99985, sd);
  if (h < 0.0) col = uHorizon;
  gl_FragColor = vec4(col, 1.0);
}`;
