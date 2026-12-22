// Coordinated-model kit: elements tagged by floor and discipline (architectural, structural, MEP), batched into
// instanced meshes, plus wall, framing and steel helpers and furniture. Used by the hero scene (js/hero.js) and by
// the Building design models (js/bim/). The Building design viewer itself is js/bim-viewer.js.
import * as THREE from './lib/three.js';
import { TEX, worldMapped } from './materials.js';

const UP = new THREE.Vector3(0, 1, 0);
const Q0 = new THREE.Quaternion();
const LAYERS = ['arch', 'struct', 'mep'];

// Material table: [texture, tile size in metres]. Structure stays one warm colour and MEP is split by system,
// following common coordination-model conventions.
const MAT_SPEC = {
  plinth: [null], grass: ['grass', 4], paving: ['paving', 1.2], asphalt: ['asphalt', 3], trunk: ['lumber', 0.8], leaf: ['leaf', 2.5],
  render: ['render', 2], cladding: ['cladding', 1.2], timber: ['deck', 1.4], fence: ['cladding', 0.8], interior: ['render', 2],
  mullion: ['metal', 1], metal: ['metal', 1], spandrel: ['frit', 0.6], roof: ['gravel', 1.5], glass: [null], water: [null],
  green: ['leaf', 1.2], pooltile: ['paving', 0.5], fabric: ['fabric', 0.4], wood: ['lumber', 0.8], white: ['render', 2],
  dark: [null], stone: ['render', 1], steel: ['metal', 1], framing: ['lumber', 0.8], lvl: ['lumber', 0.6], osb: ['osb', 1.2],
  concrete: ['concrete', 2.4], mech: ['metal', 1], equip: ['louvre', 0.6], plumb: [null], fire: [null], elec: [null], pv: ['pv', 1],
  light: [null], carpaint: [null], tyre: [null], carglass: [null],
};

const COLORS = {
  dark: {
    bg: '#10151D', plinth: '#1b2128', grass: '#3c5a3a', paving: '#8d8a84', asphalt: '#3b3e43', trunk: '#5a4636', leaf: '#3f6a43',
    render: '#e9e7e2', cladding: '#3a3f46', timber: '#a7764a', fence: '#8a6545', interior: '#d8d5ce', mullion: '#2b3036', metal: '#b9bec4',
    spandrel: '#56606b', roof: '#5c6168', glass: '#9cc9e6', water: '#3d9cc9', green: '#5b8a4f', pooltile: '#8fd0e6', fabric: '#6f7a88',
    wood: '#a07a55', white: '#eeeeea', dark: '#26292e', stone: '#c9c5bd',
    steel: '#e0663a', framing: '#e9a15f', lvl: '#d9884a', osb: '#d6a56c', concrete: '#a9a59d',
    mech: '#4cc0ee', equip: '#8fd8f6', plumb: '#46c08a', fire: '#f0605d', elec: '#ffc23d', pv: '#ffffff', light: '#fff1d6',
    carpaint: '#3d5a80', tyre: '#16181b', carglass: '#1c2733',
    hemiSky: '#c8d6f0', hemiGround: '#1a1f26', hemiI: 0.55, sunI: 1.5, glow: 2.4,
    env: { top: '#2a3b5c', horizon: '#56627c', ground: '#17191d', panel: 1.2 },
  },
  light: {
    bg: '#F6F6F4', plinth: '#d6d3cb', grass: '#8fb072', paving: '#cdcac3', asphalt: '#55585d', trunk: '#7a5c44', leaf: '#5f8f4f',
    render: '#f4f2ee', cladding: '#3c4047', timber: '#b78558', fence: '#9a7350', interior: '#e6e3dc', mullion: '#3a3f46', metal: '#c8cdd2',
    spandrel: '#5d6772', roof: '#7b8088', glass: '#a9d1ea', water: '#4fb0d8', green: '#6f9a5f', pooltile: '#9edaf0', fabric: '#7d8896',
    wood: '#b88b5f', white: '#f7f7f4', dark: '#2a2d32', stone: '#d9d5cc',
    steel: '#d8572b', framing: '#e39a52', lvl: '#d48140', osb: '#dcae76', concrete: '#b4b0a8',
    mech: '#1f97cf', equip: '#7cc7ea', plumb: '#1f9a62', fire: '#d63c37', elec: '#e2a400', pv: '#ffffff', light: '#fff6e6',
    carpaint: '#3d5a80', tyre: '#1b1d20', carglass: '#2a3540',
    hemiSky: '#ffffff', hemiGround: '#8c8e86', hemiI: 0.7, sunI: 2.4, glow: 0.25,
    env: { top: '#9cc3e8', horizon: '#eef2f5', ground: '#8a877e', panel: 2.4 },
  },
};

const GEO = {
  box: new THREE.BoxGeometry(1, 1, 1),
  cyl: new THREE.CylinderGeometry(0.5, 0.5, 1, 16),
  ball: new THREE.IcosahedronGeometry(0.5, 1),
  cone: new THREE.ConeGeometry(0.5, 1, 10),
};

// Collects building elements, then batches them into one InstancedMesh per floor, layer, material and shape.
export class Kit {
  constructor() {
    this.items = [];
    this.shapes = Object.create(null);
  }
  push(f, layer, mat, shape, pos, quat, scale) {
    this.items.push({ f, layer, mat, shape, m: new THREE.Matrix4().compose(pos, quat, scale) });
  }
  box(f, layer, mat, x0, y0, z0, x1, y1, z1) {
    this.push(f, layer, mat, 'box',
      new THREE.Vector3((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), Q0,
      new THREE.Vector3(Math.max(Math.abs(x1 - x0), 1e-3), Math.max(Math.abs(y1 - y0), 1e-3), Math.max(Math.abs(z1 - z0), 1e-3)));
  }
  tilted(f, layer, mat, x, y, z, w, h, d, rx) {
    this.push(f, layer, mat, 'box', new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), rx), new THREE.Vector3(w, h, d));
  }
  pipe(f, layer, mat, a, b, r, shape = 'cyl') {
    const A = new THREE.Vector3(...a);
    const B = new THREE.Vector3(...b);
    const dir = new THREE.Vector3().subVectors(B, A);
    const len = dir.length();
    if (len < 1e-4) return;
    dir.normalize();
    A.addScaledVector(dir, -r);
    B.addScaledVector(dir, r);
    this.push(f, layer, mat, shape, A.clone().add(B).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(UP, dir), new THREE.Vector3(r * 2, len + 2 * r, r * 2));
  }
  run(f, layer, mat, pts, r) {
    for (let i = 0; i < pts.length - 1; i++) this.pipe(f, layer, mat, pts[i], pts[i + 1], r);
  }
  // Rectangular duct along axis-aligned segments; w is the width, h the depth of horizontal runs.
  duct(f, layer, mat, pts, w, h) {
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i];
      const b = pts[i + 1];
      const ey = a[1] !== b[1] ? 0 : h / 2;
      this.box(f, layer, mat,
        Math.min(a[0], b[0]) - w / 2, Math.min(a[1], b[1]) - ey, Math.min(a[2], b[2]) - w / 2,
        Math.max(a[0], b[0]) + w / 2, Math.max(a[1], b[1]) + ey, Math.max(a[2], b[2]) + w / 2);
    }
  }
  cyl(f, layer, mat, x, y0, z, r, h, shape = 'cyl') {
    this.push(f, layer, mat, shape, new THREE.Vector3(x, y0 + h / 2, z), Q0, new THREE.Vector3(r * 2, h, r * 2));
  }
  ball(f, layer, mat, x, y, z, rx, ry = rx, rz = rx) {
    this.push(f, layer, mat, 'ball', new THREE.Vector3(x, y, z), Q0, new THREE.Vector3(rx * 2, ry * 2, rz * 2));
  }
  // Deciduous tree: trunk and three overlapping crowns. Conifer: trunk and stacked cones.
  tree(x, z, h = 5, r = 1.6, conifer = false) {
    this.cyl(-1, 'site', 'trunk', x, 0, z, 0.13 + r * 0.03, h * (conifer ? 0.35 : 0.55));
    if (conifer) {
      for (let i = 0; i < 3; i++) this.cyl(-1, 'site', 'leaf', x, h * (0.22 + i * 0.22), z, r * (1 - i * 0.25), h * 0.42, 'cone');
    } else {
      this.ball(-1, 'site', 'leaf', x, h * 0.66, z, r, r * 1.05, r);
      this.ball(-1, 'site', 'leaf', x + r * 0.55, h * 0.56, z + r * 0.2, r * 0.72);
      this.ball(-1, 'site', 'leaf', x - r * 0.45, h * 0.6, z - r * 0.35, r * 0.7);
    }
  }
  // Furniture and fittings from local boxes [mat, x0, y0, z0, x1, y1, z1], rotated by a multiple of 90°.
  piece(f, layer, parts, ox, oy, oz, rot = 0) {
    const t = (x, z) => (rot === 90 ? [-z, x] : rot === 180 ? [-x, -z] : rot === 270 ? [z, -x] : [x, z]);
    for (const [mat, x0, y0, z0, x1, y1, z1] of parts) {
      const [ax, az] = t(x0, z0);
      const [bx, bz] = t(x1, z1);
      this.box(f, layer, mat, ox + Math.min(ax, bx), oy + y0, oz + Math.min(az, bz), ox + Math.max(ax, bx), oy + y1, oz + Math.max(az, bz));
    }
  }
  build(mats) {
    const root = new THREE.Group();
    const floors = new Map();
    const floor = (f) => {
      if (!floors.has(f)) {
        const group = new THREE.Group();
        const layers = {};
        for (const l of [...LAYERS, 'site']) {
          layers[l] = new THREE.Group();
          group.add(layers[l]);
        }
        root.add(group);
        floors.set(f, { group, layers });
      }
      return floors.get(f);
    };
    const buckets = new Map();
    for (const it of this.items) {
      const key = `${it.f}|${it.layer}|${it.mat}|${it.shape}`;
      if (!buckets.has(key)) buckets.set(key, []);
      buckets.get(key).push(it);
    }
    for (const [key, list] of buckets) {
      const [f, layer, mat, shape] = key.split('|');
      const mesh = new THREE.InstancedMesh(GEO[shape] || this.shapes[shape], mats[mat], list.length);
      list.forEach((it, i) => mesh.setMatrixAt(i, it.m));
      mesh.frustumCulled = false;
      mesh.castShadow = !mats[mat].transparent && mat !== 'light';
      mesh.receiveShadow = !mats[mat].transparent;
      floor(Number(f)).layers[layer].add(mesh);
    }
    return { root, floors };
  }
}

// ---------- Furniture and fixtures (local coordinates in metres, front faces -z) ----------
const leg = (mat, x, z, h, s = 0.04) => [mat, x - s / 2, 0, z - s / 2, x + s / 2, h, z + s / 2];
export const SOFA = [
  ['fabric', -1.2, 0.08, -0.45, 1.2, 0.42, 0.45], ['fabric', -1.2, 0.42, 0.2, 1.2, 0.85, 0.45],
  ['fabric', -1.2, 0.42, -0.45, -1.02, 0.62, 0.45], ['fabric', 1.02, 0.42, -0.45, 1.2, 0.62, 0.45],
  ['fabric', -1.0, 0.42, -0.42, -0.02, 0.5, 0.2], ['fabric', 0.02, 0.42, -0.42, 1.0, 0.5, 0.2],
  leg('dark', -1.1, -0.38, 0.08), leg('dark', 1.1, -0.38, 0.08), leg('dark', -1.1, 0.38, 0.08), leg('dark', 1.1, 0.38, 0.08),
];
export const BED = [
  ['wood', -0.85, 0.05, -1.05, 0.85, 0.32, 1.05], ['white', -0.8, 0.32, -1.0, 0.8, 0.54, 1.0],
  ['fabric', -0.83, 0.5, -0.25, 0.83, 0.58, 1.02], ['white', -0.72, 0.54, -0.96, -0.08, 0.66, -0.62],
  ['white', 0.08, 0.54, -0.96, 0.72, 0.66, -0.62], ['fabric', -0.9, 0.05, -1.12, 0.9, 1.05, -1.02],
  ['wood', -1.35, 0, -1.05, -0.95, 0.5, -0.65], ['wood', 0.95, 0, -1.05, 1.35, 0.5, -0.65],
];
export const TABLE = (w, d, mat = 'wood') => [
  [mat, -w / 2, 0.72, -d / 2, w / 2, 0.76, d / 2],
  leg('dark', -w / 2 + 0.08, -d / 2 + 0.08, 0.72), leg('dark', w / 2 - 0.08, -d / 2 + 0.08, 0.72),
  leg('dark', -w / 2 + 0.08, d / 2 - 0.08, 0.72), leg('dark', w / 2 - 0.08, d / 2 - 0.08, 0.72),
];
export const CHAIR = [
  ['fabric', -0.22, 0.44, -0.22, 0.22, 0.49, 0.22], ['fabric', -0.22, 0.49, 0.17, 0.22, 0.9, 0.22],
  leg('dark', -0.19, -0.19, 0.44, 0.03), leg('dark', 0.19, -0.19, 0.44, 0.03), leg('dark', -0.19, 0.19, 0.44, 0.03), leg('dark', 0.19, 0.19, 0.44, 0.03),
];
export const STOOL = [['fabric', -0.18, 0.72, -0.18, 0.18, 0.77, 0.18], leg('metal', 0, 0, 0.72, 0.05), ['metal', -0.18, 0, -0.18, 0.18, 0.02, 0.18]];
export const WC = [['white', -0.19, 0, -0.3, 0.19, 0.4, 0.25], ['white', -0.2, 0.4, 0.1, 0.2, 0.75, 0.28]];
export const DESK = [
  ['white', -0.8, 0.72, -0.4, 0.8, 0.75, 0.4], ['metal', -0.78, 0, -0.35, -0.74, 0.72, 0.35], ['metal', 0.74, 0, -0.35, 0.78, 0.72, 0.35],
  ['dark', -0.28, 0.8, 0.22, 0.28, 1.12, 0.25], ['dark', -0.03, 0.75, 0.24, 0.03, 0.8, 0.3],
];
export const TASK_CHAIR = [['fabric', -0.24, 0.45, -0.24, 0.24, 0.52, 0.24], ['fabric', -0.22, 0.55, -0.32, 0.22, 1.0, -0.27], ['dark', -0.03, 0.05, -0.03, 0.03, 0.45, 0.03], ['dark', -0.3, 0, -0.3, 0.3, 0.05, 0.3]];
export const LOUNGER = [['white', -0.32, 0.2, -1.0, 0.32, 0.3, 0.55], ['white', -0.32, 0.3, 0.55, 0.32, 0.75, 0.95], leg('metal', -0.28, -0.9, 0.2), leg('metal', 0.28, -0.9, 0.2), leg('metal', -0.28, 0.85, 0.2), leg('metal', 0.28, 0.85, 0.2)];
export const CAR = [
  ['carpaint', -0.92, 0.3, -2.3, 0.92, 0.95, 2.3], ['carglass', -0.82, 0.95, -1.2, 0.82, 1.42, 1.0], ['carpaint', -0.84, 1.42, -1.0, 0.84, 1.48, 0.85],
  ['light', -0.85, 0.65, -2.32, -0.5, 0.78, -2.28], ['light', 0.5, 0.65, -2.32, 0.85, 0.78, -2.28], ['fire', -0.85, 0.7, 2.28, -0.45, 0.8, 2.32], ['fire', 0.45, 0.7, 2.28, 0.85, 0.8, 2.32],
];

// Wall builders. axis 'x' runs along x at z = fixed; axis 'z' runs along z at x = fixed.
// openings: [start, end, sill, head, kind] measured along the wall and up from its base; kind 'door' gives a solid leaf.
export function archWall(k, f, axis, fixed, a0, a1, y0, h, openings, mat, t = 0.3) {
  const put = (m, s0, s1, b0, b1, th, off = 0) => (axis === 'x'
    ? k.box(f, 'arch', m, s0, b0, fixed - th / 2 + off, s1, b1, fixed + th / 2 + off)
    : k.box(f, 'arch', m, fixed - th / 2 + off, b0, s0, fixed + th / 2 + off, b1, s1));
  let s = a0;
  for (const [o0, o1, sill, head, kind] of [...openings].sort((p, q) => p[0] - q[0])) {
    if (o0 > s) put(mat, s, o0, y0, y0 + h, t);
    if (sill > 0) put(mat, o0, o1, y0, y0 + sill, t);
    if (head < h) put(mat, o0, o1, y0 + head, y0 + h, t);
    const fw = 0.06;
    put('mullion', o0, o1, y0 + head - fw, y0 + head, 0.14);
    put('mullion', o0, o0 + fw, y0 + sill, y0 + head, 0.14);
    put('mullion', o1 - fw, o1, y0 + sill, y0 + head, 0.14);
    if (kind === 'door') {
      put('wood', o0 + fw, o1 - fw, y0 + sill, y0 + head - fw, 0.06);
      put('metal', o1 - 0.25, o1 - 0.2, y0 + 1.0, y0 + 1.5, 0.14);
    } else {
      put('glass', o0 + fw, o1 - fw, y0 + sill + fw, y0 + head - fw, 0.03);
      put('mullion', o0, o1, y0 + sill, y0 + sill + fw, 0.14);
      if (sill > 0.3) put('metal', o0 - 0.05, o1 + 0.05, y0 + sill - 0.03, y0 + sill, t + 0.12);
      const n = Math.max(1, Math.round((o1 - o0) / 2.2));
      for (let i = 1; i < n; i++) {
        const m = o0 + ((o1 - o0) * i) / n;
        put('mullion', m - 0.035, m + 0.035, y0 + sill, y0 + head, 0.12);
      }
    }
    s = o1;
  }
  if (s < a1) put(mat, s, a1, y0, y0 + h, t);
}

export function frameWall(k, f, axis, fixed, a0, a1, y0, h, openings, sheathe = 0, t = 0.14) {
  const put = (m, s0, s1, b0, b1, th = t, off = 0) => (axis === 'x'
    ? k.box(f, 'struct', m, s0, b0, fixed - th / 2 + off, s1, b1, fixed + th / 2 + off)
    : k.box(f, 'struct', m, fixed - th / 2 + off, b0, s0, fixed + th / 2 + off, b1, s1));
  const plate = 0.04;
  const stud = 0.04;
  const top = y0 + h - plate * 2;
  put('framing', a0, a1, y0, y0 + plate);
  put('framing', a0, a1, top, top + plate);
  put('framing', a0, a1, top + plate, y0 + h);
  for (let s = a0; s <= a1 - stud + 1e-6; s += 0.4) {
    const op = openings.find(([o0, o1]) => s + stud > o0 - 0.05 && s < o1 + 0.05);
    if (!op) {
      put('framing', s, s + stud, y0 + plate, top);
      continue;
    }
    const [, , sill, head] = op;
    if (sill > 0) put('framing', s, s + stud, y0 + plate, y0 + sill - 0.04);
    if (y0 + head + 0.3 < top) put('framing', s, s + stud, y0 + head + 0.3, top);
  }
  put('framing', a1 - stud, a1, y0 + plate, top);
  for (const [o0, o1, sill, head] of openings) {
    put('lvl', o0 - 0.08, o1 + 0.08, y0 + head, Math.min(y0 + head + 0.3, top));
    if (sill > 0) put('framing', o0, o1, y0 + sill - 0.04, y0 + sill);
    put('framing', o0 - 0.08, o0, y0 + plate, top);
    put('framing', o1, o1 + 0.08, y0 + plate, top);
  }
  // Mid-height fire blocking
  let s = a0;
  for (const [o0, o1] of [...openings].sort((p, q) => p[0] - q[0]).concat([[a1, a1]])) {
    if (o0 - s > 0.2) put('framing', s, o0, y0 + h * 0.5 - 0.02, y0 + h * 0.5 + 0.02, t * 0.9);
    s = o1;
  }
  if (sheathe) {
    const off = sheathe * (t / 2 + 0.006);
    let s2 = a0;
    for (const [o0, o1, sill, head] of [...openings].sort((p, q) => p[0] - q[0]).concat([[a1, a1, 0, h]])) {
      if (o0 > s2) put('osb', s2, o0, y0, y0 + h, 0.012, off);
      if (o1 > o0) {
        if (sill > 0) put('osb', o0, o1, y0, y0 + sill, 0.012, off);
        put('osb', o0, o1, y0 + head, y0 + h, 0.012, off);
      }
      s2 = o1;
    }
  }
}

// Wide-flange steel member along an axis, as flanges and web. dir 'x' or 'z'.
export function wBeam(k, f, dir, a0, a1, c, yTop, depth, bf, mat = 'steel') {
  const tf = Math.max(0.018, depth * 0.06);
  const tw = Math.max(0.012, depth * 0.035);
  const b = (x0, y0, z0, x1, y1, z1) => (dir === 'x' ? k.box(f, 'struct', mat, x0, y0, z0, x1, y1, z1) : k.box(f, 'struct', mat, z0, y0, x0, z1, y1, x1));
  b(a0, yTop - tf, c - bf / 2, a1, yTop, c + bf / 2);
  b(a0, yTop - depth, c - bf / 2, a1, yTop - depth + tf, c + bf / 2);
  b(a0, yTop - depth + tf, c - tw / 2, a1, yTop - tf, c + tw / 2);
}
export function wColumn(k, f, x, z, y0, y1, d = 0.36, mat = 'steel') {
  const tf = 0.025;
  k.box(f, 'struct', mat, x - d / 2, y0, z - d / 2, x + d / 2, y1, z - d / 2 + tf);
  k.box(f, 'struct', mat, x - d / 2, y0, z + d / 2 - tf, x + d / 2, y1, z + d / 2);
  k.box(f, 'struct', mat, x - 0.012, y0, z - d / 2, x + 0.012, y1, z + d / 2);
}

// Textured materials for every key in MAT_SPEC; colours come from paintMaterials().
export function createMaterials() {
  const mats = {};
  for (const [key, [tex, tile]] of Object.entries(MAT_SPEC)) {
    const glassy = key === 'glass' || key === 'water' || key === 'carglass';
    const metallic = ['steel', 'mullion', 'metal', 'mech', 'carpaint'].includes(key);
    const m = new THREE.MeshStandardMaterial({
      roughness: glassy ? 0.04 : key === 'pv' ? 0.25 : key === 'carpaint' ? 0.3 : metallic ? 0.45 : key === 'stone' || key === 'white' ? 0.5 : 0.85,
      metalness: glassy ? 0.1 : metallic ? 0.55 : key === 'pv' ? 0.3 : 0,
      transparent: key === 'glass' || key === 'water',
      opacity: key === 'glass' ? 0.26 : key === 'water' ? 0.82 : 1,
      depthWrite: !(key === 'glass' || key === 'water'),
      flatShading: key === 'leaf',
    });
    if (key === 'light') m.emissive = new THREE.Color('#fff1d6');
    if (tex) worldMapped(m, TEX[tex](), tile);
    mats[key] = m;
  }
  return mats;
}
export function paintMaterials(mats, theme) {
  const c = COLORS[theme];
  for (const [k, m] of Object.entries(mats)) if (c[k]) m.color.set(c[k]);
  if (mats.light) mats.light.emissiveIntensity = c.glow;
}
