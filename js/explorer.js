// Project explorer: a cut-block site model with survey contours, soil strata on the section faces,
// and one massing model per project. Labels are real buttons positioned over the canvas.
import * as THREE from './lib/three.js';
import { fbm, mulberry32, clamp, lerp, smoothstep, easeInOutCubic } from './noise.js';
import { ARCHETYPES, pickWeighted, isGlass } from './buildings.js';
import { TEX, worldMapped } from './materials.js';

const SIZE = 260;
const HALF = SIZE / 2;
const RES = 200;
const BASE_Y = -16;
const SEA_Z = 74;
const RESERVOIR_Y = 12;
const DAM_Z = -92;
const BRIDGE_Z = 14;

const THEMES = {
  dark: {
    bg: '#10151D', low: '#17242d', mid: '#1c2b34', high: '#2b3a43', contour: '#31505f', index: '#5a7f93',
    grid: '#1f2d3b', waterDeep: '#0c2537', waterShallow: '#164863', mass: '#d5dee8', road: '#FFC23D',
    context: '#71808f', contextGlass: '#4d7391',
    accent: '#FFC23D', strata: ['#3c3329', '#30302d', '#4a3f33', '#262b33'], hemiSky: '#c8d6f0', hemiGround: '#1a1f26',
    hemiI: 1.05, sunI: 1.7,
  },
  light: {
    bg: '#F6F6F4', low: '#e7e9de', mid: '#dadfcb', high: '#ccc7ad', contour: '#bba383', index: '#8e6e48',
    grid: '#d6dad3', waterDeep: '#86b9d6', waterShallow: '#b3d6e8', mass: '#ffffff', road: '#cf6a1d',
    context: '#e1e3de', contextGlass: '#b6cbda',
    accent: '#F4B71E', strata: ['#8e7b5d', '#a8936f', '#c3af8c', '#8c8e8b'], hemiSky: '#ffffff', hemiGround: '#8c8e86',
    hemiI: 1.25, sunI: 1.45,
  },
};

// Cartographic hillshade convention: light from the northwest (azimuth 315°) at 45° altitude.
const LIGHT_DIR = new THREE.Vector3(-0.5, 0.707, -0.5).normalize();

export const riverX = (z) => 16 * Math.sin(z * 0.028) + 7 * Math.sin(z * 0.071 + 1.7) - 6;
const shoreZ = (x) => SEA_Z + 6 * Math.sin(x * 0.045) + 4 * Math.sin(x * 0.11 + 2);

// Graded pads for the interchange, treatment plant and the reclaimed port yard.
const PADS = [
  { kind: 'circle', x: 66, z: -6, r: 24, blend: 12, level: 6 },
  { kind: 'circle', x: 40, z: 52, r: 17, blend: 10, level: 3 },
  { kind: 'rect', x: -47, z: 76, hw: 31, hz: 15, blend: 8, level: 1.4 },
];

export function heightAt(x, z) {
  const north = smoothstep(-30, -125, z);
  let h = 3 + fbm(x * 0.016 + 3.1, z * 0.016 - 1.7, 5) * 12 + north * (12 + 24 * fbm(x * 0.028 + 9, z * 0.028 + 4, 4));
  const dr = Math.abs(x - riverX(z));
  const floor = 2.4 + north * 8;
  h = lerp(floor, h, smoothstep(5, 34 + north * 10, dr));
  h = lerp(h, -2.4, 1 - smoothstep(3.6, 7, dr));
  const sz = shoreZ(x);
  h = lerp(h, -7, smoothstep(sz - 14, sz + 8, z));
  for (const p of PADS) {
    const d = p.kind === 'circle'
      ? Math.hypot(x - p.x, z - p.z) - p.r
      : Math.hypot(Math.max(Math.abs(x - p.x) - p.hw, 0), Math.max(Math.abs(z - p.z) - p.hz, 0));
    h = lerp(h, p.level, 1 - smoothstep(0, p.blend, Math.max(d, 0)));
  }
  return h;
}

const TERRAIN_VS = /* glsl */ `
varying vec3 vPos;
varying vec3 vN;
void main() {
  vec4 w = modelMatrix * vec4(position, 1.0);
  vPos = w.xyz;
  vN = normalize(mat3(modelMatrix) * normal);
  gl_Position = projectionMatrix * viewMatrix * w;
}`;

const TERRAIN_FS = /* glsl */ `
uniform vec3 uLow;
uniform vec3 uMid;
uniform vec3 uHigh;
uniform vec3 uContour;
uniform vec3 uIndex;
uniform vec3 uGrid;
uniform vec3 uLightDir;
varying vec3 vPos;
varying vec3 vN;
float lineAA(float v, float interval, float w) {
  float f = v / interval;
  float d = abs(fract(f - 0.5) - 0.5) / max(fwidth(f), 1e-4);
  return 1.0 - smoothstep(w * 0.5, w * 0.5 + 1.0, d);
}
void main() {
  vec3 n = normalize(vN);
  float h = vPos.y;
  vec3 col = mix(uLow, uMid, smoothstep(0.0, 14.0, h));
  col = mix(col, uHigh, smoothstep(14.0, 36.0, h));
  col *= 0.62 + 0.5 * max(dot(n, normalize(uLightDir)), 0.0);
  col = mix(col, uContour, lineAA(h, 2.0, 0.9) * 0.75);
  col = mix(col, uIndex, lineAA(h, 10.0, 1.5) * 0.9);
  vec2 gp = vPos.xz / 20.0;
  vec2 g = abs(fract(gp - 0.5) - 0.5) / max(fwidth(gp), vec2(1e-4));
  float grid = 1.0 - min(min(g.x, g.y), 1.0);
  col = mix(col, uGrid, grid * 0.45);
  gl_FragColor = vec4(col, 1.0);
  #include <colorspace_fragment>
}`;

const SKIRT_VS = /* glsl */ `
attribute float aGround;
varying float vGround;
varying vec3 vPos;
varying vec3 vN;
void main() {
  vGround = aGround;
  vec4 w = modelMatrix * vec4(position, 1.0);
  vPos = w.xyz;
  vN = normalize(mat3(modelMatrix) * normal);
  gl_Position = projectionMatrix * viewMatrix * w;
}`;

const SKIRT_FS = /* glsl */ `
uniform vec3 uS0;
uniform vec3 uS1;
uniform vec3 uS2;
uniform vec3 uS3;
uniform vec3 uWater;
uniform vec3 uLightDir;
varying float vGround;
varying vec3 vPos;
varying vec3 vN;
void main() {
  float depth = vGround - vPos.y;
  vec3 col;
  if (depth < 0.0) {
    col = uWater;
  } else {
    float wob = sin((vPos.x + vPos.z) * 0.15) * 0.6 + sin((vPos.x - vPos.z) * 0.05) * 1.2;
    float d = depth + wob;
    col = d < 1.2 ? uS0 : d < 5.5 ? uS1 : d < 11.0 ? uS2 : uS3;
    float hatch = step(0.82, fract((vPos.x + vPos.z + vPos.y) * 0.4));
    col = mix(col, col * 1.3, hatch * step(11.0, d));
  }
  float l = 0.72 + 0.28 * abs(dot(normalize(vN), normalize(uLightDir)));
  gl_FragColor = vec4(col * l, 1.0);
  #include <colorspace_fragment>
}`;

const WATER_VS = /* glsl */ `
varying vec3 vPos;
void main() {
  vec4 w = modelMatrix * vec4(position, 1.0);
  vPos = w.xyz;
  gl_Position = projectionMatrix * viewMatrix * w;
}`;

const WATER_FS = /* glsl */ `
uniform vec3 uDeep;
uniform vec3 uShallow;
uniform float uTime;
varying vec3 vPos;
void main() {
  float s = sin(vPos.x * 0.35 + uTime * 0.8) * sin(vPos.z * 0.3 - uTime * 0.6);
  vec3 v = normalize(cameraPosition - vPos);
  float fres = pow(1.0 - max(v.y, 0.0), 3.0);
  vec3 col = mix(uDeep, uShallow, 0.45 + 0.12 * s);
  col = mix(col, uShallow * 1.12, fres * 0.5);
  gl_FragColor = vec4(col, 1.0);
  #include <colorspace_fragment>
}`;

export function createExplorer({ canvas, stage, labelsEl, projects, onSelect, dark = true, reducedMotion = false }) {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  } catch (err) {
    console.warn('WebGL is not available for the site model.', err);
    return null;
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(35, 1, 1, 3000);
  const hemi = new THREE.HemisphereLight(0xffffff, 0x000000, 1);
  const sun = new THREE.DirectionalLight(0xffffff, 1.5);
  sun.position.copy(LIGHT_DIR).multiplyScalar(300);
  scene.add(hemi, sun);

  const time = { value: 0 };
  const lightU = { value: LIGHT_DIR };

  // ---------- Terrain ----------
  const terrainU = {
    uLow: { value: new THREE.Color() }, uMid: { value: new THREE.Color() }, uHigh: { value: new THREE.Color() },
    uContour: { value: new THREE.Color() }, uIndex: { value: new THREE.Color() }, uGrid: { value: new THREE.Color() },
    uLightDir: lightU,
  };
  {
    const geo = new THREE.PlaneGeometry(SIZE, SIZE, RES, RES);
    geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) pos.setY(i, heightAt(pos.getX(i), pos.getZ(i)));
    geo.computeVertexNormals();
    const m = new THREE.ShaderMaterial({ uniforms: terrainU, vertexShader: TERRAIN_VS, fragmentShader: TERRAIN_FS });
    m.extensions.derivatives = true;
    scene.add(new THREE.Mesh(geo, m));
  }

  // Section faces around the block, coloured by soil stratum below the local ground surface.
  const skirtU = {
    uS0: { value: new THREE.Color() }, uS1: { value: new THREE.Color() }, uS2: { value: new THREE.Color() }, uS3: { value: new THREE.Color() },
    uWater: { value: new THREE.Color() }, uLightDir: lightU,
  };
  {
    const positions = [];
    const ground = [];
    const normals = [];
    const index = [];
    const edges = [
      { a: [-HALF, -HALF], b: [HALF, -HALF], n: [0, 0, -1] },
      { a: [HALF, -HALF], b: [HALF, HALF], n: [1, 0, 0] },
      { a: [HALF, HALF], b: [-HALF, HALF], n: [0, 0, 1] },
      { a: [-HALF, HALF], b: [-HALF, -HALF], n: [-1, 0, 0] },
    ];
    for (const e of edges) {
      const base = positions.length / 3;
      for (let i = 0; i <= RES; i++) {
        const t = i / RES;
        const x = lerp(e.a[0], e.b[0], t);
        const z = lerp(e.a[1], e.b[1], t);
        const h = heightAt(x, z);
        positions.push(x, Math.max(h, 0), z, x, BASE_Y, z);
        ground.push(h, h);
        normals.push(...e.n, ...e.n);
        if (i < RES) {
          const k = base + i * 2;
          index.push(k, k + 1, k + 2, k + 1, k + 3, k + 2);
        }
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
    g.setAttribute('aGround', new THREE.Float32BufferAttribute(ground, 1));
    g.setIndex(index);
    scene.add(new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: skirtU, vertexShader: SKIRT_VS, fragmentShader: SKIRT_FS, side: THREE.DoubleSide })));
    const bottom = new THREE.Mesh(new THREE.PlaneGeometry(SIZE, SIZE), new THREE.MeshBasicMaterial({ color: 0x000000 }));
    bottom.rotation.x = Math.PI / 2;
    bottom.position.y = BASE_Y;
    scene.add(bottom);
  }

  // ---------- Water ----------
  const waterU = { uDeep: { value: new THREE.Color() }, uShallow: { value: new THREE.Color() }, uTime: time };
  const waterMat = new THREE.ShaderMaterial({ uniforms: waterU, vertexShader: WATER_VS, fragmentShader: WATER_FS });
  {
    const sea = new THREE.Mesh(new THREE.PlaneGeometry(SIZE, SIZE), waterMat);
    sea.rotation.x = -Math.PI / 2;
    scene.add(sea);
    const resZ0 = -HALF;
    const resZ1 = DAM_Z - 2.6;
    const res = new THREE.Mesh(new THREE.PlaneGeometry(110, resZ1 - resZ0), waterMat);
    res.rotation.x = -Math.PI / 2;
    res.position.set(clamp(riverX(-112), -HALF + 55, HALF - 55), RESERVOIR_Y, (resZ0 + resZ1) / 2);
    scene.add(res);
  }

  // ---------- Roads ----------
  const roadMat = new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const roadSamples = [];
  function road(points, width = 1.7) {
    const curve = new THREE.CatmullRomCurve3(points.map(([x, z]) => new THREE.Vector3(x, 0, z)));
    const n = Math.max(8, Math.ceil(curve.getLength() / 1.2));
    const pts = curve.getSpacedPoints(n);
    for (const p of pts) roadSamples.push(p.x, p.z);
    const pos = [];
    const idx = [];
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i];
      const a = pts[Math.max(i - 1, 0)];
      const b = pts[Math.min(i + 1, pts.length - 1)];
      const tx = b.x - a.x;
      const tz = b.z - a.z;
      const l = Math.hypot(tx, tz) || 1;
      const nx = -tz / l * width / 2;
      const nz = tx / l * width / 2;
      const y1 = Math.max(heightAt(p.x + nx, p.z + nz), 0.1) + 0.3;
      const y2 = Math.max(heightAt(p.x - nx, p.z - nz), 0.1) + 0.3;
      pos.push(p.x + nx, y1, p.z + nz, p.x - nx, y2, p.z - nz);
      if (i < pts.length - 1) {
        const k = i * 2;
        idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx);
    scene.add(new THREE.Mesh(g, roadMat));
  }
  const rxB = riverX(BRIDGE_Z);
  road([[-HALF + 1, 30], [-96, 24], [-62, 19], [-38, 15], [rxB - 27, BRIDGE_Z]]);
  road([[rxB + 27, BRIDGE_Z], [34, 14], [52, 15.5], [70, 15.5], [92, 8], [HALF - 1, -4]]);
  road([[66, -HALF + 1], [66, -90], [64, -60], [66, -50]]);
  road([[66, 38], [62, 46], [56, 52]]);
  road([[-46, 62], [-50, 42], [-60, 19.5]], 1.5);

  // ---------- Project models ----------
  // Each project gets its own small set of realistic materials so the selected one can glow without affecting others.
  const rnd = mulberry32(11);
  const models = [];
  const context = [];
  const spinners = [];
  function kitMats() {
    const m = (c, r = 0.75, mt = 0) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: mt });
    const p = {
      concrete: m('#cbc7bd', 0.85), steel: m('#8d949c', 0.45, 0.5), white: m('#eef0f2', 0.5), glass: m('#7fa6c2', 0.15, 0.3),
      dark: m('#3a3f46', 0.6), red: m('#c2412d', 0.55), asphalt: m('#4d5056', 0.9), roof: m('#6b7078', 0.9), green: m('#5f8a4f', 0.9),
      yellow: m('#e1b12c', 0.55), navy: m('#22344f', 0.6),
    };
    worldMapped(p.concrete, TEX.concrete(), 2.5);
    p.list = Object.values(p);
    return p;
  }
  // Legacy helper kept for the two building projects below.
  function massMat() {
    return new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.75, metalness: 0, emissive: 0x000000 });
  }
  function add(group, geo, material, x, y, z) {
    const m = new THREE.Mesh(geo, material);
    m.position.set(x, y, z);
    group.add(m);
    return m;
  }
  const B = (w, h, d) => new THREE.BoxGeometry(w, h, d);
  const CYL = (r, h, n = 24) => new THREE.CylinderGeometry(r, r, h, n);
  function member(group, a, b, w, d, material) {
    const A = new THREE.Vector3(...a);
    const dir = new THREE.Vector3(...b).sub(A);
    const len = dir.length();
    const mesh = new THREE.Mesh(B(w, len, d), material);
    mesh.position.copy(A).addScaledVector(dir, 0.5);
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
    group.add(mesh);
    return mesh;
  }
  function lines(group, segs, color = 0xffffff, opacity = 0.85) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(segs, 3));
    const l = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color, transparent: true, opacity }));
    group.add(l);
    return l;
  }
  function extrudeX(points, length, material) {
    const s = new THREE.Shape();
    points.forEach(([z, y], i) => (i ? s.lineTo(-z, y) : s.moveTo(-z, y)));
    s.closePath();
    const geo = new THREE.ExtrudeGeometry(s, { depth: length, bevelEnabled: false }).translate(0, 0, -length / 2).rotateY(Math.PI / 2);
    return new THREE.Mesh(geo, material);
  }

  // Context: Harbor Gate Bridge, the river crossing (not a portfolio project).
  {
    const g = new THREE.Group();
    const p = kitMats();
    const dy = 8;
    const L = 56;
    const deck = extrudeX([[-2.4, 0.3], [2.4, 0.3], [2.7, 0], [1.6, -0.5], [-1.6, -0.5], [-2.7, 0]], L, p.concrete);
    deck.position.set(rxB, dy, BRIDGE_Z);
    g.add(deck);
    add(g, B(L, 0.05, 3.6), p.asphalt, rxB, dy + 0.33, BRIDGE_Z);
    for (const z of [-1.85, 0, 1.85]) add(g, B(L, 0.18, 0.1), p.white, rxB, dy + 0.42, BRIDGE_Z + z);
    for (const z of [-0.9, 0.9]) for (let x = -L / 2 + 1; x < L / 2; x += 2) add(g, B(0.7, 0.01, 0.05), p.white, rxB + x, dy + 0.36, BRIDGE_Z + z);
    for (const s of [-1, 1]) {
      const px = rxB + s * 10;
      for (const k of [-1, 1]) member(g, [px, -2.4, BRIDGE_Z + k * 2.6], [px, 18, BRIDGE_Z + k * 0.3], 0.9, 0.7, p.concrete);
      add(g, B(1.0, 7, 0.8), p.concrete, px, 21.3, BRIDGE_Z);
      add(g, B(0.8, 0.6, 5.2), p.concrete, px, dy - 0.8, BRIDGE_Z);
      add(g, B(3.4, 1.2, 7), p.concrete, px, -2.2, BRIDGE_Z);
      add(g, B(1.4, dy + 2.6, 1.4), p.concrete, rxB + s * 26.5, (dy - 2.6) / 2 - 0.3, BRIDGE_Z);
    }
    const segs = [];
    for (const s of [-1, 1]) {
      const px = rxB + s * 10;
      for (let j = 0; j < 8; j++) {
        for (const dir of [-1, 1]) {
          const yt = 24.2 - j * 0.55;
          const xd = px + dir * (2.2 + j * 1.05);
          for (const k of [-1, 1]) segs.push(px + dir * 0.5, yt, BRIDGE_Z + k * 0.3, xd, dy + 0.3, BRIDGE_Z + k * 2.45);
        }
      }
    }
    lines(g, segs, 0xffffff, 0.9);
    const carCols = [p.red, p.white, p.navy, p.dark, p.yellow];
    for (let i = 0; i < 9; i++) add(g, B(0.42, 0.16, 0.18), carCols[i % carCols.length], rxB - 24 + i * 5.6 + rnd() * 2, dy + 0.45, BRIDGE_Z + (i % 2 ? 0.9 : -0.9));
    scene.add(g);
    context.push({
      group: g, mats: p.list,
      anchor: new THREE.Vector3(rxB, 27, BRIDGE_Z),
      view: { target: new THREE.Vector3(rxB, 9, BRIDGE_Z), dist: 80, theta: 0.95, phi: 0.42 },
    });
  }

  // Context: Kellner Creek Dam holding back the lake above the hillside residence.
  {
    const g = new THREE.Group();
    const p = kitMats();
    const rx = riverX(DAM_Z);
    const W = 48;
    const body = extrudeX([[-2.6, -3], [-2.6, 15], [0.6, 15], [0.6, 13.5], [7.5, -3]], W, p.concrete);
    body.position.set(rx, 0, DAM_Z);
    g.add(body);
    add(g, B(W, 0.08, 2.6), p.asphalt, rx, 15.04, DAM_Z - 1);
    for (const z of [-2.5, 0.5]) add(g, B(W, 0.5, 0.15), p.white, rx, 15.3, DAM_Z + z);
    for (let x = -W / 2 + 3; x < W / 2; x += 6) add(g, B(0.1, 1.6, 0.1), p.steel, rx + x, 15.8, DAM_Z + 0.4);
    for (const x of [-6, -2, 2, 6]) add(g, B(0.9, 4.5, 3.6), p.concrete, rx + x, 14.8, DAM_Z - 0.6);
    add(g, B(12.8, 1.2, 3.6), p.concrete, rx, 17.3, DAM_Z - 0.6);
    for (const x of [-4, 0, 4]) {
      const gate = add(g, B(3.0, 3.2, 0.25), p.steel, rx + x, 13.9, DAM_Z - 1.8);
      gate.rotation.x = 0.25;
    }
    const chuteMat = new THREE.MeshStandardMaterial({ color: 0xdff2ff, roughness: 0.3, transparent: true, opacity: 0.85 });
    const chute = add(g, B(11.6, 0.2, 17.9), chuteMat, rx, 5.33, DAM_Z + 4.2);
    chute.rotation.x = Math.atan2(16.5, 6.9);
    for (const x of [-6, 6]) {
      const wall = add(g, B(0.4, 1.4, 17.9), p.concrete, rx + x, 5.55, DAM_Z + 4.7);
      wall.rotation.x = chute.rotation.x;
    }
    add(g, B(14, 1.0, 6), p.concrete, rx, -2.4, DAM_Z + 10);
    add(g, B(12.4, 0.2, 5), chuteMat, rx, -1.8, DAM_Z + 10);
    add(g, CYL(1.4, 19), p.concrete, rx - 13, 6.5, DAM_Z - 9);
    add(g, CYL(1.7, 1.2), p.roof, rx - 13, 16.6, DAM_Z - 9);
    add(g, B(0.8, 0.3, 6.2), p.steel, rx - 13, 15.2, DAM_Z - 5.6);
    const ph = { x: rx + 8.5, z: DAM_Z + 9 };
    add(g, B(9, 4.2, 5), p.white, ph.x, heightAt(ph.x, ph.z) + 2.1, ph.z);
    add(g, B(9.4, 0.3, 5.4), p.roof, ph.x, heightAt(ph.x, ph.z) + 4.35, ph.z);
    add(g, B(9.05, 0.9, 5.05), p.glass, ph.x, heightAt(ph.x, ph.z) + 3.1, ph.z);
    for (const dz of [-1.2, 1.2]) member(g, [rx + 9, 12, DAM_Z + 1], [ph.x - 2, heightAt(ph.x, ph.z) + 2, ph.z + dz], 0.7, 0.7, p.steel);
    scene.add(g);
    context.push({
      group: g, mats: [...p.list, chuteMat],
      anchor: new THREE.Vector3(rx, 20, DAM_Z),
      view: { target: new THREE.Vector3(rx, 8, DAM_Z - 2), dist: 95, theta: 0.32, phi: 0.42 },
    });
  }

  let train = null;
  let ship = null;

  // 0 · Harborview Office: five storeys of glass between slab edges, core overrun and rooftop plant.
  {
    const g = new THREE.Group();
    const mt = massMat();
    mt.color.set('#e4e5e6');
    const glassMat = new THREE.MeshStandardMaterial({ color: '#6f98b6', roughness: 0.12, metalness: 0.35 });
    const cx = 36;
    const cz = 27;
    const w = 5.2;
    const d = 3.6;
    const base = Math.min(heightAt(cx - w / 2, cz - d / 2), heightAt(cx + w / 2, cz - d / 2), heightAt(cx - w / 2, cz + d / 2), heightAt(cx + w / 2, cz + d / 2));
    const top = Math.max(heightAt(cx - w / 2, cz - d / 2), heightAt(cx + w / 2, cz - d / 2), heightAt(cx - w / 2, cz + d / 2), heightAt(cx + w / 2, cz + d / 2)) + 0.05;
    add(g, B(w + 0.6, top - base + 0.6, d + 0.6), mt, cx, base - 0.6 + (top - base + 0.6) / 2, cz);
    const fh = 0.45;
    for (let i = 0; i < 5; i++) {
      add(g, B(w + 0.12, 0.06, d + 0.12), mt, cx, top + i * fh + 0.03, cz);
      add(g, B(w, fh - 0.06, d), glassMat, cx, top + i * fh + 0.06 + (fh - 0.06) / 2, cz);
    }
    const roof = top + 5 * fh;
    add(g, B(w + 0.12, 0.08, d + 0.12), mt, cx, roof + 0.04, cz);
    add(g, B(1.3, 0.3, 1), mt, cx, roof + 0.23, cz);
    add(g, B(0.9, 0.22, 0.5), mt, cx + 1.6, roof + 0.19, cz - 1.1);
    add(g, B(0.9, 0.22, 0.5), mt, cx + 1.6, roof + 0.19, cz + 1.1);
    scene.add(g);
    models[0] = {
      group: g, mats: [mt, glassMat],
      anchor: new THREE.Vector3(cx, roof + 1.2, cz),
      keep: { x: cx, z: cz, r: 11 },
      view: { target: new THREE.Vector3(cx, top + 0.8, cz), dist: 34, theta: 0.75, phi: 0.42 },
    };
  }

  // 1 · Cedar Terrace Homes: fourteen two-storey homes with cantilevered upper floors along a hillside street.
  {
    const g = new THREE.Group();
    const mt = massMat();
    const pvMat = new THREE.MeshStandardMaterial({ color: 0x22395c, roughness: 0.4, metalness: 0.3 });
    const clad = new THREE.MeshStandardMaterial({ color: '#3d4249', roughness: 0.8 });
    const glassHome = new THREE.MeshStandardMaterial({ color: '#8fb6d2', roughness: 0.1, metalness: 0.3 });
    mt.color.set('#f2f1ed');
    const street = [];
    for (let t = 0; t <= 1.0001; t += 1 / 12) street.push([-41 + t * 28, 37 + 5 * Math.sin(t * Math.PI)]);
    road(street, 0.9);
    let placed = 0;
    for (let i = 0; i < 7; i++) {
      const t = (i + 0.5) / 7;
      const sx = -41 + t * 28;
      const sz = 37 + 5 * Math.sin(t * Math.PI);
      const dz = 5 * Math.PI * Math.cos(t * Math.PI) / 28;
      const yaw = -Math.atan(dz);
      for (const side of [-1, 1]) {
        const x = sx - Math.sin(yaw) * 0 + side * Math.sin(yaw) * 2.2;
        const z = sz + side * Math.cos(yaw) * 2.2;
        const hs = [heightAt(x - 0.6, z - 0.5), heightAt(x + 0.6, z - 0.5), heightAt(x - 0.6, z + 0.5), heightAt(x + 0.6, z + 0.5)];
        const lo = Math.min(...hs);
        if (lo < 1.2 || Math.max(...hs) - lo > 1.6) continue;
        const house = new THREE.Group();
        add(house, B(1.0, 0.27 + (Math.max(...hs) - lo), 0.78), clad, 0, -(Math.max(...hs) - lo) / 2 + 0.135, 0);
        add(house, B(0.55, 0.15, 0.02), glassHome, 0.05, 0.12, -0.4);
        add(house, B(1.1, 0.27, 0.78), mt, 0.3, 0.4, 0);
        const pv = add(house, B(0.75, 0.02, 0.5), pvMat, 0.35, 0.545, 0);
        pv.rotation.x = side * 0.15;
        house.position.set(x, Math.max(...hs), z);
        house.rotation.y = yaw + (side < 0 ? Math.PI : 0);
        g.add(house);
        placed++;
      }
    }
    scene.add(g);
    models[1] = {
      group: g, mats: [mt, clad],
      anchor: new THREE.Vector3(-27, heightAt(-27, 41) + 4, 41),
      keep: { x: -27, z: 40, r: 17 },
      view: { target: new THREE.Vector3(-27, heightAt(-27, 41) + 1, 40), dist: 46, theta: -0.55, phi: 0.6 },
      count: placed,
    };
  }

  // ---------- Building projects at site-model scale (about 1 : 12 m) ----------
  const groundMin = (x, z, w, d) => Math.min(heightAt(x - w / 2, z - d / 2), heightAt(x + w / 2, z - d / 2), heightAt(x - w / 2, z + d / 2), heightAt(x + w / 2, z + d / 2));
  const groundMax = (x, z, w, d) => Math.max(heightAt(x - w / 2, z - d / 2), heightAt(x + w / 2, z - d / 2), heightAt(x - w / 2, z + d / 2), heightAt(x + w / 2, z + d / 2), heightAt(x, z));
  const tree = (g, mat, x, z, s = 1) => {
    const y = heightAt(x, z);
    add(g, CYL(0.06 * s, 0.5 * s, 5), mat.dark, x, y + 0.25 * s, z);
    add(g, new THREE.IcosahedronGeometry(0.42 * s, 0), mat.green, x, y + 0.75 * s, z);
  };

  // 2 · Ridgeline Corporate Campus: three office bars around a courtyard, parking structure, central plant.
  {
    const g = new THREE.Group();
    const p = kitMats();
    const L = 6;
    const fh = 0.36;
    const bar = (cx, cz, w, d, floors) => {
      for (let i = 0; i < floors; i++) {
        add(g, B(w + 0.12, 0.06, d + 0.12), p.white, cx, L + i * fh + 0.03, cz);
        add(g, B(w, fh - 0.06, d), p.glass, cx, L + i * fh + 0.06 + (fh - 0.06) / 2, cz);
      }
      const top = L + floors * fh;
      add(g, B(w + 0.12, 0.08, d + 0.12), p.white, cx, top + 0.04, cz);
      add(g, B(w - 0.4, 0.05, d - 0.4), p.green, cx, top + 0.1, cz);
      const long = w > d;
      for (let s = -(long ? w : d) / 2 + 0.3; s < (long ? w : d) / 2; s += 0.6) {
        if (long) add(g, B(0.05, top - L, 0.18), p.white, cx + s, (L + top) / 2, cz + d / 2 + 0.09);
        else add(g, B(0.18, top - L, 0.05), p.white, cx - w / 2 - 0.09, (L + top) / 2, cz + s);
      }
    };
    bar(57.5, -6.5, 3.4, 13, 6);
    bar(66, -15.2, 15, 3.4, 6);
    bar(74.5, -6.5, 3.4, 13, 5);
    add(g, B(13, 0.06, 10), p.green, 66, L + 0.03, -5);
    add(g, B(1.2, 0.07, 10), p.white, 66, L + 0.04, -5);
    for (const [x, z] of [[62, -8], [70, -8], [62, -2], [70, -2], [66, -10]]) tree(g, p, x, z, 1.1);
    for (let i = 0; i < 4; i++) add(g, B(12, 0.1, 4.6), p.concrete, 66, L + i * 0.27 + 0.05, 6.5);
    for (let x = -5.6; x <= 5.6; x += 2.24) for (const z of [4.4, 8.6]) add(g, B(0.14, 0.82, 0.14), p.concrete, 66 + x, L + 0.41, z);
    const cols = [p.red, p.white, p.navy, p.dark, p.yellow];
    for (let i = 0; i < 18; i++) add(g, B(0.38, 0.13, 0.18), cols[i % 5], 61 + (i % 9) * 1.2, L + 0.17 + Math.floor(i / 9) * 0.54, i % 2 ? 5.4 : 7.6);
    add(g, B(3, 0.8, 2), p.white, 80, L + 0.4, 5);
    for (const dx of [-0.7, 0.7]) add(g, CYL(0.45, 0.12, 16), p.dark, 80 + dx, L + 0.86, 5);
    scene.add(g);
    models[2] = {
      group: g, mats: p.list,
      anchor: new THREE.Vector3(66, L + 4.2, -10),
      keep: { x: 66, z: -4, r: 20 },
      view: { target: new THREE.Vector3(66, L + 1.2, -4), dist: 58, theta: 0.62, phi: 0.62 },
    };
  }

  // 3 · Southshore Apartments: L-shaped block, glazed retail podium, balconies on every floor.
  {
    const g = new THREE.Group();
    const p = kitMats();
    const L = 3;
    const wing = (cx, cz, w, d) => {
      add(g, B(w, 0.38, d), p.glass, cx, L + 0.19, cz);
      add(g, B(w + 0.1, 0.05, d + 0.1), p.concrete, cx, L + 0.4, cz);
      for (let i = 0; i < 7; i++) {
        const y = L + 0.42 + i * 0.26;
        add(g, B(w, 0.26, d), p.white, cx, y + 0.13, cz);
        add(g, B(w + 0.02, 0.11, d + 0.02), p.dark, cx, y + 0.14, cz);
        add(g, B(w + 0.3, 0.025, d + 0.3), p.white, cx, y + 0.02, cz);
      }
      const top = L + 0.42 + 7 * 0.26;
      add(g, B(w - 0.2, 0.05, d - 0.2), p.green, cx, top + 0.03, cz);
      return top;
    };
    wing(40, 45.6, 16, 2.2);
    const top = wing(46.9, 52.6, 2.2, 11.8);
    for (let x = 34; x < 46; x += 1.1) add(g, B(0.9, 0.03, 1.2), p.navy, x, top + 0.08, 45.6);
    add(g, B(10, 0.06, 9.5), p.green, 40.5, L + 0.03, 52.6);
    for (const [x, z] of [[37, 50], [41, 55], [38, 56], [43, 50]]) tree(g, p, x, z, 1.0);
    scene.add(g);
    models[3] = {
      group: g, mats: p.list,
      anchor: new THREE.Vector3(43, top + 1.6, 48),
      keep: { x: 42, z: 51, r: 14 },
      view: { target: new THREE.Vector3(42, L + 1, 50), dist: 46, theta: 0.35, phi: 0.5 },
    };
  }

  // 4 · Aurelia Waterfront Townhomes: four terraces of twelve on the old container yard, plus a marina.
  {
    const g = new THREE.Group();
    const p = kitMats();
    const lvl = 1.4;
    const quayZ = 91;
    add(g, B(62, 9, 2.4), p.concrete, -47, lvl - 4.5, quayZ);
    add(g, B(60, 0.05, 2.0), p.white, -47, lvl + 0.03, quayZ - 1.5);
    add(g, B(56, 0.05, 1.4), p.asphalt, -47, lvl + 0.03, 82.6);
    const houses = [];
    for (const [x0, z] of [[-72, 86.6], [-56, 86.6], [-40, 86.6], [-64, 78.6]]) for (let i = 0; i < 12; i++) houses.push([x0 + i * 0.56, z]);
    const body = new THREE.InstancedMesh(B(0.54, 0.78, 1.1), new THREE.MeshStandardMaterial({ roughness: 0.7 }), houses.length);
    const win = new THREE.InstancedMesh(B(0.4, 0.5, 0.02), p.glass, houses.length);
    const rail = new THREE.InstancedMesh(B(0.54, 0.1, 0.02), p.glass, houses.length);
    const tones = ['#f1f0ec', '#3d4249', '#b88a5a', '#f1f0ec', '#d9d6cf'].map((c) => new THREE.Color(c));
    const mm = new THREE.Matrix4();
    houses.forEach(([x, z], i) => {
      mm.makeTranslation(x, lvl + 0.39, z);
      body.setMatrixAt(i, mm);
      body.setColorAt(i, tones[i % tones.length]);
      mm.makeTranslation(x, lvl + 0.42, z + 0.56);
      win.setMatrixAt(i, mm);
      mm.makeTranslation(x, lvl + 0.83, z + 0.54);
      rail.setMatrixAt(i, mm);
    });
    for (const m of [body, win, rail]) {
      m.frustumCulled = false;
      g.add(m);
    }
    for (let x = -73; x < -20; x += 4) tree(g, p, x, 84.5, 0.8);
    for (const x0 of [-66, -34]) {
      add(g, B(0.5, 0.08, 10), p.white, x0, 0.12, quayZ + 6);
      for (let z = quayZ + 2; z < quayZ + 11; z += 1.5) {
        add(g, B(2.4, 0.06, 0.25), p.white, x0 + 1.4, 0.12, z);
        add(g, B(2.4, 0.06, 0.25), p.white, x0 - 1.4, 0.12, z);
        for (const s of [-1, 1]) {
          if (rnd() < 0.7) {
            add(g, B(1.6, 0.25, 0.5), p.white, x0 + s * 1.4, 0.2, z + 0.75);
            add(g, B(0.03, 1.2, 0.03), p.steel, x0 + s * 1.4 + 0.1, 0.9, z + 0.75);
          }
        }
      }
    }
    scene.add(g);
    models[4] = {
      group: g, mats: [...p.list, body.material],
      anchor: new THREE.Vector3(-50, 6, 84),
      keep: { x: -47, z: 78, r: 24 },
      view: { target: new THREE.Vector3(-50, 1.6, 85), dist: 52, theta: 0.25, phi: 0.5 },
    };
  }

  // 5 · Westvale Timber Office: glulam frame expressed on the facade, CLT floors, green roof.
  {
    const g = new THREE.Group();
    const p = kitMats();
    const timber = new THREE.MeshStandardMaterial({ color: '#c49563', roughness: 0.7 });
    const cx = -86;
    const cz = -2;
    const w = 4.6;
    const d = 2.0;
    const base = groundMin(cx, cz, w + 0.8, d + 0.8);
    const top0 = groundMax(cx, cz, w + 0.8, d + 0.8) + 0.05;
    add(g, B(w + 1.2, top0 - base + 0.6, d + 1.2), p.concrete, cx, base - 0.6 + (top0 - base + 0.6) / 2, cz);
    const fh = 0.34;
    for (let i = 0; i < 4; i++) {
      add(g, B(w + 0.1, 0.05, d + 0.1), timber, cx, top0 + i * fh + 0.025, cz);
      add(g, B(w, fh - 0.05, d), p.glass, cx, top0 + i * fh + 0.05 + (fh - 0.05) / 2, cz);
    }
    const top = top0 + 4 * fh;
    for (let s = -w / 2; s <= w / 2 + 1e-6; s += 0.46) for (const zz of [-1, 1]) add(g, B(0.07, top - top0, 0.07), timber, cx + s, (top0 + top) / 2, cz + zz * (d / 2 + 0.05));
    for (let s = -d / 2; s <= d / 2 + 1e-6; s += 0.5) for (const xx of [-1, 1]) add(g, B(0.07, top - top0, 0.07), timber, cx + xx * (w / 2 + 0.05), (top0 + top) / 2, cz + s);
    add(g, B(w + 0.2, 0.08, d + 0.2), timber, cx, top + 0.04, cz);
    add(g, B(w - 0.2, 0.05, d - 0.2), p.green, cx, top + 0.1, cz);
    tree(g, p, cx - 3.4, cz + 2, 1);
    tree(g, p, cx + 3.4, cz + 2.2, 1);
    scene.add(g);
    models[5] = {
      group: g, mats: [...p.list, timber],
      anchor: new THREE.Vector3(cx, top + 2.4, cz),
      keep: { x: cx, z: cz, r: 7 },
      view: { target: new THREE.Vector3(cx, top0 + 0.6, cz), dist: 30, theta: 0.5, phi: 0.45 },
    };
  }

  // 6 · Kellner Hill Residence: stepped into the slope above the lake, upper floor cantilevered toward the view.
  {
    const g = new THREE.Group();
    const p = kitMats();
    const z = -108;
    const x = riverX(z) + 17;
    const base = groundMin(x, z, 2.2, 1.2);
    const hi = groundMax(x, z, 2.2, 1.2) + 0.05;
    add(g, B(2.0, hi - base + 0.4, 1.1), p.concrete, x + 0.3, base - 0.4 + (hi - base + 0.4) / 2, z);
    add(g, B(1.7, 0.26, 1.0), p.dark, x + 0.4, hi + 0.13, z);
    add(g, B(1.72, 0.14, 1.02), p.glass, x + 0.4, hi + 0.14, z);
    add(g, B(2.3, 0.27, 0.92), p.white, x - 0.25, hi + 0.4, z);
    add(g, B(2.32, 0.13, 0.94), p.glass, x - 0.25, hi + 0.4, z);
    add(g, B(2.1, 0.04, 0.8), p.green, x - 0.25, hi + 0.555, z);
    add(g, B(0.9, 0.04, 0.5), new THREE.MeshStandardMaterial({ color: '#4fb0d8', roughness: 0.1 }), x + 0.5, hi + 0.02, z + 0.9);
    tree(g, p, x + 1.8, z - 1.2, 0.9);
    tree(g, p, x + 2.4, z + 0.6, 0.8);
    scene.add(g);
    models[6] = {
      group: g, mats: p.list,
      anchor: new THREE.Vector3(x, hi + 2.2, z),
      keep: { x, z, r: 6 },
      view: { target: new THREE.Vector3(x, hi, z), dist: 20, theta: -0.95, phi: 0.38 },
    };
  }

  // 7 · Union Block Retrofit: 1924 brick warehouse with new steel braced frames and a glass rooftop addition.
  {
    const g = new THREE.Group();
    const p = kitMats();
    const brick = new THREE.MeshStandardMaterial({ color: '#9c5a43', roughness: 0.9 });
    const timberTank = new THREE.MeshStandardMaterial({ color: '#8a6545', roughness: 0.8 });
    const cx = 28;
    const cz = -26;
    const w = 3.0;
    const d = 2.0;
    const base = groundMin(cx, cz, w + 0.6, d + 0.6);
    const top0 = groundMax(cx, cz, w + 0.6, d + 0.6) + 0.05;
    add(g, B(w + 0.8, top0 - base + 0.6, d + 0.8), p.concrete, cx, base - 0.6 + (top0 - base + 0.6) / 2, cz);
    const fh = 0.32;
    add(g, B(w, 5 * fh, d), brick, cx, top0 + 2.5 * fh, cz);
    for (let i = 0; i < 5; i++) {
      const y = top0 + i * fh + fh * 0.55;
      for (let s = -w / 2 + 0.25; s < w / 2; s += 0.36) for (const zz of [-1, 1]) add(g, B(0.2, 0.15, 0.02), p.dark, cx + s, y, cz + zz * (d / 2 + 0.005));
      for (let s = -d / 2 + 0.25; s < d / 2; s += 0.36) for (const xx of [-1, 1]) add(g, B(0.02, 0.15, 0.2), p.dark, cx + xx * (w / 2 + 0.005), y, cz + s);
    }
    const top = top0 + 5 * fh;
    for (const zz of [-1, 1]) {
      const zf = cz + zz * (d / 2 + 0.04);
      for (const [x0, x1] of [[-1.4, -0.4], [0.4, 1.4]]) {
        member(g, [cx + x0, top0, zf], [cx + x1, top, zf], 0.06, 0.06, p.red);
        member(g, [cx + x1, top0, zf], [cx + x0, top, zf], 0.06, 0.06, p.red);
      }
    }
    add(g, B(w + 0.05, 0.06, d + 0.05), p.steel, cx, top + 0.03, cz);
    add(g, B(w - 0.5, 0.3, d - 0.5), p.glass, cx, top + 0.21, cz);
    add(g, B(w - 0.4, 0.04, d - 0.4), p.white, cx, top + 0.38, cz);
    add(g, CYL(0.22, 0.32, 12), timberTank, cx + 1.1, top + 0.55, cz - 0.5);
    add(g, new THREE.ConeGeometry(0.25, 0.16, 12), p.dark, cx + 1.1, top + 0.79, cz - 0.5);
    scene.add(g);
    models[7] = {
      group: g, mats: [...p.list, brick, timberTank],
      anchor: new THREE.Vector3(cx, top + 2.4, cz),
      keep: { x: cx, z: cz, r: 7 },
      view: { target: new THREE.Vector3(cx, top0 + 0.8, cz), dist: 26, theta: 0.7, phi: 0.42 },
    };
  }

  // ---------- Context districts: modern offices and housing around the projects ----------
  // Same archetypes as the hero skyline, at site-model scale, in a muted tone so the projects stay the focus.
  const contextMat = new THREE.MeshStandardMaterial({ roughness: 0.85 });
  const contextGlassMat = new THREE.MeshStandardMaterial({ roughness: 0.3, metalness: 0.15 });
  const glowU = { value: 0 };
  // Floor slabs as fine bands on every facade, and lit windows on the dark theme. Floors are 3.5 m at model scale.
  function facadeDetail(material, bay, winColor) {
    const floorH = 0.3;
    material.customProgramCacheKey = () => `facade-${bay}`;
    material.onBeforeCompile = (shader) => {
      shader.uniforms.uGlow = glowU;
      shader.uniforms.uWinColor = { value: new THREE.Color(winColor) };
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vWPos;\nvarying vec3 vWN;')
        .replace('#include <project_vertex>', `#include <project_vertex>
          vec4 fwp = vec4(transformed, 1.0);
          vec3 fwn = objectNormal;
          #ifdef USE_INSTANCING
            mat3 im3 = mat3(instanceMatrix);
            vec3 s2 = vec3(dot(im3[0], im3[0]), dot(im3[1], im3[1]), dot(im3[2], im3[2]));
            fwp = instanceMatrix * fwp;
            fwn = im3 * (fwn / s2);
          #endif
          vWPos = (modelMatrix * fwp).xyz;
          vWN = normalize(mat3(modelMatrix) * fwn);`);
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', `#include <common>
          varying vec3 vWPos;
          varying vec3 vWN;
          uniform float uGlow;
          uniform vec3 uWinColor;
          float fh21(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }`)
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
          if (abs(vWN.y) < 0.5) {
            vec2 t2 = normalize(vec2(-vWN.z, vWN.x));
            vec2 cell = vec2(dot(vWPos.xz, t2) / ${bay.toFixed(3)}, vWPos.y / ${floorH.toFixed(3)});
            vec2 fw2 = fwidth(cell);
            float aa = 1.0 - smoothstep(0.3, 0.8, max(fw2.x, fw2.y));
            vec2 f = fract(cell);
            diffuseColor.rgb *= 1.0 - 0.3 * mix(0.16, 1.0 - step(0.16, f.y), aa);
            float win = step(0.16, f.y) * step(0.12, f.x) * step(f.x, 0.88);
            float lit = step(0.5, fh21(floor(cell) + floor(vWPos.xz * 0.1)));
            totalEmissiveRadiance += uWinColor * uGlow * mix(0.18, win * lit, aa);
          }`);
    };
  }
  facadeDetail(contextMat, 0.5, '#ffcf8a');
  facadeDetail(contextGlassMat, 0.16, '#cfe0ff');
  {
    const drnd = mulberry32(23);
    const parts = [];
    const K = 0.085;
    const HEIGHT = {
      office: [8, 15], round: [11, 18], taper: [13, 21], residential: [4.5, 10],
      twin: [5, 9], block: [1.5, 2.7], terrace: [1.7, 2.6],
    };
    const zones = [
      { x0: 14, x1: 56, z0: 22.5, z1: 33, mix: [['office', 0.3], ['round', 0.12], ['taper', 0.1], ['residential', 0.28], ['twin', 0.2]] },
      { x0: -44, x1: -9, z0: 25, z1: 56, mix: [['residential', 0.35], ['block', 0.3], ['terrace', 0.2], ['twin', 0.15]] },
      { x0: 13, x1: 42, z0: -46, z1: -10, mix: [['block', 0.35], ['residential', 0.3], ['terrace', 0.2], ['office', 0.15]] },
    ];
    const keepOut = [...models, ...context].map((m) => m.keep || { x: m.anchor.x, z: m.anchor.z, r: 15 });
    const clearOfRoads = (x, z, r) => {
      for (let i = 0; i < roadSamples.length; i += 2) {
        if (Math.hypot(roadSamples[i] - x, roadSamples[i + 1] - z) < r) return false;
      }
      return true;
    };
    const clearOfPads = (x, z) => PADS.every((p) => (p.kind === 'circle'
      ? Math.hypot(x - p.x, z - p.z) > p.r + 4
      : Math.abs(x - p.x) > p.hw + p.blend || Math.abs(z - p.z) > p.hz + p.blend));
    const STEP = 5.6;
    for (const zone of zones) {
      for (let x = zone.x0; x <= zone.x1; x += STEP) {
        for (let z = zone.z0; z <= zone.z1; z += STEP) {
          if (drnd() < 0.18) continue; // leave some lots open as parks
          const W = 2.8 + drnd() * 1.4;
          const D = 2.8 + drnd() * 1.4;
          const hs = [heightAt(x - W / 2, z - D / 2), heightAt(x + W / 2, z - D / 2), heightAt(x - W / 2, z + D / 2), heightAt(x + W / 2, z + D / 2)];
          const lo = Math.min(...hs);
          if (lo < 1.2 || Math.max(...hs) - lo > 2.4) continue;
          if (Math.abs(x - riverX(z)) < 9 || !clearOfPads(x, z)) continue;
          if (!clearOfRoads(x, z, Math.max(W, D) * 0.75 + 1.2)) continue;
          if (keepOut.some((k) => Math.hypot(k.x - x, k.z - z) < k.r)) continue;
          const arche = pickWeighted(drnd, zone.mix);
          const [h0, h1] = HEIGHT[arche];
          ARCHETYPES[arche](drnd, parts, x, lo - 0.3, z, W, D, lerp(h0, h1, drnd()), K);
        }
      }
    }
    const geos = {
      box: () => new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0),
      round: () => new THREE.CylinderGeometry(0.5, 0.5, 1, 24, 1).translate(0, 0.5, 0),
      taper: () => {
        const tg = new THREE.CylinderGeometry(0.7071 * 0.62, 0.7071, 1, 4, 1).rotateY(Math.PI / 4).translate(0, 0.5, 0).toNonIndexed();
        tg.computeVertexNormals();
        return tg;
      },
      spire: () => new THREE.ConeGeometry(0.5, 1, 8).translate(0, 0.5, 0),
    };
    const m4 = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const pv = new THREE.Vector3();
    const sv = new THREE.Vector3();
    const up = new THREE.Vector3(0, 1, 0);
    for (const kind of Object.keys(geos)) {
      for (const glass of [false, true]) {
        const list = parts.filter((p) => p.kind === kind && isGlass(p) === glass);
        if (!list.length) continue;
        const mesh = new THREE.InstancedMesh(geos[kind](), glass ? contextGlassMat : contextMat, list.length);
        list.forEach((p, i) => {
          q.setFromAxisAngle(up, p.yaw);
          m4.compose(pv.set(p.x, p.y, p.z), q, sv.set(p.w, p.h, p.d));
          mesh.setMatrixAt(i, m4);
        });
        mesh.frustumCulled = false;
        scene.add(mesh);
      }
    }
  }

  // ---------- Labels ----------
  const labelEls = projects.map((p, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'xlabel';
    b.setAttribute('aria-pressed', 'false');
    b.innerHTML = `<span class="xlabel__n">${String(i + 1).padStart(2, '0')}</span><span class="xlabel__t"></span>`;
    b.querySelector('.xlabel__t').textContent = p.short;
    b.addEventListener('click', () => {
      select(i, true);
      if (onSelect) onSelect(i);
    });
    labelsEl.appendChild(b);
    return b;
  });

  // ---------- Theme ----------
  const accent = new THREE.Color();
  function setTheme(isDark) {
    const t = THEMES[isDark ? 'dark' : 'light'];
    renderer.setClearColor(t.bg);
    terrainU.uLow.value.set(t.low);
    terrainU.uMid.value.set(t.mid);
    terrainU.uHigh.value.set(t.high);
    terrainU.uContour.value.set(t.contour);
    terrainU.uIndex.value.set(t.index);
    terrainU.uGrid.value.set(t.grid);
    skirtU.uS0.value.set(t.strata[0]);
    skirtU.uS1.value.set(t.strata[1]);
    skirtU.uS2.value.set(t.strata[2]);
    skirtU.uS3.value.set(t.strata[3]);
    skirtU.uWater.value.set(t.waterShallow);
    waterU.uDeep.value.set(t.waterDeep);
    waterU.uShallow.value.set(t.waterShallow);
    roadMat.color.set(t.road);
    hemi.color.set(t.hemiSky);
    hemi.groundColor.set(t.hemiGround);
    hemi.intensity = t.hemiI;
    sun.intensity = t.sunI;
    accent.set(t.accent);
    for (const m of models) {
      if (m.massing) for (const mt of m.massing) mt.color.set(t.mass);
    }
    contextMat.color.set(t.context);
    contextGlassMat.color.set(t.contextGlass);
    glowU.value = isDark ? 0.9 : 0;
  }

  // ---------- Camera ----------
  const cam = { target: new THREE.Vector3(), dist: 300, theta: 0.45, phi: 0.78 };
  const size = { w: 1, h: 1 };
  function overviewView() {
    const a = camera.aspect;
    return { target: new THREE.Vector3(0, 0, 4), dist: a < 1 ? 480 : a < 1.4 ? 400 : 300, theta: 0.45, phi: 0.8 };
  }
  Object.assign(cam, overviewView());
  let flight = null;
  let selected = -1;
  let elapsed = 0;
  let lastInteract = -10;
  const lerpAngle = (a, b, t) => {
    let d = (b - a) % (Math.PI * 2);
    if (d > Math.PI) d -= Math.PI * 2;
    if (d < -Math.PI) d += Math.PI * 2;
    return a + d * t;
  };
  function flyTo(view) {
    flight = {
      from: { target: cam.target.clone(), dist: cam.dist, theta: cam.theta, phi: cam.phi },
      to: view,
      t: 0,
      d: reducedMotion ? 0.001 : 1.5,
    };
  }
  function applyCamera() {
    const cp = Math.cos(cam.phi);
    camera.position.set(
      cam.target.x + cam.dist * Math.sin(cam.theta) * cp,
      cam.target.y + cam.dist * Math.sin(cam.phi),
      cam.target.z + cam.dist * Math.cos(cam.theta) * cp
    );
    camera.lookAt(cam.target);
  }

  function select(i, fly) {
    selected = i;
    labelEls.forEach((el, k) => el.setAttribute('aria-pressed', String(k === i)));
    if (fly) flyTo(models[i].view);
  }

  // ---------- Input ----------
  let drag = null;
  stage.addEventListener('pointerdown', (e) => {
    if (e.target.closest('button')) return;
    drag = { x: e.clientX, y: e.clientY };
    stage.setPointerCapture(e.pointerId);
    stage.classList.add('is-dragging');
  });
  stage.addEventListener('pointermove', (e) => {
    if (!drag) return;
    const dx = e.clientX - drag.x;
    const dy = e.clientY - drag.y;
    drag.x = e.clientX;
    drag.y = e.clientY;
    cam.theta -= dx * 0.006;
    cam.phi = clamp(cam.phi + dy * 0.005, 0.22, 1.38);
    flight = null;
    lastInteract = elapsed;
  });
  const endDrag = () => {
    drag = null;
    stage.classList.remove('is-dragging');
  };
  stage.addEventListener('pointerup', endDrag);
  stage.addEventListener('pointercancel', endDrag);
  stage.addEventListener('wheel', (e) => {
    if (!(e.ctrlKey || e.metaKey)) return;
    e.preventDefault();
    zoom(e.deltaY > 0 ? 1.08 : 0.92);
  }, { passive: false });
  function zoom(f) {
    flight = null;
    cam.dist = clamp(cam.dist * f, 30, 560);
    lastInteract = elapsed;
  }

  // ---------- Resize / loop ----------
  function resize() {
    size.w = Math.max(stage.clientWidth, 1);
    size.h = Math.max(stage.clientHeight, 1);
    renderer.setSize(size.w, size.h, false);
    camera.aspect = size.w / size.h;
    camera.updateProjectionMatrix();
  }
  const ro = new ResizeObserver(resize);
  ro.observe(stage);
  resize();

  const v = new THREE.Vector3();
  const halfFov = THREE.MathUtils.degToRad(camera.fov / 2);
  let lastScale = -1;
  function updateLabels() {
    for (let i = 0; i < labelEls.length; i++) {
      v.copy(models[i].anchor).project(camera);
      const el = labelEls[i];
      const off = v.z > 1 || v.x < -1.1 || v.x > 1.1 || v.y < -1.1 || v.y > 1.1;
      el.classList.toggle('is-off', off);
      if (off) continue;
      const x = (v.x * 0.5 + 0.5) * size.w;
      const y = (-v.y * 0.5 + 0.5) * size.h;
      el.style.transform = `translate(${x.toFixed(1)}px, ${(y - 14).toFixed(1)}px) translate(-50%, -100%)`;
      el.style.zIndex = String(1000 - Math.round(v.z * 500));
    }
    const ppu = size.h / (2 * cam.dist * Math.tan(halfFov));
    const px = clamp(Math.round(40 * ppu), 8, 160);
    if (px !== lastScale) {
      lastScale = px;
      stage.style.setProperty('--scale-px', `${px}px`);
    }
  }

  const clock = new THREE.Clock();
  let raf = 0;
  function frame() {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(clock.getDelta(), 0.05);
    elapsed += dt;
    time.value = elapsed;

    if (flight) {
      flight.t += dt;
      const k = easeInOutCubic(clamp(flight.t / flight.d, 0, 1));
      cam.target.lerpVectors(flight.from.target, flight.to.target, k);
      cam.dist = lerp(flight.from.dist, flight.to.dist, k) * (1 + 0.22 * Math.sin(Math.PI * k));
      cam.theta = lerpAngle(flight.from.theta, flight.to.theta, k);
      cam.phi = lerp(flight.from.phi, flight.to.phi, k);
      if (k >= 1) flight = null;
    } else if (!reducedMotion && !drag && elapsed - lastInteract > 5) {
      cam.theta += dt * 0.035;
    }

    if (train && !reducedMotion) {
      train.u += train.v * dt * 0.06;
      if (train.u > 0.92) { train.u = 0.92; train.v = -1; }
      if (train.u < 0.08) { train.u = 0.08; train.v = 1; }
      train.cars.forEach((c, k) => {
        const s = train.u * train.len - (k - 1) * 5.6;
        c.position.x = train.A.x + train.dir.x * s;
        c.position.z = train.A.y + train.dir.y * s;
      });
    } else if (train) {
      train.cars.forEach((c, k) => {
        const s = 0.4 * train.len - (k - 1) * 5.6;
        c.position.x = train.A.x + train.dir.x * s;
        c.position.z = train.A.y + train.dir.y * s;
      });
    }
    if (ship && !reducedMotion) ship.position.y = Math.sin(elapsed * 0.8) * 0.12;
    if (!reducedMotion) for (const arm of spinners) arm.rotation.y += dt * 0.25;

    const pulse = 0.06 + 0.05 * Math.sin(elapsed * 3);
    models.forEach((m, i) => {
      for (const mt of m.mats) mt.emissive.copy(accent).multiplyScalar(i === selected ? pulse : 0);
    });

    applyCamera();
    renderer.render(scene, camera);
    updateLabels();
  }
  function start() {
    if (raf) return;
    clock.getDelta();
    raf = requestAnimationFrame(frame);
  }
  function stop() {
    cancelAnimationFrame(raf);
    raf = 0;
  }
  let onScreen = false;
  const io = new IntersectionObserver((entries) => {
    onScreen = entries[0].isIntersecting;
    if (onScreen && !document.hidden) start();
    else stop();
  }, { rootMargin: '100px' });
  io.observe(stage);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stop();
    else if (onScreen) start();
  });

  setTheme(dark);
  applyCamera();
  renderer.render(scene, camera);
  updateLabels();

  return {
    select,
    overview() {
      flyTo(overviewView());
    },
    zoom,
    setTheme,
  };
}
