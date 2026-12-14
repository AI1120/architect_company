// Procedural surface textures and environment lighting shared by the 3D scenes.
// Textures are mostly greyscale detail maps that multiply the material colour, so day and night palettes still apply.
// They are projected in object space (box projection), so stretched instanced boxes never smear their texture.
import * as THREE from './lib/three.js';
import { hash2 } from './noise.js';

const clamp01 = (v) => Math.min(1, Math.max(0, v));
const cache = new Map();

// Tileable value noise: lattice wraps with periods px, py.
function pnoise(x, y, px, py, seed) {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);
  const h = (a, b) => hash2((((a % px) + px) % px) + seed * 131, (((b % py) + py) % py) - seed * 71);
  const a = h(ix, iy);
  const b = h(ix + 1, iy);
  const c = h(ix, iy + 1);
  const d = h(ix + 1, iy + 1);
  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
}
function pfbm(u, v, base, oct, seed, sx = 1, sy = 1) {
  let s = 0;
  let a = 0.5;
  let n = 0;
  for (let o = 0; o < oct; o++) {
    const px = (base * sx) << o;
    const py = (base * sy) << o;
    s += a * pnoise(u * px, v * py, px, py, seed + o);
    n += a;
    a *= 0.5;
  }
  return s / n;
}

function make(key, size, paint, srgb = true) {
  if (cache.has(key)) return cache.get(key);
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d');
  paint(g, size);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.anisotropy = 8;
  cache.set(key, t);
  return t;
}
function field(g, size, fn) {
  const img = g.createImageData(size, size);
  const d = img.data;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const v = Math.round(clamp01(fn(x / size, y / size, x, y)) * 255);
      const i = (y * size + x) * 4;
      d[i] = d[i + 1] = d[i + 2] = v;
      d[i + 3] = 255;
    }
  }
  g.putImageData(img, 0, 0);
}

export const TEX = {
  // Board-formed concrete: blotches, rain streaks, panel joints and form-tie holes. Tile = 2.4 m.
  concrete: () => make('concrete', 512, (g, s) => {
    field(g, s, (u, v, x, y) => {
      const streak = pnoise(u * 48, v * 3, 48, 3, 5);
      return 0.8 + 0.15 * pfbm(u, v, 4, 5, 1) + 0.05 * (hash2(x, y) - 0.5) - 0.05 * Math.max(0, streak - 0.6) * 2.5;
    });
    g.fillStyle = 'rgba(0,0,0,0.16)';
    g.fillRect(0, 0, 2, s);
    g.fillRect(0, 0, s, 2);
    g.fillRect(0, s / 2, s, 2);
    g.fillStyle = 'rgba(0,0,0,0.3)';
    for (const fx of [0.25, 0.75]) {
      for (const fy of [0.125, 0.375, 0.625, 0.875]) {
        g.beginPath();
        g.arc(fx * s, fy * s, 2.6, 0, Math.PI * 2);
        g.fill();
      }
    }
  }),
  // Fine render or plaster. Tile = 2 m.
  render: () => make('render', 256, (g, s) => field(g, s, (u, v, x, y) => 0.9 + 0.07 * pfbm(u, v, 8, 4, 2) + 0.05 * (hash2(x + 7, y) - 0.5))),
  // Vertical timber or metal boards with shadow gaps, 8 boards per tile.
  cladding: () => make('cladding', 512, (g, s) => field(g, s, (u, v) => {
    const b = Math.floor(u * 8);
    const lu = u * 8 - b;
    const tone = 0.78 + 0.2 * hash2(b, 7);
    const grain = 0.9 + 0.1 * pnoise(u * 96, v * 3, 96, 3, 4);
    return lu < 0.05 ? 0.3 : tone * grain;
  })),
  // Decking boards, warmer variation.
  deck: () => make('deck', 512, (g, s) => field(g, s, (u, v) => {
    const b = Math.floor(u * 10);
    const lu = u * 10 - b;
    const tone = 0.74 + 0.26 * hash2(b, 3);
    const grain = 0.86 + 0.14 * pnoise(u * 120, v * 4, 120, 4, 6);
    const butt = Math.abs(((v + hash2(b, 9)) % 0.5) - 0.25) < 0.004 ? 0.5 : 1;
    return (lu < 0.06 ? 0.25 : tone * grain) * butt;
  })),
  // Sawn lumber grain running up the face.
  lumber: () => make('lumber', 256, (g, s) => field(g, s, (u, v) => 0.8 + 0.2 * pnoise(u * 28, v * 2, 28, 2, 8) - 0.06 * pnoise(u * 6, v * 1, 6, 1, 9))),
  // Oriented strand board sheathing.
  osb: () => make('osb', 256, (g, s) => {
    g.fillStyle = 'rgb(205,205,205)';
    g.fillRect(0, 0, s, s);
    let seed = 1;
    const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 900; i++) {
      const c = Math.round(150 + r() * 105);
      g.fillStyle = `rgba(${c},${c},${c},0.75)`;
      g.save();
      g.translate(r() * s, r() * s);
      g.rotate((r() - 0.5) * 0.6);
      g.fillRect(-r() * 14 - 4, -r() * 4 - 1.5, r() * 22 + 8, r() * 6 + 3);
      g.restore();
    }
  }),
  // Square paving slabs, 2 x 2 per tile, with joints.
  paving: () => make('paving', 256, (g, s) => field(g, s, (u, v, x, y) => {
    const cx = Math.floor(u * 2);
    const cy = Math.floor(v * 2);
    const lu = u * 2 - cx;
    const lv = v * 2 - cy;
    if (lu < 0.02 || lv < 0.02) return 0.45;
    return 0.82 + 0.12 * hash2(cx + 3, cy) + 0.05 * (hash2(x, y + 3) - 0.5) + 0.04 * pfbm(u, v, 4, 3, 11);
  })),
  grass: () => make('grass', 256, (g, s) => field(g, s, (u, v, x, y) => 0.7 + 0.25 * pfbm(u, v, 8, 5, 3) + 0.12 * (hash2(x, y + 11) - 0.5))),
  asphalt: () => make('asphalt', 256, (g, s) => field(g, s, (u, v, x, y) => 0.78 + 0.12 * pfbm(u, v, 4, 4, 12) + 0.16 * (hash2(x + 5, y) - 0.5))),
  gravel: () => make('gravel', 256, (g, s) => field(g, s, (u, v, x, y) => 0.72 + 0.24 * hash2(Math.floor(x / 2), Math.floor(y / 2)) + 0.06 * pfbm(u, v, 4, 3, 13))),
  leaf: () => make('leaf', 256, (g, s) => field(g, s, (u, v, x, y) => 0.55 + 0.4 * pfbm(u, v, 6, 4, 9) + 0.1 * (hash2(x, y + 21) - 0.5))),
  fabric: () => make('fabric', 128, (g, s) => field(g, s, (u, v, x, y) => 0.86 + 0.06 * ((x + y) % 2) + 0.06 * pfbm(u, v, 8, 3, 14))),
  // Brushed metal, streaks running horizontally.
  metal: () => make('metal', 256, (g, s) => field(g, s, (u, v) => 0.88 + 0.1 * pnoise(u * 2, v * 96, 2, 96, 15))),
  // Horizontal louvres for plant and air-handling units.
  louvre: () => make('louvre', 128, (g, s) => field(g, s, (u, v) => {
    const lv = (v * 10) % 1;
    return lv < 0.45 ? 0.55 + 0.25 * lv : 0.95;
  })),
  // Ceramic frit dots on spandrel glass.
  frit: () => make('frit', 128, (g, s) => {
    g.fillStyle = 'rgb(150,150,150)';
    g.fillRect(0, 0, s, s);
    g.fillStyle = 'rgb(255,255,255)';
    for (let i = 0; i < 8; i++) {
      for (let j = 0; j < 8; j++) {
        g.beginPath();
        g.arc((i + 0.5) * (s / 8), (j + 0.5) * (s / 8), s / 40, 0, Math.PI * 2);
        g.fill();
      }
    }
  }),
  // Monocrystalline PV cells with silver busbars, colour texture.
  pv: () => make('pv', 256, (g, s) => {
    g.fillStyle = '#c9d0d8';
    g.fillRect(0, 0, s, s);
    const n = 6;
    const c = s / n;
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) {
        g.fillStyle = '#16294a';
        g.fillRect(i * c + 1.5, j * c + 1.5, c - 3, c - 3);
        g.fillStyle = 'rgba(160,175,195,0.55)';
        g.fillRect(i * c + c * 0.32, j * c + 1.5, 1, c - 3);
        g.fillRect(i * c + c * 0.66, j * c + 1.5, 1, c - 3);
      }
    }
  }),
};

// Project a texture in object space using the dominant normal axis (box projection).
export function worldMapped(material, map, tile) {
  material.map = map;
  const scale = (1 / tile).toFixed(5);
  material.customProgramCacheKey = () => `wuv-${scale}`;
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vWuvP;\nvarying vec3 vWuvN;')
      .replace('#include <project_vertex>', `#include <project_vertex>
        vec4 wuvP = vec4(transformed, 1.0);
        vec3 wuvN = objectNormal;
        #ifdef USE_INSTANCING
          mat3 wim = mat3(instanceMatrix);
          vec3 ws2 = vec3(dot(wim[0], wim[0]), dot(wim[1], wim[1]), dot(wim[2], wim[2]));
          wuvP = instanceMatrix * wuvP;
          wuvN = wim * (wuvN / ws2);
        #endif
        vWuvP = wuvP.xyz;
        vWuvN = wuvN;`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vWuvP;\nvarying vec3 vWuvN;')
      .replace('#include <map_fragment>', `#ifdef USE_MAP
          vec3 wan = abs(normalize(vWuvN));
          vec2 wuv = (wan.x > wan.y && wan.x > wan.z) ? vWuvP.zy : ((wan.y > wan.z) ? vWuvP.xz : vWuvP.xy);
          diffuseColor *= texture2D(map, wuv * ${scale});
        #endif`);
  };
  return material;
}

// Prefiltered environment for reflections: a sky/ground gradient with a few soft light panels.
export function makeEnvironment(renderer, { top, horizon, ground, panel = 2.2, sunDir = null, sun = 0 }) {
  const scene = new THREE.Scene();
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: { uTop: { value: new THREE.Color(top) }, uHorizon: { value: new THREE.Color(horizon) }, uGround: { value: new THREE.Color(ground) } },
    vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform vec3 uTop; uniform vec3 uHorizon; uniform vec3 uGround; varying vec3 vP;
      void main(){ float h = normalize(vP).y; vec3 c = h > 0.0 ? mix(uHorizon, uTop, pow(h, 0.55)) : mix(uHorizon, uGround, pow(-h, 0.35)); gl_FragColor = vec4(c, 1.0); }`,
  });
  scene.add(new THREE.Mesh(new THREE.SphereGeometry(50, 32, 16), mat));
  if (panel > 0) {
    const pm = new THREE.MeshBasicMaterial({ color: new THREE.Color(1, 1, 1).multiplyScalar(panel), side: THREE.DoubleSide });
    const add = (w, h, x, y, z, rx, ry) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), pm);
      m.position.set(x, y, z);
      m.rotation.set(rx, ry, 0);
      scene.add(m);
    };
    add(30, 30, 0, 40, 0, Math.PI / 2, 0);
    add(18, 8, -38, 10, 8, 0, Math.PI / 2);
    add(14, 6, 30, 8, -26, 0, -Math.PI / 4);
  }
  if (sunDir && sun > 0) {
    const s = new THREE.Mesh(new THREE.SphereGeometry(2.5, 16, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(1, 0.95, 0.85).multiplyScalar(sun) }));
    s.position.copy(sunDir).normalize().multiplyScalar(45);
    scene.add(s);
  }
  const pmrem = new THREE.PMREMGenerator(renderer);
  const rt = pmrem.fromScene(scene, 0.035);
  pmrem.dispose();
  return rt.texture;
}
