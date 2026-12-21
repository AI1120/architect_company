// Shared kit for the Project types scenes (js/explorer.js and js/scenes/*.js).
// Everything is modelled at full size in metres. Boxes are batched into one instanced mesh per material;
// palms, trees, shrubs, cars and simple neighbouring roofs are instanced too.
import * as THREE from './lib/three.js';
import { mulberry32, clamp, lerp, noise2 } from './noise.js';
import { facadeGlass } from './glazing.js';
import { TEX, worldMapped } from './materials.js';

export const WATER_Y = -0.75;
export const H = 1400; // half-size of the ground and water planes; fog hides the edges

// ---------- Geometry helpers ----------
function merge(geos) {
  const parts = geos.map((g) => (g.index ? g.toNonIndexed() : g));
  const out = new THREE.BufferGeometry();
  for (const name of ['position', 'normal', 'uv']) {
    if (!parts.every((p) => p.attributes[name])) continue;
    const size = parts[0].attributes[name].itemSize;
    const arr = new Float32Array(parts.reduce((s, p) => s + p.attributes[name].count * size, 0));
    let o = 0;
    for (const p of parts) {
      arr.set(p.attributes[name].array, o);
      o += p.attributes[name].count * size;
    }
    out.setAttribute(name, new THREE.BufferAttribute(arr, size));
  }
  if (!out.attributes.normal) out.computeVertexNormals();
  return out;
}

function canvasTex(w, h, paint, srgb = true) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  paint(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.anisotropy = 8;
  return t;
}
function pixels(g, w, h, fn) {
  const img = g.createImageData(w, h);
  const d = img.data;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const [r, gr, b] = fn(x / w, y / h, x, y);
      const i = (y * w + x) * 4;
      d[i] = r;
      d[i + 1] = gr;
      d[i + 2] = b;
      d[i + 3] = 255;
    }
  }
  g.putImageData(img, 0, 0);
}
const hash = (a, b) => {
  let h = (Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};

// Barrel clay tile, colour. One tile = 1.2 m: 6 barrels across, 4 courses up the slope.
const tileTex = () => canvasTex(256, 256, (g, w, h) => pixels(g, w, h, (u, v, x, y) => {
  const c = Math.floor(u * 6);
  const r = Math.floor(v * 4);
  const lu = u * 6 - c;
  const lv = v * 4 - r;
  const k = hash(c, r);
  let s = 0.42 + 0.72 * Math.pow(Math.sin(Math.PI * lu), 0.65);
  if (lv < 0.2) s *= 0.5 + 0.5 * (lv / 0.2);
  if (lv > 0.94) s *= 1.08;
  s *= 0.92 + 0.12 * hash(x, y) + 0.08 * noise2(u * 9, v * 9);
  return [clamp((168 + 34 * k) * s, 0, 255), clamp((86 + 22 * k) * s, 0, 255), clamp((56 + 12 * k) * s, 0, 255)];
}));
// Standing-seam metal, greyscale detail. One tile = 1.8 m with 4 seams.
const seamTex = () => canvasTex(256, 64, (g, w, h) => pixels(g, w, h, (u, v, x, y) => {
  const lu = (u * 4) % 1;
  let s = 0.9 + 0.05 * hash(x, y);
  if (lu < 0.025) s = 1.15;
  else if (lu < 0.06) s = 0.62;
  const c = clamp(s * 220, 0, 255);
  return [c, c, c];
}));
// Running-bond brick with mortar joints, colour. One tile = 1.6 m: 8 bricks across, 24 courses.
const brickTex = () => canvasTex(512, 512, (g, w, h) => pixels(g, w, h, (u, v, x, y) => {
  const row = Math.floor(v * 24);
  const off = (row % 2) * 0.5;
  const col = Math.floor(u * 8 + off);
  const lu = u * 8 + off - col;
  const lv = v * 24 - row;
  const n = 0.9 + 0.1 * hash(x, y);
  if (lu < 0.035 || lv < 0.1) return [196 * n, 188 * n, 174 * n];
  const k = hash(col, row);
  const t = 0.88 + 0.14 * noise2(u * 40, v * 40);
  return [(148 + 40 * k) * t * n, (66 + 26 * k) * t * n, (50 + 16 * k) * t * n];
}));
// Palm frond alpha: a midrib with leaflets angled toward the tip.
const frondTex = () => canvasTex(512, 192, (g, w, h) => {
  const rnd = mulberry32(5351);
  g.fillStyle = '#000';
  g.fillRect(0, 0, w, h);
  g.translate(0, h / 2);
  g.fillStyle = '#fff';
  g.fillRect(0, -3, w, 6);
  for (const sign of [-1, 1]) {
    for (let x = 34; x < w - 10; x += 8 + rnd() * 5) {
      const t = x / w;
      const len = sign * 90 * (0.62 + rnd() * 0.38) * Math.pow(Math.sin(Math.PI * t), 0.48);
      const sweep = Math.min(w - x, Math.abs(len) * (0.35 + rnd() * 0.6));
      g.beginPath();
      g.moveTo(x - 4, 0);
      g.quadraticCurveTo(x - 1, len * 0.65, x + sweep, len);
      g.quadraticCurveTo(x + 12, len * 0.6, x + 5, 0);
      g.fill();
    }
  }
}, false);

// Small branch sprays add an irregular, light-permeable edge to the canopy.
// Each tree variant shares a single instanced set of these branch planes.
function sprayMap() {
  return canvasTex(128, 128, (g, w, h) => {
    const rand = mulberry32(432);
    g.fillStyle = '#000';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#fff';
    for (let i = 0; i < 240; i++) {
      const a = rand() * Math.PI * 2;
      const r = 58 * Math.pow(rand(), 0.62);
      g.beginPath();
      g.ellipse(64 + r * Math.cos(a), 64 + r * Math.sin(a), 3 + rand() * 5, 2.6, a + rand(), 0, 6.284);
      g.fill();
    }
  }, false);
}

function sprays(parts, centre, radii, count, rnd) {
  for (let j = 0; j < count; j++) {
    const angle = j * 2.39996;
    const y = rnd() * 1.8 - 0.8;
    const r = Math.sqrt(1 - y * y);
    const dir = new THREE.Vector3(r * Math.cos(angle), y, r * Math.sin(angle));
    const width = radii.x * (0.52 + rnd() * 0.48);
    const p = new THREE.PlaneGeometry(width, width * 0.85);
    p.rotateZ(rnd() * Math.PI);
    p.rotateY(angle);
    p.rotateX(rnd() * Math.PI);
    const pos = dir.clone().multiply(radii).add(centre);
    p.translate(pos.x, pos.y, pos.z);
    for (let i = 0; i < 4; i++) p.attributes.normal.setXYZ(i, dir.x, dir.y, dir.z);
    parts.push(p);
  }
}
// Palm trunk rings, greyscale. Runs along the tube's u coordinate.
const trunkTex = () => {
  const t = canvasTex(256, 16, (g, w, h) => pixels(g, w, h, (u, v, x, y) => {
    const r = (u * 24) % 1;
    const c = ((r < 0.14 ? 0.62 : 0.9) + 0.08 * hash(x, y)) * 235;
    return [c, c, c];
  }));
  t.repeat.set(2, 1);
  return t;
};
// Tileable ripple normal map from a sum of waves with integer wave numbers.
function waterNormals() {
  const s = 256;
  const rnd = mulberry32(91);
  const waves = [];
  // Wave numbers 4-13 per tile: short chop (about 0.8-2.5 m), no tile-sized swells that read as blotches.
  while (waves.length < 22) {
    const kx = Math.round((rnd() - 0.5) * 26);
    const ky = Math.round((rnd() - 0.5) * 26);
    const k = Math.hypot(kx, ky);
    if (k < 4 || k > 13) continue;
    waves.push({ kx, ky, a: 0.42 / k, ph: rnd() * 6.283 });
  }
  return canvasTex(s, s, (g) => pixels(g, s, s, (u, v) => {
    let dx = 0;
    let dy = 0;
    for (const w of waves) {
      const c = Math.cos(6.283 * (w.kx * u + w.ky * v) + w.ph) * w.a * 6.283;
      dx += w.kx * c;
      dy += w.ky * c;
    }
    const nx = -dx * 0.05;
    const ny = -dy * 0.05;
    const l = Math.hypot(nx, ny, 1);
    return [(nx / l * 0.5 + 0.5) * 255, (ny / l * 0.5 + 0.5) * 255, (1 / l * 0.5 + 0.5) * 255];
  }), false);
}

// Hip roof with UVs in tile units: u runs along the eave, v up the slope.
function hipGeo(W, D, slope, tile) {
  const swap = D > W;
  const L = Math.max(W, D);
  const S = Math.min(W, D);
  const Hr = (S / 2) * slope;
  const r = (L - S) / 2;
  const k = Math.sqrt(1 + slope * slope);
  const pos = [];
  const uv = [];
  const P = (a, b, y) => (swap ? new THREE.Vector3(b, y, a) : new THREE.Vector3(a, y, b));
  const e1 = new THREE.Vector3();
  const e2 = new THREE.Vector3();
  const face = (pts, uvf) => {
    const V = pts.map((p) => P(p[0], p[1], p[2]));
    for (let i = 1; i < pts.length - 1; i++) {
      let t = [0, i, i + 1];
      e1.subVectors(V[t[1]], V[t[0]]);
      e2.subVectors(V[t[2]], V[t[0]]);
      if (e1.cross(e2).y < 0) t = [0, i + 1, i];
      for (const j of t) {
        pos.push(V[j].x, V[j].y, V[j].z);
        const [a, b] = uvf(pts[j]);
        uv.push(a / tile, b / tile);
      }
    }
  };
  face([[-L / 2, S / 2, 0], [L / 2, S / 2, 0], [r, 0, Hr], [-r, 0, Hr]], (p) => [p[0], (S / 2 - p[1]) * k]);
  face([[L / 2, -S / 2, 0], [-L / 2, -S / 2, 0], [-r, 0, Hr], [r, 0, Hr]], (p) => [-p[0], (S / 2 + p[1]) * k]);
  face([[L / 2, S / 2, 0], [L / 2, -S / 2, 0], [r, 0, Hr]], (p) => [-p[1], (L / 2 - p[0]) * k]);
  face([[-L / 2, -S / 2, 0], [-L / 2, S / 2, 0], [-r, 0, Hr]], (p) => [p[1], (L / 2 + p[0]) * k]);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  return g;
}

function frondGeo(L, W, droop, fold) {
  const pos = [];
  const uv = [];
  const idx = [];
  const n = 10;
  for (let i = 0; i <= n; i++) {
    const s = i / n;
    for (let j = 0; j < 3; j++) {
      const t = j - 1;
      pos.push(s * L, -droop * s * s * L + Math.abs(t) * fold * (W / 2) * Math.min(1, s * 3), t * (W / 2));
      uv.push(s, 1 - j / 2);
    }
  }
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < 2; j++) {
      const a = i * 3 + j;
      idx.push(a, a + 3, a + 1, a + 1, a + 3, a + 4);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

// A palm: tapered, slightly curved trunk (royal palms get a green crown shaft) and a crown of alpha-tested fronds.
function makePalm(seed, h, lean, nF, fl, royal) {
  const rng = mulberry32(seed);
  const az = rng() * Math.PI * 2;
  const pts = [0, 0.34, 0.67, 1].map((t) => {
    const o = lean * Math.pow(t, 1.7);
    return new THREE.Vector3(Math.cos(az) * o, h * t, Math.sin(az) * o);
  });
  const curve = new THREE.CatmullRomCurve3(pts);
  const seg = 18;
  const trunk = new THREE.TubeGeometry(curve, seg, 1, 8, false);
  const P = trunk.attributes.position;
  const c = new THREE.Vector3();
  const v = new THREE.Vector3();
  for (let i = 0; i <= seg; i++) {
    const t = i / seg;
    curve.getPointAt(t, c);
    const rad = royal ? 0.2 + 0.05 * Math.sin(Math.PI * t * 0.9) + 0.12 * Math.pow(1 - t, 5) : 0.15 + 0.06 * (1 - t) + 0.1 * Math.pow(1 - t, 6);
    for (let j = 0; j <= 8; j++) {
      const k = i * 9 + j;
      v.fromBufferAttribute(P, k).sub(c).multiplyScalar(rad).add(c);
      P.setXYZ(k, v.x, v.y, v.z);
    }
  }
  trunk.computeVertexNormals();
  const top = curve.getPointAt(1);
  const parts = [];
  if (royal) {
    const shaft = new THREE.CylinderGeometry(0.19, 0.24, 1.7, 10);
    shaft.translate(top.x, top.y + 0.85, top.z);
    const uvs = shaft.attributes.uv;
    for (let i = 0; i < uvs.count; i++) uvs.setXY(i, 0.5, 0.5); // the solid midrib of the frond texture
    parts.push(shaft);
  }
  const crownY = top.y + (royal ? 1.6 : 0.2);
  nF += 7;
  for (let f = 0; f < nF; f++) {
    const g = frondGeo(fl * (0.78 + rng() * 0.38), 1.74, 0.36 + rng() * 0.18, -0.62);
    const pitch = lerp(1.19, -0.72, f / nF) + (rng() - 0.5) * 0.25;
    g.rotateX((rng() - 0.5) * 0.4);
    g.rotateZ(pitch);
    g.rotateY(f * 2.39996 + rng() * 0.3);
    g.translate(top.x, crownY, top.z);
    parts.push(g);
  }
  return { trunk, crown: merge(parts) };
}

function blob(R, detail, seed) {
  const g = new THREE.IcosahedronGeometry(R, detail);
  const P = g.attributes.position;
  const N = new Float32Array(P.count * 3);
  const v = new THREE.Vector3();
  for (let i = 0; i < P.count; i++) {
    v.fromBufferAttribute(P, i);
    const n = noise2(v.x * 1.1 + seed * 7.3, v.y * 1.1 + v.z * 0.8 + seed);
    const m = noise2(v.z * 2.3 - seed, v.x * 2.3 + v.y * 1.7);
    v.multiplyScalar(0.78 + 0.32 * n + 0.12 * m);
    P.setXYZ(i, v.x, v.y, v.z);
    v.normalize();
    N[i * 3] = v.x;
    N[i * 3 + 1] = v.y;
    N[i * 3 + 2] = v.z;
  }
  g.setAttribute('normal', new THREE.BufferAttribute(N, 3));
  return g;
}

// A broadleaf shade tree: trunk plus a canopy of lumpy, smooth-shaded blobs.
function makeTree(seed, detail, big = 1) {
  const rng = mulberry32(seed);
  const trunk = new THREE.CylinderGeometry(0.15, 0.27, 4.4, 7);
  trunk.translate(0, 2.2, 0);
  const parts = [];
  const limbs = [trunk], leaves = [];
  const nb = 6 + Math.floor(rng() * 3);
  for (let i = 0; i < nb; i++) {
    const a = rng() * Math.PI * 2;
    const r = (0.4 + rng() * 1.9) * big;
    const R = (1.3 + rng() * 1.1) * big;
    const g = blob(R, detail, seed + i);
    g.scale(1, 0.78, 1);
    const centre = new THREE.Vector3(Math.cos(a) * r, 4.4 + rng() * 2.2 * big, Math.sin(a) * r);
    if (detail > 0) {
      const start = new THREE.Vector3(0, 2.25 + rng(), 0);
      const dir = centre.clone().sub(start);
      const limb = new THREE.CylinderGeometry(0.045, 0.125, dir.length(), 5);
      limb.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, dir.normalize()));
      const mid = start.lerp(centre, 0.5);
      limb.translate(mid.x, mid.y, mid.z);
      limbs.push(limb);
      sprays(leaves, centre, new THREE.Vector3(R, R * 0.78, R), 28, rng);
    }
    g.translate(centre.x, centre.y, centre.z);
    parts.push(g);
  }
  return { trunk: merge(limbs), canopy: merge(parts), leaves: leaves.length ? merge(leaves) : null };
}

// Scale figures share geometry. Limbs taper between joints and the two
// legs and arms swing in opposite directions for a walking pose.
function pedestrian() {
  const oval = (x, y, z, w, h, d) => {
    const g = new THREE.SphereGeometry(1, 8, 6);
    g.scale(w, h, d);
    return g.translate(x, y, z);
  };
  const limb = (start, end, r0, r1) => {
    const a = new THREE.Vector3(...start), b = new THREE.Vector3(...end);
    const dir = b.clone().sub(a);
    const g = new THREE.CylinderGeometry(r1, r0, dir.length(), 7, 1, true);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, dir.normalize()));
    const mid = a.lerp(b, 0.5);
    return g.translate(mid.x, mid.y, mid.z);
  };
  const top = [oval(0, 1.19, 0, .22, .35, .135)];
  const trousers = [oval(0, .9, 0, .18, .16, .135)];
  const skin = [oval(0, 1.63, .025, .094, .121, .11), oval(0, 1.5, 0, .064, .1, .065)];
  const dark = [oval(0, 1.69, 0, .105, .079, .125)];
  for (const s of [-1, 1]) {
    const knee = [s * .1, .49, s * .085 + .06];
    const elbow = [s * .25, 1.13, -s * .12 - .04];
    trousers.push(limb([s * .086, .94, 0], knee, .094, .064), limb(knee, [s * .12, .08, s * .19], .068, .047));
    dark.push(oval(s * .12, .065, s * .19 + .045, .064, .062, .135));
    top.push(limb([s * .15, 1.39, 0], elbow, .077, .052));
    skin.push(limb(elbow, [s * .24, .87, -s * .18 + .045], .052, .034));
  }
  return [top, trousers, skin, dark].map(merge);
}

// A mid-size car, 4.6 m long, facing +x.
function makeCar() {
  const ext = (pts, depth, bevel) => {
    const sh = new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y)));
    const g = new THREE.ExtrudeGeometry(sh, { depth, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 2, curveSegments: 4 });
    g.translate(0, 0, -depth / 2);
    return g;
  };
  const body = ext([[-2.22, 0.32], [2.16, 0.32], [2.28, 0.5], [2.24, 0.74], [1.02, 0.88], [-1.9, 0.95], [-2.26, 0.82], [-2.28, 0.46]], 1.62, 0.08);
  const roof = new THREE.BoxGeometry(1.52, 0.06, 1.42);
  roof.translate(-0.48, 1.41, 0);
  const glass = ext([[1.06, 0.86], [0.32, 1.38], [-1.22, 1.4], [-1.92, 0.93]], 1.42, 0.04);
  const wheels = [];
  const trim = [];
  for (const side of [-1, 1]) {
    const pillar = new THREE.BoxGeometry(0.095, 0.52, 0.035);
    pillar.translate(-0.5, 1.16, side * 0.756);
    wheels.push(pillar);
    for (const x of [-1.34, -0.22]) {
      const handle = new THREE.BoxGeometry(0.16, 0.032, 0.035);
      handle.translate(x, 0.81, side * 0.9);
      trim.push(handle);
    }
  }
  for (const x of [-1.42, 1.38]) {
    for (const z of [-0.79, 0.79]) {
      const w = new THREE.CylinderGeometry(0.34, 0.34, 0.24, 16);
      w.rotateX(Math.PI / 2);
      w.translate(x, 0.34, z);
      wheels.push(w);
      const rim = new THREE.CylinderGeometry(0.21, 0.21, 0.26, 16);
      rim.rotateX(Math.PI / 2);
      rim.translate(x, 0.34, z);
      trim.push(rim);
      for (let j = 0; j < 6; j++) {
        const theta = j * Math.PI / 3;
        const hole = new THREE.CylinderGeometry(0.041, 0.041, 0.015, 5);
        hole.rotateX(Math.PI / 2);
        hole.translate(x + 0.125 * Math.cos(theta), 0.34 + 0.125 * Math.sin(theta), z + Math.sign(z) * 0.13);
        wheels.push(hole);
      }
    }
  }
  const lamps = [];
  const tails = [];
  for (const z of [-0.6, 0.6]) {
    const f = new THREE.BoxGeometry(0.06, 0.12, 0.38);
    f.translate(2.3, 0.66, z);
    lamps.push(f);
    const t = new THREE.BoxGeometry(0.06, 0.12, 0.34);
    t.translate(-2.33, 0.74, z);
    tails.push(t);
  }
  return { body: merge([body, roof]), glass, trim: merge(trim), wheels: merge(wheels), lamps: merge(lamps), tails: merge(tails) };
}

// An 8.4 m centre-console boat hull, bow toward +x.
function makeHull() {
  const sh = new THREE.Shape();
  sh.moveTo(-4, -1.25);
  sh.lineTo(1.6, -1.25);
  sh.quadraticCurveTo(3.6, -1.0, 4.2, 0);
  sh.quadraticCurveTo(3.6, 1.0, 1.6, 1.25);
  sh.lineTo(-4, 1.25);
  sh.lineTo(-4, -1.25);
  const g = new THREE.ExtrudeGeometry(sh, { depth: 1.1, bevelEnabled: true, bevelThickness: 0.08, bevelSize: 0.08, bevelSegments: 2, curveSegments: 10 });
  g.rotateX(-Math.PI / 2);
  return g;
}

export function createShared() {
  const shrub = blob(0.75, 2, 3);
  shrub.scale(1, 0.72, 1);
  shrub.translate(0, 0.42, 0);
  const sprigs = [];
  sprays(sprigs, new THREE.Vector3(0, 0.46, 0), new THREE.Vector3(0.69, 0.46, 0.69), 52, mulberry32(92));
  return {
    sprigs: merge(sprigs),
    box: new THREE.BoxGeometry(1, 1, 1),
    // 0, 1: royal palms; 2, 3: leaning coconut-style palms.
    palms: [
      makePalm(11, 12.5, 0.4, 15, 3.6, true),
      makePalm(23, 10.5, 0.7, 14, 3.4, true),
      makePalm(37, 8.5, 2.6, 16, 3.9, false),
      makePalm(41, 6.5, 1.4, 15, 3.5, false),
    ],
    trees: [makeTree(5, 2, 1), makeTree(17, 2, 1.15)],
    treeLow: makeTree(29, 0, 1.1),
    shrub,
    car: makeCar(),
    pedestrian: pedestrian(),
    hull: makeHull(),
    hipUnit: hipGeo(1.4, 1, 0.42, 0.1),
  };
}

// Large-scale patchiness for lawns, so a big plane of grass doesn't read as one flat colour.
function lawn(m) {
  const base = m.onBeforeCompile;
  m.customProgramCacheKey = () => 'lawn';
  m.onBeforeCompile = (shader) => {
    base(shader);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
        float lwHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float lwNoise(vec2 p) {
          vec2 i = floor(p); vec2 f = fract(p); f = f * f * (3.0 - 2.0 * f);
          return mix(mix(lwHash(i), lwHash(i + vec2(1.0, 0.0)), f.x), mix(lwHash(i + vec2(0.0, 1.0)), lwHash(i + vec2(1.0, 1.0)), f.x), f.y);
        }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        float lw1 = lwNoise(vWuvP.xz * 0.03) * 0.6 + lwNoise(vWuvP.xz * 0.09 + 7.0) * 0.4;
        float lw2 = lwNoise(vWuvP.xz * 0.55 + 17.0);
        diffuseColor.rgb *= mix(vec3(0.8, 0.86, 0.74), vec3(1.12, 1.05, 0.86), lw1) * (0.93 + 0.14 * lw2);`);
  };
  return m;
}

export function createMaterials() {
  const std = (color, roughness = 0.88, metalness = 0, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });
  const frondAlpha = frondTex();
  const splash = canvasTex(128, 128, (g, w, h) => {
    const light = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
    light.addColorStop(0, '#ffb961');
    light.addColorStop(.46, '#ff9d4c66');
    light.addColorStop(1, '#ff813300');
    g.fillStyle = light;
    g.fillRect(0, 0, w, h);
  });
  splash.wrapS = splash.wrapT = THREE.ClampToEdgeWrapping;
  const M = {
    stucco: worldMapped(std('#f1eee7', 0.92), TEX.render(), 2),
    stuccoCream: worldMapped(std('#ecdcc0', 0.92), TEX.render(), 2),
    stuccoGrey: worldMapped(std('#bdbcb6', 0.9), TEX.render(), 2),
    stuccoDark: worldMapped(std('#565b61', 0.88), TEX.render(), 2),
    trim: worldMapped(std('#fbfaf6', 0.8), TEX.render(), 2),
    concrete: worldMapped(std('#c3bfb6', 0.9), TEX.concrete(), 2.4),
    precast: worldMapped(std('#dcd6ca', 0.85), TEX.render(), 3),
    brick: worldMapped(std('#ffffff', 0.9), brickTex(), 1.6),
    glass: facadeGlass(false, false),
    glassLit: facadeGlass(false, true),
    cw: facadeGlass(true, false),
    cwLit: facadeGlass(true, true),
    spandrel: worldMapped(std('#3a454d', 0.35, 0.5), TEX.frit(), 1.2),
    frame: std('#2a2d31', 0.45, 0.6),
    steel: std('#34383d', 0.5, 0.65),
    alum: worldMapped(std('#b0b5b9', 0.4, 0.7), TEX.metal(), 2),
    louvre: worldMapped(std('#8f959a', 0.5, 0.5), TEX.louvre(), 0.6),
    garage: worldMapped(std('#efede8', 0.6), TEX.louvre(), 0.55),
    doorWood: worldMapped(std('#9c633b', 0.55), TEX.cladding(), 1.05),
    roofFlat: worldMapped(std('#dad8d1', 0.95), TEX.gravel(), 2),
    roofTile: std('#ffffff', 0.82, 0, { map: tileTex() }),
    ridge: std('#a85a3c', 0.8),
    roofMetal: std('#bcc2c7', 0.42, 0.65, { map: seamTex() }),
    paver: worldMapped(std('#dccfb6', 0.9), TEX.paving(), 1.0),
    slab: worldMapped(std('#cfccc4', 0.9), TEX.paving(), 3),
    sidewalk: worldMapped(std('#c6c3bb', 0.92), TEX.paving(), 3),
    asphalt: worldMapped(std('#3d3f42', 0.95), TEX.asphalt(), 5),
    curb: worldMapped(std('#c2beb5', 0.9), TEX.concrete(), 2.4),
    grass: lawn(worldMapped(std('#68744b', 1), TEX.grass(), 2.5)),
    hedge: worldMapped(std('#38562b', 1), TEX.leaf(), 1.5),
    leaf: worldMapped(std('#456530', 1), TEX.leaf(), 2.2),
    leafLight: worldMapped(std('#5d7b38', 1), TEX.leaf(), 2.2),
    bark: std('#6c5a4a', 1),
    trunk: std('#a29b8e', 0.95, 0, { map: trunkTex() }),
    frond: std('#638338', 0.85, 0, { alphaMap: frondAlpha, alphaTest: 0.52, side: THREE.DoubleSide, emissive: '#132006' }),
    sprays: std('#719240', 0.93, 0, { alphaMap: sprayMap(), alphaTest: 0.43, side: THREE.DoubleSide, emissive: '#142107' }),
    wood: worldMapped(std('#a5744b', 0.8), TEX.cladding(), 2.4),
    deck: worldMapped(std('#9e7352', 0.85), TEX.deck(), 2),
    timber: worldMapped(std('#cfa574', 0.75), TEX.lumber(), 1.5),
    pile: std('#5d4d3e', 0.95),
    railGlass: std('#a9c7cf', 0.05, 0.2, { transparent: true, opacity: 0.3, depthWrite: false }),
    pool: std('#36b3cb', 0.05, 0.1, { emissive: '#1aa6c8', emissiveIntensity: 0.05 }),
    reflect: std('#244b50', 0.13, 0.32),
    white: std('#f3f3f0', 0.6),
    paint: std('#efefe9', 0.7),
    yellow: std('#e0b13a', 0.7),
    dark: std('#1c2024', 0.9),
    awning: worldMapped(std('#2f5563', 0.9), TEX.fabric(), 1),
    pv: worldMapped(std('#ffffff', 0.25, 0.3), TEX.pv(), 1.6),
    spill: new THREE.MeshBasicMaterial({ map: splash, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0 }),
    lamp: std('#f6f1e4', 0.4, 0, { emissive: '#ffdfa6', emissiveIntensity: 0 }),
    sand: worldMapped(std('#d6c7a2', 1), TEX.gravel(), 1),
    rubber: std('#151617', 0.9),
    clothes: std('#ffffff', 0.9),
    carBody: std('#ffffff', 0.3, 0.5),
    carGlass: std('#11171d', 0.05, 0.8),
    carLamp: std('#e9eef0', 0.2, 0.2),
    carTail: std('#7a1612', 0.35),
    hull: std('#f4f4f1', 0.35, 0.1),
    water: std('#2b5866', 0.16, 0, { envMapIntensity: 0.55, normalMap: waterNormals(), normalScale: new THREE.Vector2(0.085, 0.085) }),
  };
  // Flag water in the otherwise opaque colour buffer for screen-space reflections.
  for (const surface of [M.water, M.pool, M.reflect]) {
    surface.onBeforeCompile = (shader) => {
      shader.fragmentShader = shader.fragmentShader.replace('#include <dithering_fragment>', 'gl_FragColor.a = 0.0;');
    };
  }
  M.frondDepth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, alphaMap: frondAlpha, alphaTest: 0.5 });
  return M;
}

// ---------- Scene kit ----------
const _m = new THREE.Matrix4();
const _r = new THREE.Matrix4();
const _p = new THREE.Vector3();
const _q = new THREE.Quaternion();
const _s = new THREE.Vector3();
const _e = new THREE.Euler();
const _a = new THREE.Vector3();
const _b = new THREE.Vector3();
const _c = new THREE.Color();
const UP = new THREE.Vector3(0, 1, 0);
const XAX = new THREE.Vector3(1, 0, 0);
const CAR_COLOURS = ['#f1f1ee', '#c7cace', '#1c1e21', '#2b3d56', '#8c1f1d', '#686c72', '#d6cfc0', '#30465a', '#f1f1ee', '#1c1e21'];

export class Kit {
  constructor(group, M, S, seed) {
    this.group = group;
    this.M = M;
    this.S = S;
    this.rng = mulberry32(seed);
    this.seed = seed;
    this.boxes = new Map();
    this.palms = [];
    this.trees = [];
    this.shrubs = [];
    this.cars = [];
    this.people = [];
    this.lights = [];
    this.hips = [];
  }
  r(a = 0, b = 1) {
    return a + (b - a) * this.rng();
  }
  push(mat, m) {
    let l = this.boxes.get(mat);
    if (!l) this.boxes.set(mat, (l = []));
    l.push(m.clone());
  }
  // Box by centre and size, optionally turned by ry and placed in frame F.
  box(mat, w, h, d, x, y, z, F = null, ry = 0) {
    _e.set(0, ry, 0);
    _q.setFromEuler(_e);
    _m.compose(_p.set(x, y, z), _q, _s.set(w, h, d));
    if (F) _m.premultiply(F);
    this.push(mat, _m);
  }
  // Box by extents.
  ext(mat, x0, x1, y0, y1, z0, z1, F = null) {
    this.box(mat, x1 - x0, y1 - y0, z1 - z0, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, F);
  }
  // A beam of section w x h from point a to point b.
  member(mat, ax, ay, az, bx, by, bz, w, h) {
    _a.set(ax, ay, az);
    _b.set(bx, by, bz);
    const len = _a.distanceTo(_b);
    _r.lookAt(_b, _a, Math.abs(by - ay) / len > 0.98 ? XAX : UP);
    _q.setFromRotationMatrix(_r);
    _m.compose(_p.addVectors(_a, _b).multiplyScalar(0.5), _q, _s.set(w, h, len));
    this.push(mat, _m);
  }
  face(x, z, ry, y = 0) {
    return new THREE.Matrix4().makeRotationY(ry).setPosition(x, y, z);
  }
  // Wall frames for a rectangle: local x runs along the wall, local z points out of it, local y is height.
  sides(x0, x1, z0, z1) {
    const cx = (x0 + x1) / 2;
    const cz = (z0 + z1) / 2;
    return {
      front: { F: this.face(cx, z1, 0), len: x1 - x0 },
      back: { F: this.face(cx, z0, Math.PI), len: x1 - x0 },
      right: { F: this.face(x1, cz, Math.PI / 2), len: z1 - z0 },
      left: { F: this.face(x0, cz, -Math.PI / 2), len: z1 - z0 },
    };
  }
  glassPick(p) {
    return this.rng() < p ? this.M.glassLit : this.M.glass;
  }
  // Window on a solid wall: glass just proud of the wall, aluminium frame, optional stucco surround.
  win(F, x, y, w, h, { surround = this.M.trim, frame = this.M.frame, lit = 0.45, cols = 0, transom = 0, depth = 0.09 } = {}) {
    this.box(this.glassPick(lit), w, h, 0.06, x, y + h / 2, -0.01, F);
    const f = 0.05;
    this.box(frame, w, f, 0.1, x, y + h - f / 2, 0, F);
    this.box(frame, w, f, 0.1, x, y + f / 2, 0, F);
    this.box(frame, f, h, 0.1, x - w / 2 + f / 2, y + h / 2, 0, F);
    this.box(frame, f, h, 0.1, x + w / 2 - f / 2, y + h / 2, 0, F);
    const nc = cols || (w > 1.3 ? Math.round(w / 0.95) : 1);
    for (let i = 1; i < nc; i++) this.box(frame, 0.045, h, 0.09, x - w / 2 + (w * i) / nc, y + h / 2, 0, F);
    if (transom) this.box(frame, w, 0.045, 0.09, x, y + h * 0.78, 0, F);
    if (surround) {
      const s = 0.15;
      this.box(surround, w + 2 * s, s, depth * 2, x, y + h + s / 2, 0, F);
      this.box(surround, w + 2 * s + 0.12, 0.08, depth * 2 + 0.08, x, y - 0.04, 0, F);
      this.box(surround, s, h, depth * 2, x - w / 2 - s / 2, y + h / 2, 0, F);
      this.box(surround, s, h, depth * 2, x + w / 2 + s / 2, y + h / 2, 0, F);
    }
  }
  door(F, x, y, w, h, mat = this.M.doorWood) {
    this.box(mat, w, h, 0.08, x, y + h / 2, -0.02, F);
    for (const yy of [y + 0.78, y + 1.26]) this.box(this.M.alum, 0.035, 0.035, 0.08, x + w / 2 - 0.15, yy, 0.055, F);
    this.box(this.M.alum, 0.032, 0.56, 0.032, x + w / 2 - 0.15, y + 1.02, 0.1, F);
    this.box(this.M.frame, w + 0.1, 0.06, 0.12, x, y + h + 0.03, 0, F);
    this.box(this.M.frame, 0.05, h, 0.12, x - w / 2 - 0.025, y + h / 2, 0, F);
    this.box(this.M.frame, 0.05, h, 0.12, x + w / 2 + 0.025, y + h / 2, 0, F);
  }
  garage(F, x, w, h = 2.45, y = 0.06) {
    this.box(this.M.garage, w, h, 0.08, x, y + h / 2, -0.03, F);
    const t = 0.16;
    this.box(this.M.trim, w + 2 * t, t, 0.14, x, y + h + t / 2, 0, F);
    this.box(this.M.trim, t, h, 0.14, x - w / 2 - t / 2, y + h / 2, 0, F);
    this.box(this.M.trim, t, h, 0.14, x + w / 2 + t / 2, y + h / 2, 0, F);
  }
  // Glazed wall from x0 to x1 on frame F: glass set back behind mullions, a spandrel band at each floor.
  // The building behind it must be inset by at least 0.2 m (the glass sits 0.05 to 0.11 m behind the wall line).
  curtain(F, x0, x1, y0, y1, { fh = 4, slab = 0.8, slabMat = this.M.spandrel, mull = this.M.frame, ms = 1.5, lit = 0.55, eyebrow = 0, fin = 0, finEvery = 2, glass = 'cw' } = {}) {
    const M = this.M;
    const w = x1 - x0;
    const nF = Math.max(1, Math.round((y1 - y0) / fh));
    const h = (y1 - y0) / nF;
    const bays = Math.max(1, Math.round(w / ms));
    const bw = w / bays;
    const G0 = glass === 'cw' ? M.cw : M.glass;
    const G1 = glass === 'cw' ? M.cwLit : M.glassLit;
    for (let f = 0; f < nF; f++) {
      const fy = y0 + f * h;
      for (let b = 0; b < bays; b += 3) {
        const n = Math.min(3, bays - b);
        this.box(this.rng() < lit ? G1 : G0, n * bw, h - slab, 0.06, x0 + (b + n / 2) * bw, fy + slab + (h - slab) / 2, -0.08, F);
      }
      // Recessed gasket and projecting pressure plate at the spandrel joint.
      if (slab > 0) this.box(mull, w, 0.065, 0.16, (x0 + x1) / 2, fy + slab, 0, F);
      if (slab > 0) this.box(slabMat, w, slab, 0.1, (x0 + x1) / 2, fy + slab / 2, -0.06, F);
      if (eyebrow) this.box(M.trim, w + 0.4, 0.25, eyebrow, (x0 + x1) / 2, fy + h + 0.05, eyebrow / 2, F);
    }
    for (let b = 0; b <= bays; b++) this.box(mull, 0.07, y1 - y0, 0.16, x0 + b * bw, (y0 + y1) / 2, 0, F);
    for (let f = 0; f <= nF; f++) this.box(mull, w, 0.07, 0.14, (x0 + x1) / 2, y0 + f * h, 0, F);
    if (fin) for (let b = 0; b <= bays; b += finEvery) this.box(M.alum, 0.12, y1 - y0, fin, x0 + b * bw, (y0 + y1) / 2, fin / 2, F);
  }
  // Hip roof (tile or standing-seam metal) with fascia, soffit, ridge and hip caps. y is the eave height.
  hip(mat, cx, y, cz, W, D, slope) {
    const M = this.M;
    const mesh = new THREE.Mesh(hipGeo(W, D, slope, mat === M.roofMetal ? 1.8 : 1.2), mat);
    mesh.position.set(cx, y, cz);
    mesh.castShadow = mesh.receiveShadow = true;
    this.group.add(mesh);
    const f = 0.24;
    this.ext(M.trim, cx - W / 2, cx + W / 2, y - f, y + 0.02, cz + D / 2 - 0.05, cz + D / 2);
    this.ext(M.trim, cx - W / 2, cx + W / 2, y - f, y + 0.02, cz - D / 2, cz - D / 2 + 0.05);
    this.ext(M.trim, cx - W / 2, cx - W / 2 + 0.05, y - f, y + 0.02, cz - D / 2, cz + D / 2);
    this.ext(M.trim, cx + W / 2 - 0.05, cx + W / 2, y - f, y + 0.02, cz - D / 2, cz + D / 2);
    this.ext(M.trim, cx - W / 2, cx + W / 2, y - f, y - f + 0.04, cz - D / 2, cz + D / 2);
    const cap = mat === M.roofTile ? M.ridge : M.alum;
    const S = Math.min(W, D);
    const Hr = (S / 2) * slope;
    const r = (Math.max(W, D) - S) / 2;
    const swap = D > W;
    const pt = (a, b) => (swap ? [cx + b, cz + a] : [cx + a, cz + b]);
    const [x0, z0] = pt(-r, 0);
    const [x1, z1] = pt(r, 0);
    if (r > 0.05) this.member(cap, x0, y + Hr + 0.03, z0, x1, y + Hr + 0.03, z1, 0.24, 0.12);
    const L2 = Math.max(W, D) / 2;
    for (const [a, b, ra] of [[-L2, -S / 2, -r], [-L2, S / 2, -r], [L2, -S / 2, r], [L2, S / 2, r]]) {
      const [ex, ez] = pt(a, b);
      const [rx, rz] = pt(ra, 0);
      this.member(cap, ex, y + 0.03, ez, rx, y + Hr + 0.03, rz, 0.22, 0.1);
    }
  }
  flatRoof(x0, x1, z0, z1, y, { parapet = 0.8, t = 0.25, wall = this.M.stucco, cap = this.M.trim } = {}) {
    this.ext(this.M.roofFlat, x0 + 0.01, x1 - 0.01, y - 0.2, y + 0.06, z0 + 0.01, z1 - 0.01);
    if (!parapet) return;
    const Y = y + parapet;
    this.ext(wall, x0, x1, y, Y, z1 - t, z1);
    this.ext(wall, x0, x1, y, Y, z0, z0 + t);
    this.ext(wall, x0, x0 + t, y, Y, z0 + t, z1 - t);
    this.ext(wall, x1 - t, x1, y, Y, z0 + t, z1 - t);
    this.ext(cap, x0 - 0.04, x1 + 0.04, Y, Y + 0.07, z1 - t - 0.02, z1 + 0.04);
    this.ext(cap, x0 - 0.04, x1 + 0.04, Y, Y + 0.07, z0 - 0.04, z0 + t + 0.02);
    this.ext(cap, x0 - 0.04, x0 + t + 0.02, Y, Y + 0.07, z0 + t, z1 - t);
    this.ext(cap, x1 - t - 0.02, x1 + 0.04, Y, Y + 0.07, z0 + t, z1 - t);
  }
  // A slab with a rectangular hole in it (for pools and basins).
  slabHole(mat, x0, x1, z0, z1, y0, y1, hx0, hx1, hz0, hz1) {
    this.ext(mat, x0, x1, y0, y1, z0, hz0);
    this.ext(mat, x0, x1, y0, y1, hz1, z1);
    this.ext(mat, x0, hx0, y0, y1, hz0, hz1);
    this.ext(mat, hx1, x1, y0, y1, hz0, hz1);
  }
  // Pool water set into a hole whose top is yTop, with stone coping around it.
  pool(x0, x1, z0, z1, yTop) {
    this.ext(this.M.pool, x0, x1, yTop - 1.2, yTop - 0.12, z0, z1);
    const c = 0.35;
    this.slabHole(this.M.trim, x0 - c, x1 + c, z0 - c, z1 + c, yTop - 0.02, yTop + 0.03, x0, x1, z0, z1);
  }
  plane(mat, x0, x1, z0, z1, y = 0) {
    const g = new THREE.PlaneGeometry(x1 - x0, z1 - z0);
    g.rotateX(-Math.PI / 2);
    g.translate((x0 + x1) / 2, y, (z0 + z1) / 2);
    const m = new THREE.Mesh(g, mat);
    m.receiveShadow = true;
    this.group.add(m);
    return m;
  }
  water(x0, x1, z0, z1) {
    const m = this.plane(this.M.water, x0, x1, z0, z1, WATER_Y);
    const uv = m.geometry.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) * (x1 - x0)) / 5, (uv.getY(i) * (z1 - z0)) / 5);
  }
  // Lawn everywhere. With a shoreline: a seawall at z = shore and open water beyond; with far, a distant shore.
  site({ shore = null, far = null } = {}) {
    const M = this.M;
    this.plane(M.grass, -H, H, -H, shore ?? H, 0);
    this.treeBelt(shore);
    if (shore === null) return;
    this.water(-H, H, shore, far ?? H);
    this.ext(M.concrete, -H, H, -2.4, 0.3, shore - 0.6, shore);
    if (far === null) return;
    this.plane(M.grass, -H, H, far + 5, H, 0.8);
    this.ext(M.sand, -H, H, WATER_Y - 0.6, 0.8, far, far + 5);
    for (let i = 0; i < 90; i++) {
      const x = this.r(-900, 900);
      const z = far + this.r(8, 90);
      const n = 2 + Math.floor(this.r(0, 5));
      for (let j = 0; j < n; j++) this.tree(x + this.r(-9, 9), z + this.r(-6, 6), this.r(1, 1.6), 0.8, true);
    }
    const mats = [M.stuccoGrey, M.cw, M.precast, M.concrete, M.stuccoGrey, M.cw];
    for (let i = 0; i < 34; i++) {
      const x = this.r(-850, 850);
      const w = this.r(16, 36);
      const d = this.r(14, 28);
      const h = this.r(8, 46) * (Math.abs(x) < 400 ? 1 : 0.6);
      const z = far + this.r(30, 120);
      this.ext(mats[i % mats.length], x - w / 2, x + w / 2, 0.8, h, z, z + d);
    }
  }
  // Distant belt of low trees between about 280 and 720 m out, so open land never reads as an empty field toward
  // the horizon. Uses its own random stream, so scenes keep the same layout. Skips the water side of a shoreline.
  treeBelt(shore = null) {
    const rnd = mulberry32((this.seed ?? 1) * 7 + 13);
    const r = (a, b) => a + (b - a) * rnd();
    for (let i = 0; i < 230; i++) {
      const a = r(0, Math.PI * 2);
      const rr = r(280, 720);
      const cx = Math.cos(a) * rr;
      const cz = Math.sin(a) * rr;
      if (shore !== null && cz > shore - 25) continue;
      const n = 2 + Math.floor(r(0, 4));
      for (let j = 0; j < n; j++) this.trees.push({ x: cx + r(-14, 14), y: 0, z: cz + r(-14, 14), s: r(1.2, 2), v: 2, ry: r(0, 6.283) });
    }
  }
  // A street along x with curbs, sidewalks and a centre line. gaps / gaps1 cut the z0 / z1 sidewalks for driveways.
  roadX(z0, z1, { x0 = -H, x1 = H, walk = 2.5, center = 'double', gaps = [], gaps1 = [] } = {}) {
    const M = this.M;
    this.ext(M.asphalt, x0, x1, 0, 0.03, z0, z1);
    const cut = (gs) => {
      const out = [];
      let a = x0;
      for (const [g0, g1] of [...gs].sort((p, q) => p[0] - q[0])) {
        if (g0 > a) out.push([a, g0]);
        a = Math.max(a, g1);
      }
      if (a < x1) out.push([a, x1]);
      return out;
    };
    for (const [a, b] of cut(gaps)) {
      this.ext(M.curb, a, b, 0, 0.15, z0 - 0.2, z0);
      if (walk) this.ext(M.sidewalk, a, b, 0, 0.14, z0 - 0.2 - walk, z0 - 0.2);
    }
    for (const [a, b] of cut(gaps1)) {
      this.ext(M.curb, a, b, 0, 0.15, z1, z1 + 0.2);
      if (walk) this.ext(M.sidewalk, a, b, 0, 0.14, z1 + 0.2, z1 + 0.2 + walk);
    }
    const zc = (z0 + z1) / 2;
    if (center === 'double') {
      this.ext(M.yellow, x0, x1, 0.03, 0.036, zc - 0.2, zc - 0.08);
      this.ext(M.yellow, x0, x1, 0.03, 0.036, zc + 0.08, zc + 0.2);
    } else if (center === 'dash') {
      for (let x = Math.max(x0, -300); x < Math.min(x1, 300); x += 9) this.ext(M.paint, x, x + 3, 0.03, 0.036, zc - 0.07, zc + 0.07);
    }
  }
  railGlass(x0, x1, z0, z1, y, h = 1.05) {
    this.ext(this.M.railGlass, x0, x1, y, y + h, z0, z1);
    this.ext(this.M.frame, x0, x1, y + h, y + h + 0.05, z0 - 0.015, z1 + 0.015);
  }
  postRail(x0, x1, z, y) {
    for (let x = x0; x <= x1; x += 2) this.ext(this.M.steel, x - 0.03, x + 0.03, y, y + 1.05, z - 0.03, z + 0.03);
    this.ext(this.M.steel, x0, x1, y + 1.0, y + 1.06, z - 0.035, z + 0.035);
    this.ext(this.M.steel, x0, x1, y + 0.5, y + 0.53, z - 0.015, z + 0.015);
  }
  // Street light: pole, arm toward local +x, lamp head (glows at dusk).
  lamp(x, z, ry = 0, h = 7, y = 0) {
    this.spill(x + 1.25 * Math.cos(ry), Math.max(0.17, y + 0.02), z - 1.25 * Math.sin(ry), h * 1.7, h * 1.7);
    const F = this.face(x, z, ry, y);
    this.box(this.M.steel, 0.16, h, 0.16, 0, h / 2, 0, F);
    this.box(this.M.steel, 1.5, 0.1, 0.1, 0.7, h - 0.1, 0, F);
    this.box(this.M.lamp, 0.65, 0.1, 0.28, 1.25, h - 0.2, 0, F);
  }
  spill(x, y, z, w, d) {
    this.lights.push(new THREE.Matrix4().makeRotationX(-Math.PI / 2).scale(new THREE.Vector3(w, d, 1)).setPosition(x, y, z));
  }
  bollard(x, z) {
    this.ext(this.M.steel, x - 0.09, x + 0.09, 0, 0.85, z - 0.09, z + 0.09);
    this.ext(this.M.lamp, x - 0.1, x + 0.1, 0.85, 1.0, z - 0.1, z + 0.1);
  }
  // Timber dock running along z, on piles.
  dock(x0, x1, z0, z1) {
    this.ext(this.M.deck, x0, x1, 0.1, 0.3, z0, z1);
    for (let z = z0 + 0.4; z <= z1; z += 3) {
      for (const x of [x0 + 0.15, x1 - 0.15]) this.ext(this.M.pile, x - 0.15, x + 0.15, -2.2, 0.75, z - 0.15, z + 0.15);
    }
  }
  boat(x, z, ry = 0) {
    const M = this.M;
    const F = this.face(x, z, ry);
    const hull = new THREE.Mesh(this.S.hull, M.hull);
    hull.applyMatrix4(new THREE.Matrix4().makeTranslation(0, WATER_Y - 0.35, 0).premultiply(F));
    hull.castShadow = hull.receiveShadow = true;
    this.group.add(hull);
    this.box(M.deck, 6.6, 0.05, 2.3, -0.4, WATER_Y + 0.84, 0, F);
    this.box(M.hull, 2.0, 0.75, 1.6, -0.2, WATER_Y + 1.22, 0, F);
    this.box(M.carGlass, 0.08, 0.5, 1.5, 0.82, WATER_Y + 1.5, 0, F);
    this.box(M.hull, 2.6, 0.06, 2.0, -0.6, WATER_Y + 2.5, 0, F);
    for (const zz of [-0.9, 0.9]) this.box(M.steel, 0.05, 0.9, 0.05, -1.8, WATER_Y + 2.05, zz, F);
  }
  // Props. v picks a variant: palms 0-1 royal, 2-3 coconut-style; default is a random royal.
  palm(x, z, s = 1, v = -1, y = 0) {
    this.palms.push({ x, y, z, s, v: v < 0 ? Math.floor(this.rng() * 2) : v, ry: this.r(0, 6.283) });
  }
  tree(x, z, s = 1, y = 0, low = false) {
    this.trees.push({ x, y, z, s, v: low ? 2 : Math.floor(this.rng() * 2), ry: this.r(0, 6.283) });
  }
  shrub(x, z, s = 1, y = 0) {
    this.shrubs.push({ x, y, z, s, ry: this.r(0, 6.283) });
  }
  shrubRow(x0, z0, x1, z1, step = 1.3, s = 1, y = 0) {
    const n = Math.max(1, Math.round(Math.hypot(x1 - x0, z1 - z0) / step));
    for (let i = 0; i <= n; i++) this.shrub(lerp(x0, x1, i / n) + this.r(-0.15, 0.15), lerp(z0, z1, i / n) + this.r(-0.15, 0.15), s * this.r(0.8, 1.15), y);
  }
  // Car facing +x when ry = 0.
  car(x, z, ry = 0, y = 0) {
    this.cars.push({ x, y, z, ry, c: CAR_COLOURS[Math.floor(this.rng() * CAR_COLOURS.length)] });
  }
  // Parking stalls along x between z0 and z1 (cars nose-in), filled at random.
  stalls(x0, x1, z0, z1, fill = 0.7, y = 0) {
    const w = 2.75;
    const n = Math.floor((x1 - x0) / w);
    for (let i = 0; i <= n; i++) this.ext(this.M.paint, x0 + i * w - 0.06, x0 + i * w + 0.06, y + 0.03, y + 0.036, z0, z1);
    for (let i = 0; i < n; i++) {
      if (this.rng() < fill) this.car(x0 + (i + 0.5) * w + this.r(-0.12, 0.12), (z0 + z1) / 2, Math.PI / 2 + (this.rng() < 0.5 ? 0 : Math.PI) + this.r(-0.04, 0.04), y);
    }
  }
  // A simple neighbouring house: stucco box, punched windows, instanced hip roof. Front faces local +z.
  ctxHouse(x, z, ry, w = 14, d = 10, h = 3.4, roof = this.M.roofTile, wall = this.M.stucco) {
    const F = this.face(x, z, ry);
    this.box(wall, w, h, d, 0, h / 2, 0, F);
    const Ff = new THREE.Matrix4().multiplyMatrices(F, this.face(0, d / 2, 0));
    for (const lx of [-w * 0.32, -w * 0.05, w * 0.3]) this.win(Ff, lx, 0.95, 1.4, 1.5, { lit: 0.5 });
    this.hips.push({ mat: roof, F, y: h, W: w + 1.2, D: d + 1.2 });
  }
  // A plain neighbouring block with punched windows on every side and a parapet roof.
  ctxBlock(x0, x1, z0, z1, floors, fh = 3.6, wall = this.M.stucco, { lit = 0.4, ww = 1.5 } = {}) {
    const top = 0.3 + floors * fh;
    this.ext(wall, x0, x1, 0, top, z0, z1);
    for (const f of Object.values(this.sides(x0, x1, z0, z1))) {
      const n = Math.max(1, Math.floor(f.len / 3.4));
      for (let fl = 0; fl < floors; fl++) {
        for (let i = 0; i < n; i++) this.win(f.F, -f.len / 2 + (f.len * (i + 0.5)) / n, 0.3 + fl * fh + 0.9, ww, fh * 0.48, { surround: null, lit });
      }
    }
    this.flatRoof(x0, x1, z0, z1, top, { parapet: 0.9, wall });
  }
  // Rows of neighbouring homes on a loose street grid: hip-roofed and flat-roofed modern houses, some two-story,
  // each with a yard tree or palm, so the land around a site reads as a neighbourhood. rows: [{ z, ry }]; a house
  // with ry = 0 faces +z, ry = PI faces -z. Returns isNear(x, z), true on a house row, to keep trees off the roofs.
  suburb(rows, { x0 = -220, x1 = 220, lot = 27, avoid = () => false } = {}) {
    const M = this.M;
    const walls = [M.stucco, M.stuccoCream, M.stuccoGrey, M.stucco, M.stuccoCream];
    for (const { z, ry = 0 } of rows) {
      const front = Math.cos(ry);
      for (let x = x0 + this.r(0, lot); x < x1; x += lot + this.r(-4, 4)) {
        const w = this.r(11, 16);
        const d = this.r(9, 12);
        if (this.rng() < 0.08 || avoid(x, z) || avoid(x - w / 2 - 3, z) || avoid(x + w / 2 + 3, z)) continue;
        if (this.rng() < 0.3) {
          const floors = this.rng() < 0.5 ? 1 : 2;
          this.ctxBlock(x - w / 2, x + w / 2, z - d / 2, z + d / 2, floors, 3.3, this.rng() < 0.6 ? M.stucco : M.stuccoGrey, { lit: 0.35, ww: 2.2 });
        } else {
          this.ctxHouse(x, z, ry, w, d, this.rng() < 0.35 ? 6.3 : 3.4, M.roofTile, walls[Math.floor(this.r(0, walls.length))]);
        }
        const tx = x + this.r(-w / 2, w / 2);
        const tz = z + front * (d / 2 + this.r(3, 6));
        if (this.rng() < 0.45) this.palm(tx, tz, this.r(0.8, 1.1));
        else if (this.rng() < 0.8) this.tree(tx, tz, this.r(0.75, 1.2));
        if (this.rng() < 0.4) this.car(x + this.r(-w / 2, w / 2) * 0.6, z + front * (d / 2 + 4.5), Math.PI / 2);
      }
    }
    return (x, z) => rows.some((row) => Math.abs(z - row.z) < 8) && x > x0 - 10 && x < x1 + 10;
  }
  // Clusters of trees and palms scattered in a ring around the site, skipping wherever avoid(x, z) is true.
  context({ n = 110, rMin = 60, rMax = 260, avoid = () => false, palms = 0.3 } = {}) {
    let placed = 0;
    let tries = 0;
    while (placed < n && tries++ < n * 30) {
      const a = this.r(0, Math.PI * 2);
      const rr = Math.sqrt(lerp(rMin * rMin, rMax * rMax, this.rng()));
      const cx = Math.cos(a) * rr;
      const cz = Math.sin(a) * rr;
      if (avoid(cx, cz)) continue;
      const k = 1 + Math.floor(this.r(0, 4));
      for (let j = 0; j < k; j++) {
        const x = cx + this.r(-7, 7);
        const z = cz + this.r(-7, 7);
        if (avoid(x, z)) continue;
        if (this.rng() < palms) this.palm(x, z, this.r(0.85, 1.15));
        else this.tree(x, z, this.r(0.9, 1.5), 0, rr > 150);
        placed++;
      }
    }
  }
  person(x, z, ry, y, top, legs = this.M.dark, skin = this.M.timber) {
    this.people.push({ x, y, z, ry, s: 0.92 + 0.15 * hash(41, this.people.length), colors: [top.color, legs.color, skin.color, this.M.dark.color] });
  }
  // Outdoor seating, set back from the front railing.
  cafe(x, y, z) {
    const M = this.M;
    this.box(M.timber, .63, .055, .63, x, y + .72, z);
    this.box(M.steel, .075, .7, .075, x, y + .35, z);
    this.box(M.steel, .48, .04, .48, x, y + .02, z);
    for (const s of [-1, 1]) {
      this.box(M.wood, .48, .065, .48, x + s * .68, y + .45, z);
      for (let i = 0; i < 4; i++) this.box(M.timber, .055, .065, .48, x + s * .9, y + .54 + i * .1, z);
      for (const a of [-1, 1]) for (const b of [-1, 1]) {
        const height = a === s ? .9 : .42;
        this.box(M.steel, .035, height, .035, x + s * .68 + a * .205, y + height / 2, z + b * .2);
      }
    }
  }
  // Turn everything collected into instanced meshes.
  finish() {
    const { M, S, group } = this;
    const add = (mesh, shadow = true) => {
      mesh.castShadow = shadow;
      mesh.receiveShadow = true;
      group.add(mesh);
      return mesh;
    };
    for (const [mat, list] of this.boxes) {
      const im = new THREE.InstancedMesh(S.box, mat, list.length);
      list.forEach((m, i) => im.setMatrixAt(i, m));
      add(im, !mat.transparent);
    }
    const place = (list, i, item) => {
      _e.set(0, item.ry, 0);
      _q.setFromEuler(_e);
      _m.compose(_p.set(item.x, item.y, item.z), _q, _s.setScalar(item.s));
      for (const im of list) im.setMatrixAt(i, _m);
    };
    S.palms.forEach((v, vi) => {
      const items = this.palms.filter((p) => p.v === vi);
      if (!items.length) return;
      const trunk = add(new THREE.InstancedMesh(v.trunk, M.trunk, items.length));
      const crown = add(new THREE.InstancedMesh(v.crown, M.frond, items.length));
      crown.customDepthMaterial = M.frondDepth;
      items.forEach((p, i) => {
        place([trunk, crown], i, p);
        crown.setColorAt(i, _c.setRGB(this.r(0.82, 1.1), this.r(0.88, 1.08), this.r(0.8, 1)));
      });
    });
    [...S.trees, S.treeLow].forEach((v, vi) => {
      const items = this.trees.filter((t) => t.v === vi);
      if (!items.length) return;
      const trunk = add(new THREE.InstancedMesh(v.trunk, M.bark, items.length), vi !== 2);
      const canopy = add(new THREE.InstancedMesh(v.canopy, vi === 1 ? M.leafLight : M.leaf, items.length), vi !== 2);
      const parts = [trunk, canopy];
      if (v.leaves) parts.push(add(new THREE.InstancedMesh(v.leaves, M.sprays, items.length), false));
      items.forEach((t, i) => {
        place(parts, i, t);
        const k = this.r(0.8, 1.12);
        canopy.setColorAt(i, _c.setRGB(k * this.r(0.92, 1.08), k, k * this.r(0.85, 1)));
      });
    });
    if (this.shrubs.length) {
      const sh = add(new THREE.InstancedMesh(S.shrub, M.hedge, this.shrubs.length));
      const leaves = add(new THREE.InstancedMesh(S.sprigs, M.sprays, this.shrubs.length), false);
      this.shrubs.forEach((t, i) => {
        place([sh, leaves], i, t);
        leaves.setColorAt(i, _c.setRGB(0.67, 0.68 + 0.48 * hash(i, 47), 0.62));
        const k = this.r(0.8, 1.25);
        sh.setColorAt(i, _c.setRGB(k * this.r(0.9, 1.15), k, k * 0.9));
      });
    }
    if (this.lights.length) {
      const light = new THREE.InstancedMesh(new THREE.PlaneGeometry(), M.spill, this.lights.length);
      this.lights.forEach((m, i) => light.setMatrixAt(i, m));
      light.renderOrder = 2;
      group.add(light);
    }
    if (this.people.length) {
      const parts = S.pedestrian.map((g) => add(new THREE.InstancedMesh(g, M.clothes, this.people.length)));
      this.people.forEach((p, i) => {
        place(parts, i, p);
        parts.forEach((mesh, j) => mesh.setColorAt(i, p.colors[j]));
      });
    }
    if (this.cars.length) {
      const C = S.car;
      const parts = [[C.body, M.carBody], [C.glass, M.carGlass], [C.wheels, M.rubber], [C.trim, M.alum], [C.lamps, M.carLamp], [C.tails, M.carTail]]
        .map(([g, m]) => add(new THREE.InstancedMesh(g, m, this.cars.length)));
      this.cars.forEach((c, i) => {
        place(parts, i, { ...c, s: 1 });
        parts[0].setColorAt(i, _c.set(c.c));
      });
    }
    const roofs = new Map();
    for (const h of this.hips) {
      if (!roofs.has(h.mat)) roofs.set(h.mat, []);
      roofs.get(h.mat).push(h);
    }
    for (const [mat, list] of roofs) {
      const im = add(new THREE.InstancedMesh(S.hipUnit, mat, list.length));
      list.forEach((h, i) => {
        _m.compose(_p.set(0, h.y, 0), _q.identity(), _s.set(h.W / 1.4, h.D, h.D)).premultiply(h.F);
        im.setMatrixAt(i, _m);
      });
    }
    group.traverse((o) => {
      if (o.isInstancedMesh) o.computeBoundingSphere();
    });
  }
}
