// Shared sky and lighting for the 3D viewers: midday for the light theme, dusk for the dark theme.
// Colours are linear values (set with THREE.LinearSRGBColorSpace) so the sky horizon matches the fog exactly.
export const LOOKS = {
  day: {
    skyTop: '#4f86c6', horizon: '#dde6ea', glow: '#fff4dc', sunColor: '#fff6ea', sunDir: [-0.5, 0.72, 0.48],
    sunI: 3.0, hemiSky: '#cfe2ff', hemiGround: '#8a8170', hemiI: 0.55, exposure: 0.9, lit: 0, lamps: 0,
    water: '#3b7381', env: { top: '#5d93cf', horizon: '#e6edf0', ground: '#7a7563' }, envSun: 6, cloud: 0.85, cloudLight: 0.82,
  },
  dusk: {
    skyTop: '#16264a', horizon: '#d89a74', glow: '#ff9d55', sunColor: '#ffb27a', sunDir: [-0.42, 0.1, -0.9],
    sunI: 1.7, hemiSky: '#6a7cab', hemiGround: '#3a342e', hemiI: 0.95, exposure: 1.18, lit: 1, lamps: 1,
    water: '#1b2d3a', env: { top: '#22355c', horizon: '#a08c84', ground: '#262421' }, envSun: 3, cloud: 0.7, cloudLight: 0.08,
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
uniform float uCloud;      // cloud cover, 0 = clear
uniform float uCloudLight; // 1 = white clouds (midday), 0 = clouds take the horizon colour (dusk)
varying vec3 vDir;
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float vnoise(vec2 p) {
  vec2 i = floor(p), f = fract(p), u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
}
float fbm(vec2 p) {
  float v = 0.0, a = 0.5;
  for (int i = 0; i < 5; i++) { v += a * vnoise(p); p = p * 2.03 + 17.0; a *= 0.5; }
  return v;
}
void main() {
  vec3 d = normalize(vDir);
  float h = d.y;
  vec3 col = mix(uHorizon, uTop, pow(smoothstep(0.0, 0.62, h), 0.6));
  float sd = max(dot(d, normalize(uSunDir)), 0.0);
  col = mix(col, uGlow, pow(sd, 7.0) * 0.55 * (1.0 - smoothstep(0.0, 0.6, h)));
  col += uSun * smoothstep(0.99968, 0.99985, sd);
  // Fair-weather cumulus: noise on a flat cloud layer, thinning toward the horizon so it meets the fog cleanly.
  if (h > 0.0 && uCloud > 0.0) {
    vec2 uv = d.xz / (h + 0.1) * 1.15;
    float c = smoothstep(0.5, 0.78, fbm(uv + vec2(7.1, 2.3))) * uCloud * smoothstep(0.03, 0.22, h);
    float shade = smoothstep(0.35, 0.9, fbm(uv * 2.4 + 11.0));
    vec3 cc = mix(uHorizon, vec3(1.0), uCloudLight) * (0.84 + 0.16 * shade);
    cc = mix(cc, uGlow, pow(sd, 3.0) * 0.55);
    col = mix(col, cc, c * 0.92);
  }
  if (h < 0.0) col = uHorizon;
  gl_FragColor = vec4(col, 1.0);
}`;
