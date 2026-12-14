// Building design viewer: a coordinated model of an example home and office, drawn as three discipline
// layers (architectural, structural, MEP) that can be switched off, with floors that pull apart.
import * as THREE from './lib/three.js';
import { clamp, lerp, easeInOutCubic } from './noise.js';
import { TEX, worldMapped, makeEnvironment } from './materials.js';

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
      const mesh = new THREE.InstancedMesh(GEO[shape], mats[mat], list.length);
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
function car(k, x, z, rot = 0) {
  k.piece(-1, 'site', CAR, x, 0, z, rot);
  const along = rot === 90 || rot === 270;
  for (const [a, b] of [[-1.45, -0.86], [1.45, -0.86], [-1.45, 0.86], [1.45, 0.86]]) {
    const cx = along ? x + a : x + b;
    const cz = along ? z + b : z + a;
    if (along) k.pipe(-1, 'site', 'tyre', [cx, 0.33, cz - 0.11], [cx, 0.33, cz + 0.11], 0.33);
    else k.pipe(-1, 'site', 'tyre', [cx - 0.11, 0.33, cz], [cx + 0.11, 0.33, cz], 0.33);
  }
}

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

// ---------- Example 1: two-storey family home with a 4 m steel cantilever ----------
function buildHome() {
  const k = new Kit();
  const G = 0.2;
  const L1 = 3.2;
  const RF = 6.4;
  const T = 0.3;

  // ---- Site ----
  k.box(-1, 'site', 'plinth', -9, -0.8, -8, 27, -0.05, 17);
  k.box(-1, 'site', 'grass', -9, -0.05, -6.8, 27, 0, 17);
  k.box(-1, 'site', 'paving', -9, -0.05, -8, 27, 0.04, -6.8);
  k.box(-1, 'site', 'asphalt', -8, 0, -6.8, -1.6, 0.04, 4);
  k.box(-1, 'site', 'paving', -1.6, 0, 0.8, -0.15, 0.05, 2.1);
  k.box(-1, 'site', 'timber', 12.2, 0, -0.6, 17.6, 0.15, 9.6);
  k.box(-1, 'site', 'paving', 17.6, 0, -0.6, 25.8, 0.14, 0);
  k.box(-1, 'site', 'paving', 17.6, 0, 7.6, 25.8, 0.14, 8.2);
  k.box(-1, 'site', 'paving', 17.6, 0, 0, 18.2, 0.14, 7.6);
  k.box(-1, 'site', 'paving', 25.2, 0, 0, 25.8, 0.14, 7.6);
  k.box(-1, 'site', 'pooltile', 18.2, 0, 0, 25.2, 0.012, 7.6);
  k.box(-1, 'site', 'water', 18.2, 0.012, 0, 25.2, 0.1, 7.6);
  for (let i = 0; i < 3; i++) k.box(-1, 'site', 'pooltile', 18.2, 0.012, 5.6 + i * 0.4, 19.0 - i * 0.25, 0.08 - i * 0.02, 7.6);
  k.box(-1, 'site', 'green', -8.8, 0, 15.2, 26.4, 1.1, 16.4);
  k.box(-1, 'site', 'fence', 26.45, 0, -6.6, 26.6, 1.8, 16.4);
  for (let z = -6.6; z <= 16.4; z += 2.4) k.box(-1, 'site', 'wood', 26.42, 0, z - 0.05, 26.63, 1.85, z + 0.05);
  [[-6, 11, false], [-2.5, 13.2, true], [21, 12.5, false], [24.5, 13.2, true], [10, -5.2, false], [-6.5, 7, true], [15, 13.5, false]]
    .forEach(([x, z, c], i) => k.tree(x, z, (c ? 7 : 5) + (i % 3) * 0.8, c ? 1.5 : 1.6 + (i % 2) * 0.4, c));
  for (const [x, z] of [[2, 10.0], [3.2, 10.4], [9.5, 10.2], [10.8, 9.9], [-1.0, 6.4], [-1.1, 8.0], [13, -1.3], [14.4, -1.4]]) k.ball(-1, 'site', 'leaf', x, 0.45, z, 0.6, 0.5, 0.6);
  car(k, -4.6, -2.6, 0);
  k.box(-1, 'site', 'dark', -8.4, 0, -6.6, -8.1, 1.1, -6.3);
  for (const z of [-5.5, -2.5, 0.5]) {
    k.cyl(-1, 'site', 'metal', -1.25, 0, z, 0.07, 0.6);
    k.cyl(-1, 'site', 'light', -1.25, 0.6, z, 0.075, 0.08);
  }
  k.piece(-1, 'site', LOUNGER, 16.6, 0.15, 2.0, 0);
  k.piece(-1, 'site', LOUNGER, 16.6, 0.15, 4.3, 0);
  k.piece(-1, 'site', TABLE(1.8, 0.9), 14.2, 0.15, 7.2, 0);
  for (const [dx, dz, r] of [[-0.5, -0.75, 180], [0.5, -0.75, 180], [-0.5, 0.75, 0], [0.5, 0.75, 0]]) k.piece(-1, 'site', CHAIR, 14.2 + dx, 0.15, 7.2 + dz, r);

  // ---- Structure ----
  k.box(0, 'struct', 'concrete', -0.2, 0, -0.2, 12.2, G, 9.2);
  frameWall(k, 0, 'x', 0, 0, 12, G, 2.74, [[1.5, 10.5, 0, 2.4]]);
  frameWall(k, 0, 'x', 9, 0, 12, G, 2.74, [[2, 4, 0.9, 2.4], [7, 9.5, 0.9, 2.4]], 1);
  frameWall(k, 0, 'z', 0, 0, 9, G, 2.74, [[0.9, 2.0, 0, 2.3], [3, 6, 0.9, 2.4]], -1);
  frameWall(k, 0, 'z', 12, 0, 9, G, 2.74, [[2, 7, 0, 2.4]]);
  for (const z of [1, 8]) {
    k.box(0, 'struct', 'steel', 11.92, G, z - 0.08, 12.08, 2.94, z + 0.08);
    k.box(0, 'struct', 'steel', 11.82, G, z - 0.18, 12.18, G + 0.02, z + 0.18);
  }
  for (let x = 0.2; x < 16; x += 0.4) k.box(1, 'struct', 'lvl', x - 0.03, 2.94, 0, x + 0.03, 3.2, 9);
  for (const z of [0.02, 8.98]) k.box(1, 'struct', 'framing', 0, 2.94, z - 0.02, 16, 3.2, z + 0.02);
  for (let x = 0.4; x < 15.8; x += 0.4) k.box(1, 'struct', 'framing', x - 0.17, 2.98, 4.47, x + 0.17, 3.16, 4.53);
  for (const z of [1, 8]) {
    wBeam(k, 1, 'x', 3, 16, z, 3.2, 0.26, 0.2);
    for (const x of [3.05, 15.95]) k.box(1, 'struct', 'steel', x - 0.02, 2.94, z - 0.12, x + 0.02, 3.2, z + 0.12);
  }
  frameWall(k, 1, 'x', 0, 3, 16, L1, 2.9, [[4, 15, 0.9, 2.5]]);
  frameWall(k, 1, 'x', 9, 3, 16, L1, 2.9, [[5, 7, 0.9, 2.5], [10, 12, 0.9, 2.5]], 1);
  frameWall(k, 1, 'z', 3, 0, 9, L1, 2.9, [], -1);
  frameWall(k, 1, 'z', 16, 0, 9, L1, 2.9, [[1.5, 7.5, 0, 2.6]]);
  for (let x = 3.2; x < 16; x += 0.4) k.box(2, 'struct', 'lvl', x - 0.03, 6.1, 0, x + 0.03, 6.36, 9);
  for (const z of [0.02, 8.98]) k.box(2, 'struct', 'framing', 3, 6.1, z - 0.02, 16, 6.36, z + 0.02);
  for (let x = 3.4; x < 15.8; x += 0.4) k.box(2, 'struct', 'framing', x - 0.17, 6.14, 4.47, x + 0.17, 6.32, 4.53);

  // ---- Architecture ----
  archWall(k, 0, 'x', 0, -T / 2, 12 + T / 2, 0, L1, [[1.5, 10.5, 0.2, 2.6]], 'cladding');
  archWall(k, 0, 'x', 9, -T / 2, 12 + T / 2, 0, L1, [[2, 4, 1.1, 2.6], [7, 9.5, 1.1, 2.6]], 'cladding');
  archWall(k, 0, 'z', 0, 0, 9, 0, L1, [[0.9, 2.0, 0.2, 2.5, 'door'], [3, 6, 1.1, 2.6]], 'cladding');
  archWall(k, 0, 'z', 12, 0, 9, 0, L1 - 0.3, [[2, 7, 0.2, 2.6]], 'cladding');
  k.box(0, 'arch', 'metal', -1.4, 2.72, 0.55, -0.15, 2.82, 2.35);
  k.box(0, 'arch', 'stone', -0.6, 0, 0.75, -0.15, 0.2, 2.15);
  // Ground-floor interior: utility room, kitchen, dining, living, stair
  k.box(0, 'arch', 'interior', 3.14, G, 5.8, 3.26, 2.94, 8.85);
  k.box(0, 'arch', 'interior', 4.74, G, 5.8, 4.86, 2.94, 8.85);
  k.box(0, 'arch', 'interior', 3.2, G, 5.74, 3.9, 2.94, 5.86);
  k.box(0, 'arch', 'white', 7.5, G, 3, 10.5, 1.06, 4);
  k.box(0, 'arch', 'stone', 7.45, 1.06, 2.95, 10.55, 1.1, 4.05);
  for (const x of [8.1, 9.0, 9.9]) k.piece(0, 'arch', STOOL, x, G, 2.55);
  k.box(0, 'arch', 'white', 10.4, G, 8.25, 11.85, 1.06, 8.85);
  k.box(0, 'arch', 'stone', 10.4, 1.06, 8.22, 11.85, 1.1, 8.85);
  k.box(0, 'arch', 'white', 10.4, 1.7, 8.5, 11.85, 2.5, 8.85);
  k.box(0, 'arch', 'metal', 9.7, G, 8.2, 10.38, 2.3, 8.85);
  k.piece(0, 'arch', TABLE(2.0, 0.95), 8.6, G, 5.45, 0);
  for (const dx of [-0.65, 0, 0.65]) {
    k.piece(0, 'arch', CHAIR, 8.6 + dx, G, 4.75, 180);
    k.piece(0, 'arch', CHAIR, 8.6 + dx, G, 6.15, 0);
  }
  k.box(0, 'arch', 'fabric', 0.7, G, 1.9, 3.8, G + 0.015, 4.9);
  k.piece(0, 'arch', SOFA, 2.25, G, 4.1, 0);
  k.piece(0, 'arch', TABLE(1.2, 0.6, 'wood').map((p, i) => (i === 0 ? ['wood', -0.6, 0.38, -0.3, 0.6, 0.42, 0.3] : [p[0], p[1], 0, p[3], p[4], 0.38, p[6]])), 2.25, G, 2.8, 0);
  k.piece(0, 'arch', [['fabric', -0.4, 0.1, -0.4, 0.4, 0.45, 0.4], ['fabric', -0.4, 0.45, 0.25, 0.4, 0.85, 0.4]], 4.2, G, 2.6, 90);
  for (let i = 0; i < 16; i++) {
    const x = 5.2 + i * 0.27;
    const y = G + (i + 1) * 0.1875;
    k.box(0, 'arch', 'timber', x, y - 0.05, 7.6, x + 0.28, y, 8.6);
  }
  const stairAng = Math.atan2(3.0, 4.32);
  k.push(0, 'arch', 'glass', 'box', new THREE.Vector3(7.36, 2.15, 7.55), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), stairAng), new THREE.Vector3(5.26, 0.9, 0.02));
  k.pipe(0, 'arch', 'metal', [5.2, 1.15, 7.55], [9.52, 4.15, 7.55], 0.025);
  // Level 1: render box, soffit, green roof over the wing, bedrooms and bathroom
  archWall(k, 1, 'x', 0, 3 - T / 2, 16 + T / 2, L1, RF - L1, [[4, 15, 1.1, 2.7]], 'render');
  archWall(k, 1, 'x', 9, 3 - T / 2, 16 + T / 2, L1, RF - L1, [[5, 7, 1.1, 2.7], [10, 12, 1.1, 2.7]], 'render');
  archWall(k, 1, 'z', 3, 0, 9, L1, RF - L1, [], 'render');
  archWall(k, 1, 'z', 16, 0, 9, L1, RF - L1, [[1.5, 7.5, 0.2, 2.8]], 'render');
  k.box(1, 'arch', 'timber', 12.15, 2.86, -0.15, 16.15, 2.92, 9.15);
  k.box(1, 'arch', 'green', -0.15, L1, -0.15, 2.85, L1 + 0.16, 9.15);
  k.box(1, 'arch', 'metal', -0.2, L1, -0.2, 3.0, L1 + 0.25, -0.12);
  k.box(1, 'arch', 'metal', -0.2, L1, 9.12, 3.0, L1 + 0.25, 9.2);
  k.box(1, 'arch', 'metal', -0.2, L1, -0.2, -0.12, L1 + 0.25, 9.2);
  k.box(1, 'arch', 'interior', 7.94, L1, 0.3, 8.06, 6.1, 5.5);
  k.box(1, 'arch', 'interior', 11.94, L1, 0.3, 12.06, 6.1, 9);
  k.box(1, 'arch', 'interior', 9.94, L1, 5.5, 10.06, 6.1, 9);
  k.box(1, 'arch', 'interior', 3.2, L1, 5.44, 12, 6.1, 5.56);
  k.piece(1, 'arch', BED, 5.6, L1, 4.3, 180);
  k.piece(1, 'arch', BED, 10, L1, 4.3, 180);
  k.piece(1, 'arch', BED, 13.4, L1, 4.5, 270);
  k.piece(1, 'arch', TABLE(1.2, 0.6, 'white'), 4.3, L1, 0.7, 0);
  k.piece(1, 'arch', CHAIR, 4.3, L1, 1.25, 0);
  k.box(1, 'arch', 'wood', 12.1, L1, 7.6, 15.8, L1 + 2.3, 8.85);
  k.box(1, 'arch', 'fabric', 14.2, L1, 1.0, 15.6, L1 + 0.012, 8.0);
  // Roof
  k.box(2, 'arch', 'roof', 2.85, 6.36, -0.15, 16.15, 6.42, 9.15);
  k.box(2, 'arch', 'render', 2.85, RF, -0.15, 16.15, 6.8, 0.15);
  k.box(2, 'arch', 'render', 2.85, RF, 8.85, 16.15, 6.8, 9.15);
  k.box(2, 'arch', 'render', 2.85, RF, 0, 3.15, 6.8, 9);
  k.box(2, 'arch', 'render', 15.85, RF, 0, 16.15, 6.8, 9);
  for (const [x0, z0, x1, z1] of [[2.8, -0.2, 16.2, 0.2], [2.8, 8.8, 16.2, 9.2], [2.8, 0.2, 3.2, 8.8], [15.8, 0.2, 16.2, 8.8]]) k.box(2, 'arch', 'metal', x0, 6.8, z0, x1, 6.84, z1);
  // Rainwater: upper roof drains through scuppers to downpipes on supported corners, never off the cantilever.
  for (const [x, z, gx, gz] of [[3.1, -0.25, -0.25, -0.25], [3.1, 9.25, 3.1, 9.25]]) {
    k.box(2, 'arch', 'metal', x - 0.12, 6.45, z - 0.12, x + 0.12, 6.55, z + 0.12);
    k.pipe(1, 'arch', 'metal', [x, L1 + 0.16, z], [x, RF, z], 0.05);
    k.pipe(0, 'arch', 'metal', [gx, 0.1, gz], [gx, L1, gz], 0.05);
  }

  // ---- MEP ----
  k.box(0, 'site', 'paving', 0.1, 0, -1.7, 1.5, 0.1, -0.5);
  k.box(0, 'mep', 'equip', 0.2, 0.1, -1.6, 1.4, 1.1, -0.8);
  k.cyl(0, 'mep', 'dark', 0.8, 1.1, -1.2, 0.34, 0.04);
  k.cyl(0, 'mep', 'mech', 0.8, 1.14, -1.2, 0.08, 0.04);
  k.run(0, 'mep', 'mech', [[0.8, 0.8, -0.8], [0.8, 0.8, 0.25], [0.8, 2.6, 0.25], [0.8, 2.6, 7.4], [3.6, 2.6, 7.4], [3.6, 2.0, 7.4]], 0.04);
  k.box(0, 'mep', 'equip', 3.4, G, 7.6, 4.2, 2.0, 8.6);
  k.box(0, 'mep', 'equip', 3.4, 2.3, 6.1, 4.5, 2.7, 7.2);
  for (const x of [3.7, 4.2]) {
    k.duct(0, 'mep', 'mech', [[x, 2.5, 7.2], [x, 2.5, 9.0]], 0.18, 0.18);
    k.box(0, 'mep', 'metal', x - 0.15, 2.3, 9.0, x + 0.15, 2.7, 9.3);
  }
  k.duct(0, 'mep', 'mech', [[3.8, 2.75, 7.6], [3.8, 2.75, 6.4], [11, 2.75, 6.4]], 0.45, 0.26);
  k.duct(0, 'mep', 'mech', [[3.8, 2.75, 6.4], [1.5, 2.75, 6.4], [1.5, 2.75, 1.5]], 0.3, 0.2);
  for (const x of [6, 10.5]) k.duct(0, 'mep', 'mech', [[x, 2.75, 6.4], [x, 2.75, 1.5]], 0.25, 0.2);
  for (const x of [1.5, 6, 10.5]) {
    k.box(0, 'mep', 'mech', x - 0.25, 2.6, 1.25, x + 0.25, 2.64, 1.75);
    k.box(0, 'mep', 'metal', x - 0.2, 2.59, 1.3, x + 0.2, 2.6, 1.7);
  }
  for (let z = 1.2; z <= 6; z += 1.2) k.box(0, 'mep', 'metal', 5.95, 2.88, z - 0.01, 6.05, 2.94, z + 0.01);
  k.duct(0, 'mep', 'mech', [[3.8, 2.0, 8.1], [3.8, 2.94, 8.1]], 0.35, 0);
  k.cyl(0, 'mep', 'white', 4.4, G, 6.4, 0.28, 1.6);
  k.cyl(0, 'mep', 'plumb', 4.4, G + 1.6, 6.4, 0.12, 0.25);
  for (const dz of [0, 0.1]) k.run(0, 'mep', 'plumb', [[4.4, 1.8, 6.4 + dz], [4.4, 2.5, 6.4 + dz], [9 + dz, 2.5, 6.4 + dz], [9 + dz, 2.5, 3.5], [9 + dz, 1.1, 3.5]], 0.03);
  k.box(0, 'mep', 'metal', 8.7, 1.1, 3.25, 9.5, 1.11, 3.75);
  k.pipe(0, 'mep', 'metal', [9.4, 1.1, 3.85], [9.4, 1.45, 3.85], 0.02);
  k.pipe(0, 'mep', 'plumb', [4.6, 2.5, 6.4], [4.6, 2.94, 6.4], 0.035);
  k.pipe(0, 'mep', 'plumb', [11.75, G, 8.6], [11.75, 2.94, 8.6], 0.055);
  k.run(0, 'mep', 'plumb', [[9, 1.0, 3.4], [9, 0.28, 3.4], [11.75, 0.28, 3.4], [11.75, 0.28, 8.6]], 0.045);
  k.box(0, 'mep', 'elec', 0.15, 1.1, 2.4, 0.27, 1.9, 2.9);
  k.box(0, 'mep', 'elec', 3.27, 1.2, 6.2, 3.4, 1.8, 6.8);
  k.run(0, 'mep', 'elec', [[3.3, 2.94, 1.0], [3.3, 2.85, 1.0], [0.25, 2.85, 1.0], [0.25, 2.85, 2.6], [0.25, 1.9, 2.6]], 0.025);
  k.run(0, 'mep', 'elec', [[0.25, 2.85, 1.3], [11.6, 2.85, 1.3]], 0.02);
  k.run(0, 'mep', 'elec', [[9, 2.85, 1.3], [9, 2.85, 3.2]], 0.02);
  k.box(0, 'mep', 'elec', -0.32, 0.9, 0.35, -0.16, 1.5, 0.75);
  for (const x of [8.2, 9.0, 9.8]) {
    k.pipe(0, 'mep', 'dark', [x, 2.0, 3.5], [x, 2.94, 3.5], 0.006);
    k.cyl(0, 'mep', 'light', x, 1.82, 3.5, 0.14, 0.18);
  }
  for (const [x, z] of [[1.5, 1.5], [1.5, 3.5], [3.5, 1.5], [3.5, 3.5], [6, 1.5], [6, 4.2], [11, 1.5], [11, 5.5], [4, 7.2], [10.8, 7.6]]) k.cyl(0, 'mep', 'light', x, 2.9, z, 0.08, 0.03);
  k.duct(1, 'mep', 'mech', [[3.8, L1, 8.1], [3.8, 5.8, 8.1], [3.8, 5.8, 7.2], [15, 5.8, 7.2]], 0.4, 0.24);
  for (const x of [6, 10, 14]) {
    k.duct(1, 'mep', 'mech', [[x, 5.8, 7.2], [x, 5.8, 2]], 0.25, 0.2);
    k.box(1, 'mep', 'mech', x - 0.25, 5.66, 1.75, x + 0.25, 5.7, 2.25);
  }
  k.run(1, 'mep', 'plumb', [[4.6, L1, 6.4], [4.6, 5.6, 6.4], [10.5, 5.6, 6.4], [10.5, 5.6, 7.1], [10.5, 4.1, 7.1]], 0.03);
  k.run(1, 'mep', 'plumb', [[10.5, 5.6, 6.4], [11.2, 5.6, 6.4], [11.2, 5.2, 6.1]], 0.03);
  k.pipe(1, 'mep', 'plumb', [11.75, L1, 8.6], [11.75, 6.1, 8.6], 0.055);
  k.piece(1, 'mep', WC, 11.3, L1, 8.55, 0);
  k.box(1, 'mep', 'wood', 10.1, L1 + 0.45, 6.8, 10.6, L1 + 0.85, 8.1);
  k.box(1, 'mep', 'white', 10.12, L1 + 0.85, 7.0, 10.55, L1 + 0.95, 7.8);
  k.box(1, 'mep', 'white', 10.1, L1, 5.65, 11.85, L1 + 0.06, 6.55);
  k.box(1, 'mep', 'glass', 10.1, L1 + 0.06, 6.55, 11.85, L1 + 2.1, 6.57);
  k.pipe(1, 'mep', 'elec', [3.3, L1, 1.0], [3.3, 6.1, 1.0], 0.025);
  k.run(1, 'mep', 'elec', [[3.3, 5.95, 1.3], [15.5, 5.95, 1.3]], 0.02);
  for (const [x, z] of [[5.6, 2.7], [10, 2.7], [14, 2.5], [14, 6.5], [6.5, 7.2], [11, 7.6]]) k.cyl(1, 'mep', 'light', x, 6.08, z, 0.08, 0.03);
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 7; c++) {
      const x = 4.3 + c * 1.65;
      const z = 1.6 + r * 2.5;
      k.tilted(2, 'mep', 'pv', x, 6.75, z, 1.55, 0.04, 1.9, -0.17);
      k.box(2, 'mep', 'metal', x - 0.78, 6.42, z - 0.95, x + 0.78, 6.47, z - 0.9);
      k.box(2, 'mep', 'metal', x - 0.78, 6.42, z + 0.9, x + 0.78, 6.6, z + 0.95);
    }
  }
  k.run(2, 'mep', 'elec', [[4.2, 6.5, 1.0], [3.3, 6.5, 1.0], [3.3, 6.36, 1.0]], 0.025);
  k.pipe(2, 'mep', 'plumb', [11.75, 6.36, 8.6], [11.75, 7.2, 8.6], 0.055);

  return {
    kit: k,
    center: new THREE.Vector3(8, 3.2, 4.5),
    view: { dist: 36, theta: 2.35, phi: 0.42 },
    gap: 2.6,
    shadow: 24,
    labels: [
      { text: 'Steel cantilever beams', layer: 'struct', f: 1, pos: [15.8, 3.0, 1] },
      { text: 'Studs at 400 mm', layer: 'struct', f: 0, pos: [11.3, 1.6, 0] },
      { text: 'Air-source heat pump', layer: 'mep', f: 0, pos: [0.8, 1.3, -1.2] },
      { text: '8.4 kW solar array', layer: 'mep', f: 2, pos: [9.3, 7.1, 4] },
      { text: 'Triple-glazed view window', layer: 'arch', f: 1, pos: [16.2, 5.2, 4.5] },
      { text: 'Green roof', layer: 'arch', f: 1, pos: [1.4, 3.5, 4.5] },
    ],
  };
}

// ---------- Example 2: five-storey office, steel frame around a concrete core ----------
function buildOffice() {
  const k = new Kit();
  const W = 30;
  const D = 20;
  const N = 5;
  const lvl = (i) => i * 4 + 0.3;
  const xs = [0.5, 7.75, 15, 22.25, 29.5];
  const zs = [0.5, 6.83, 13.17, 19.5];
  const C = { x0: 11, x1: 19, z0: 7, z1: 13 };
  const inCoreX = (x) => x > C.x0 - 0.2 && x < C.x1 + 0.2;

  // ---- Site: plaza, street with markings, trees, street lights, service yard ----
  k.box(-1, 'site', 'plinth', -14, -0.8, -18, 44, -0.05, 34);
  k.box(-1, 'site', 'grass', -14, -0.05, -9, 44, 0, 34);
  k.box(-1, 'site', 'paving', -8, 0, -9, 40, 0.03, 23);
  k.box(-1, 'site', 'paving', -14, -0.05, -11, 44, 0.12, -9);
  k.box(-1, 'site', 'asphalt', -14, -0.05, -18, 44, 0.04, -11);
  for (let x = -12; x < 44; x += 6) k.box(-1, 'site', 'white', x, 0.04, -14.6, x + 3, 0.045, -14.4);
  for (const z of [-17.5, -11.6]) k.box(-1, 'site', 'white', -14, 0.04, z - 0.08, 44, 0.045, z + 0.08);
  for (let i = 0; i < 7; i++) k.box(-1, 'site', 'white', 12 + i * 0.9, 0.04, -17.4, 12.5 + i * 0.9, 0.046, -11.6);
  for (const x of [-10, 2, 14, 26, 38]) {
    k.cyl(-1, 'site', 'dark', x, 0.12, -10.2, 0.08, 7);
    k.box(-1, 'site', 'dark', x - 0.05, 6.95, -11.8, x + 0.05, 7.05, -10.2);
    k.box(-1, 'site', 'light', x - 0.25, 6.85, -12.3, x + 0.25, 6.95, -11.6);
  }
  car(k, -4, -16, 90);
  car(k, 24, -13, 270);
  [[-5, -7, false], [2, -7, false], [28, -7, false], [35, -7, false], [-6, 6, true], [-6, 15, true], [38, 20, false], [10, 27, true], [20, 27, false], [-9, 26, false]]
    .forEach(([x, z, c], i) => k.tree(x, z, (c ? 8 : 6) + (i % 3), c ? 1.7 : 2, c));
  for (const x of [5, 9, 21, 25]) {
    k.box(-1, 'site', 'wood', x - 1, 0.03, -5.2, x + 1, 0.45, -4.8);
    k.box(-1, 'site', 'metal', x - 1, 0.03, -5.25, x - 0.9, 0.42, -4.75);
    k.box(-1, 'site', 'metal', x + 0.9, 0.03, -5.25, x + 1, 0.42, -4.75);
  }
  for (let i = 0; i < 6; i++) k.pipe(-1, 'site', 'metal', [-3 + i * 0.6, 0.03, -2], [-3 + i * 0.6, 0.8, -2], 0.025);
  k.box(-1, 'site', 'concrete', 32, 0, 3.5, 37.5, 0.15, 12);
  k.box(-1, 'site', 'fence', 31.8, 0, 3.3, 37.7, 2.2, 3.4);
  k.box(-1, 'site', 'fence', 37.6, 0, 3.3, 37.7, 2.2, 12.2);
  k.box(-1, 'site', 'fence', 31.8, 0, 12.1, 37.7, 2.2, 12.2);

  for (let f = 0; f <= N; f++) {
    const y = lvl(f);
    // ---- Structure ----
    if (f === 0) {
      k.box(0, 'struct', 'concrete', -0.3, -0.05, -0.3, W + 0.3, 0.3, D + 0.3);
    } else {
      k.box(f, 'struct', 'concrete', -0.15, y - 0.3, -0.15, W + 0.15, y, D + 0.15);
      const bt = y - 0.3;
      for (const z of zs) wBeam(k, f, 'x', 0.3, W - 0.3, z, bt, 0.45, 0.2);
      for (const x of xs) {
        if (inCoreX(x)) {
          wBeam(k, f, 'z', 0.3, C.z0, x, bt, 0.45, 0.2);
          wBeam(k, f, 'z', C.z1, D - 0.3, x, bt, 0.45, 0.2);
        } else {
          wBeam(k, f, 'z', 0.3, D - 0.3, x, bt, 0.45, 0.2);
        }
      }
      for (let j = 0; j < xs.length - 1; j++) {
        for (const t of [1 / 3, 2 / 3]) {
          const x = lerp(xs[j], xs[j + 1], t);
          if (inCoreX(x)) {
            wBeam(k, f, 'z', 0.6, C.z0, x, bt, 0.36, 0.15);
            wBeam(k, f, 'z', C.z1, D - 0.6, x, bt, 0.36, 0.15);
          } else {
            wBeam(k, f, 'z', 0.6, D - 0.6, x, bt, 0.36, 0.15);
          }
        }
      }
    }
    if (f === N) {
      k.box(N, 'struct', 'concrete', C.x0, y, C.z0, C.x1, y + 3.2, C.z1);
      break;
    }
    const top = lvl(f + 1) - 0.75;
    for (const x of xs) {
      for (const z of zs) {
        if (x === 15 && z > 1 && z < 19) continue;
        wColumn(k, f, x, z, y, top);
        if (f === 0) k.box(0, 'struct', 'steel', x - 0.3, y, z - 0.3, x + 0.3, y + 0.03, z + 0.3);
      }
    }
    const yTop = lvl(f + 1) - 0.3;
    k.box(f, 'struct', 'concrete', C.x0, y, C.z0, 13.2, yTop, C.z0 + 0.3);
    k.box(f, 'struct', 'concrete', 14.4, y, C.z0, 15.6, yTop, C.z0 + 0.3);
    k.box(f, 'struct', 'concrete', 16.8, y, C.z0, C.x1, yTop, C.z0 + 0.3);
    for (const [a, b] of [[13.2, 14.4], [15.6, 16.8]]) k.box(f, 'struct', 'concrete', a, y + 2.4, C.z0, b, yTop, C.z0 + 0.3);
    k.box(f, 'struct', 'concrete', C.x0, y, C.z1 - 0.3, C.x1, yTop, C.z1);
    k.box(f, 'struct', 'concrete', C.x0, y, C.z0, C.x0 + 0.3, yTop, C.z1);
    k.box(f, 'struct', 'concrete', C.x1 - 0.3, y, C.z0, C.x1, yTop, C.z1);
    k.box(f, 'struct', 'concrete', 14.85, y, C.z0, 15.15, yTop, C.z1);

    // ---- Architecture: unitised curtain wall, core finishes, interiors ----
    const g0 = y;
    const g1 = lvl(f + 1) - 0.8;
    const s1 = lvl(f + 1);
    k.box(f, 'arch', 'glass', 0, g0, -0.26, W, g1, -0.22);
    k.box(f, 'arch', 'glass', 0, g0, D + 0.22, W, g1, D + 0.26);
    k.box(f, 'arch', 'glass', -0.26, g0, 0, -0.22, g1, D);
    k.box(f, 'arch', 'glass', W + 0.22, g0, 0, W + 0.26, g1, D);
    k.box(f, 'arch', 'spandrel', -0.3, g1, -0.3, W + 0.3, s1, -0.18);
    k.box(f, 'arch', 'spandrel', -0.3, g1, D + 0.18, W + 0.3, s1, D + 0.3);
    k.box(f, 'arch', 'spandrel', -0.3, g1, -0.18, -0.18, s1, D + 0.18);
    k.box(f, 'arch', 'spandrel', W + 0.18, g1, -0.18, W + 0.3, s1, D + 0.18);
    for (const yy of [g0 + 0.9, g1 - 0.05]) {
      k.box(f, 'arch', 'mullion', -0.4, yy, -0.4, W + 0.4, yy + 0.06, -0.2);
      k.box(f, 'arch', 'mullion', -0.4, yy, D + 0.2, W + 0.4, yy + 0.06, D + 0.4);
      k.box(f, 'arch', 'mullion', -0.4, yy, -0.2, -0.2, yy + 0.06, D + 0.2);
      k.box(f, 'arch', 'mullion', W + 0.2, yy, -0.2, W + 0.4, yy + 0.06, D + 0.2);
    }
    for (let x = 0; x <= W + 1e-6; x += 1.5) {
      k.box(f, 'arch', 'mullion', x - 0.04, g0, -0.48, x + 0.04, s1, -0.2);
      k.box(f, 'arch', 'mullion', x - 0.04, g0, D + 0.2, x + 0.04, s1, D + 0.48);
    }
    for (let z = 1.5; z < D - 1e-6; z += 1.5) {
      k.box(f, 'arch', 'mullion', -0.48, g0, z - 0.04, -0.2, s1, z + 0.04);
      k.box(f, 'arch', 'mullion', W + 0.2, g0, z - 0.04, W + 0.48, s1, z + 0.04);
    }
    for (const [a, b] of [[13.2, 14.4], [15.6, 16.8]]) k.box(f, 'arch', 'metal', a + 0.05, y, C.z0 - 0.04, b - 0.05, y + 2.35, C.z0);
    k.box(f, 'arch', 'stone', C.x0 - 0.02, y, C.z0 - 0.02, C.x1 + 0.02, y + 0.12, C.z1 + 0.02);
    if (f === 0) {
      k.box(0, 'arch', 'metal', 10.5, 3.6, -3.6, 19.5, 3.9, -0.3);
      for (const x of [11, 19]) k.pipe(0, 'arch', 'metal', [x, 0.3, -3.3], [x, 3.6, -3.3], 0.08);
      k.cyl(0, 'arch', 'glass', 15, y, -0.25, 1.2, 2.6);
      k.cyl(0, 'arch', 'metal', 15, y + 2.6, -0.25, 1.25, 0.15);
      k.box(0, 'arch', 'wood', 12, y, 3.6, 18, y + 1.1, 4.6);
      k.box(0, 'arch', 'stone', 11.9, y + 1.1, 3.55, 18.1, y + 1.15, 4.65);
      for (const x of [3, 27]) {
        k.box(0, 'arch', 'concrete', x - 1.2, y, 2, x + 1.2, y + 0.6, 3.2);
        k.ball(0, 'arch', 'leaf', x, y + 1.3, 2.6, 0.9, 0.8, 0.5);
      }
      for (const [x, z] of [[5, 15], [7.5, 15], [22.5, 15], [25, 15]]) k.piece(0, 'arch', SOFA, x, y, z, 180);
      k.piece(0, 'arch', TABLE(1.2, 0.6), 6.25, y, 12.4, 0);
    } else {
      for (let x = 2.8; x < 28; x += 2.4) {
        if (x > 22.4 && x < 27.8) continue;
        for (const [z, rot] of [[2.6, 0], [4.0, 180], [15.6, 0], [17.0, 180]]) {
          k.piece(f, 'arch', DESK, x, y, z, rot);
          k.piece(f, 'arch', TASK_CHAIR, x, y, z + (rot === 0 ? -0.65 : 0.65), rot === 0 ? 0 : 180);
        }
      }
      k.box(f, 'arch', 'glass', 22.8, y, 2, 22.84, top + 0.3, 6);
      k.box(f, 'arch', 'glass', 22.8, y, 6, 27.6, top + 0.3, 6.04);
      k.piece(f, 'arch', TABLE(3.0, 1.2, 'white'), 25.2, y, 4, 0);
      for (const dx of [-1, 0, 1]) {
        k.piece(f, 'arch', TASK_CHAIR, 25.2 + dx, y, 3.1, 0);
        k.piece(f, 'arch', TASK_CHAIR, 25.2 + dx, y, 4.9, 180);
      }
      for (const [x, z] of [[1.5, 9], [28.5, 11], [9.5, 9.5]]) {
        k.cyl(f, 'arch', 'dark', x, y, z, 0.25, 0.5);
        k.ball(f, 'arch', 'leaf', x, y + 1.0, z, 0.45, 0.6, 0.45);
      }
      k.box(f, 'arch', 'white', 19.4, y, 13.6, 22, y + 0.92, 14.2);
      k.box(f, 'arch', 'stone', 19.4, y + 0.92, 13.55, 22, y + 0.96, 14.25);
    }

    // ---- MEP: shafts beside the core, VAV loop, sprinklers, lighting, cable trays ----
    const yc = lvl(f + 1) - 1.05;
    const ys = lvl(f + 1) - 0.85;
    k.box(f, 'mep', 'mech', 19.2, y, 8, 20.4, lvl(f + 1), 9.4);
    k.box(f, 'mep', 'mech', 9.6, y, 10.6, 10.8, lvl(f + 1), 12);
    k.duct(f, 'mep', 'mech', [[8.5, yc, 4.5], [21.5, yc, 4.5], [21.5, yc, 15.5], [8.5, yc, 15.5], [8.5, yc, 4.5]], 0.7, 0.4);
    k.duct(f, 'mep', 'mech', [[20.4, yc, 8.7], [21.5, yc, 8.7]], 0.6, 0.4);
    k.duct(f, 'mep', 'mech', [[9.6, yc, 11.3], [8.5, yc, 11.3]], 0.6, 0.4);
    const diffuser = (x, z) => {
      k.box(f, 'mep', 'mech', x - 0.3, yc - 0.32, z - 0.3, x + 0.3, yc - 0.28, z + 0.3);
      k.box(f, 'mep', 'metal', x - 0.25, yc - 0.33, z - 0.25, x + 0.25, yc - 0.32, z + 0.25);
      k.pipe(f, 'mep', 'metal', [x, yc - 0.28, z], [x, yc - 0.1, z], 0.1);
    };
    for (const x of [9.5, 13, 17, 20.5]) {
      k.duct(f, 'mep', 'mech', [[x, yc, 4.5], [x, yc, 1.4]], 0.4, 0.3);
      k.duct(f, 'mep', 'mech', [[x, yc, 15.5], [x, yc, 18.6]], 0.4, 0.3);
      k.box(f, 'mep', 'equip', x - 0.35, yc - 0.25, 3.2, x + 0.35, yc + 0.25, 3.8);
      diffuser(x, 1.6);
      diffuser(x, 18.4);
    }
    for (const z of [4.5, 7, 13, 15.5]) {
      k.duct(f, 'mep', 'mech', [[8.5, yc, z], [1.4, yc, z]], 0.4, 0.3);
      k.duct(f, 'mep', 'mech', [[21.5, yc, z], [28.6, yc, z]], 0.4, 0.3);
      diffuser(1.6, z);
      diffuser(28.4, z);
    }
    for (const z of [3, 17]) {
      k.pipe(f, 'mep', 'fire', [1, ys, z], [29, ys, z], 0.07);
      for (let x = 2; x < 29; x += 3) k.pipe(f, 'mep', 'metal', [x, ys, z], [x, lvl(f + 1) - 0.3, z], 0.01);
    }
    for (let x = 1.5; x < 29; x += 3) {
      for (const [z0, z1] of [[1, 6], [14, 19]]) {
        k.pipe(f, 'mep', 'fire', [x, ys, z0], [x, ys, z1], 0.035);
        for (const z of [z0 + 1.2, z1 - 1.2]) k.pipe(f, 'mep', 'metal', [x, ys, z], [x, ys - 0.14, z], 0.022);
      }
    }
    k.pipe(f, 'mep', 'fire', [11.6, y, 7.6], [11.6, lvl(f + 1), 7.6], 0.1);
    k.run(f, 'mep', 'fire', [[11.6, ys, 7.6], [11.6, ys, 3]], 0.07);
    for (const x of [18.0, 18.4]) k.pipe(f, 'mep', 'plumb', [x, y, 12.4], [x, lvl(f + 1), 12.4], 0.07);
    k.run(f, 'mep', 'plumb', [[18.4, y + 0.4, 12.4], [18.4, y + 0.4, 14.2], [21.5, y + 0.4, 14.2], [21.5, y + 0.92, 13.9]], 0.05);
    k.box(f, 'mep', 'elec', 11.4, y, 12.15, 11.9, lvl(f + 1), 12.6);
    k.box(f, 'mep', 'elec', 12.0, y + 0.1, 12.3, 12.9, y + 2.0, 12.68);
    for (const z of [6, 14]) {
      k.box(f, 'mep', 'elec', 1, yc + 0.32, z - 0.2, 29, yc + 0.36, z + 0.2);
      k.box(f, 'mep', 'elec', 1, yc + 0.36, z - 0.2, 29, yc + 0.42, z - 0.185);
      k.box(f, 'mep', 'elec', 1, yc + 0.36, z + 0.185, 29, yc + 0.42, z + 0.2);
      k.box(f, 'mep', 'dark', 1, yc + 0.36, z - 0.12, 29, yc + 0.39, z + 0.1);
    }
    if (f > 0) {
      for (let x = 2.8; x < 28; x += 2.4) {
        for (const z of [3.3, 16.3]) {
          k.box(f, 'mep', 'metal', x - 0.65, top - 0.7, z - 0.1, x + 0.65, top - 0.64, z + 0.1);
          k.box(f, 'mep', 'light', x - 0.6, top - 0.71, z - 0.06, x + 0.6, top - 0.7, z + 0.06);
          k.pipe(f, 'mep', 'dark', [x, top - 0.64, z], [x, lvl(f + 1) - 0.3, z], 0.004);
        }
      }
    } else {
      for (let x = 3; x < 28; x += 3) for (const z of [2, 6, 14, 18]) k.cyl(0, 'mep', 'light', x, top - 0.02, z, 0.12, 0.03);
      k.box(0, 'mep', 'elec', 33, 0.15, 4, 37, 2.4, 6.6);
      k.box(0, 'mep', 'equip', 33.2, 0.6, 3.95, 36.8, 2.0, 4.0);
      k.box(0, 'mep', 'elec', 33, 0.15, 8.6, 35.2, 2.0, 11);
      for (let i = 0; i < 6; i++) k.box(0, 'mep', 'elec', 35.2, 0.3, 8.8 + i * 0.35, 35.45, 1.8, 8.9 + i * 0.35);
      k.run(0, 'mep', 'elec', [[33, 0.5, 9.8], [29.6, 0.5, 9.8], [29.6, 0.5, 12.4], [11.9, 0.5, 12.4]], 0.08);
    }
  }

  // ---- Roof ----
  const r = lvl(N);
  k.box(N, 'arch', 'roof', -0.15, r, -0.15, W + 0.15, r + 0.05, D + 0.15);
  k.box(N, 'arch', 'spandrel', -0.3, r, -0.3, W + 0.3, r + 1.1, -0.15);
  k.box(N, 'arch', 'spandrel', -0.3, r, D + 0.15, W + 0.3, r + 1.1, D + 0.3);
  k.box(N, 'arch', 'glass', -0.3, r, -0.15, -0.15, r + 1.1, D + 0.15);
  k.box(N, 'arch', 'spandrel', W + 0.15, r, -0.15, W + 0.3, r + 1.1, D + 0.15);
  for (const [x0, z0, x1, z1] of [[-0.35, -0.35, W + 0.35, -0.1], [-0.35, D + 0.1, W + 0.35, D + 0.35], [W + 0.1, -0.1, W + 0.35, D + 0.1]]) k.box(N, 'arch', 'metal', x0, r + 1.1, z0, x1, r + 1.16, z1);
  k.box(N, 'arch', 'metal', -0.35, r + 1.1, -0.1, -0.1, r + 1.16, D + 0.1);
  k.box(N, 'arch', 'timber', 0.6, r + 0.05, 0.6, 10, r + 0.18, D - 0.6);
  k.box(N, 'arch', 'concrete', 10.1, r + 0.05, 1, 10.9, r + 0.85, D - 1);
  k.box(N, 'arch', 'green', 10.15, r + 0.85, 1.05, 10.85, r + 0.95, D - 1.05);
  for (const z of [4, 10, 16]) k.ball(N, 'arch', 'leaf', 10.5, r + 1.6, z, 0.7, 0.9, 0.7);
  for (const [x, z] of [[3, 4], [3, 10], [3, 16], [7, 7], [7, 13]]) {
    k.piece(N, 'arch', TABLE(0.9, 0.9, 'white'), x, r + 0.18, z, 0);
    k.pipe(N, 'arch', 'metal', [x, r + 0.18, z], [x, r + 2.5, z], 0.03);
    k.push(N, 'arch', 'white', 'cone', new THREE.Vector3(x, r + 2.45, z), Q0, new THREE.Vector3(2.6, 0.5, 2.6));
    for (const dx of [-0.75, 0.75]) k.piece(N, 'arch', CHAIR, x + dx, r + 0.18, z, dx < 0 ? 90 : 270);
  }
  for (let x = 11.5; x < W; x += 1.5) k.pipe(N, 'arch', 'metal', [x, r + 0.05, D - 0.6], [x, r + 1.1, D - 0.6], 0.02);
  k.box(N, 'arch', 'metal', 11.4, r + 1.05, D - 0.64, W - 0.3, r + 1.1, D - 0.56);
  k.box(N, 'mep', 'equip', 20, r + 0.05, 1.5, 27, r + 2.6, 4.5);
  k.box(N, 'mep', 'equip', 20, r + 0.05, 15.5, 27, r + 2.6, 18.5);
  for (const z of [3, 17]) for (const x of [21.5, 23.5, 25.5]) {
    k.cyl(N, 'mep', 'dark', x, r + 2.6, z, 0.65, 0.05);
    k.cyl(N, 'mep', 'mech', x, r + 2.65, z, 0.12, 0.05);
  }
  k.duct(N, 'mep', 'mech', [[23.5, r + 1.2, 4.5], [23.5, r + 1.2, 8.7], [19.8, r + 1.2, 8.7], [19.8, r, 8.7]], 1.0, 0.8);
  k.duct(N, 'mep', 'mech', [[23.5, r + 1.2, 15.5], [23.5, r + 1.2, 14.2], [10.2, r + 1.2, 14.2], [10.2, r + 1.2, 11.3], [10.2, r, 11.3]], 1.0, 0.8);
  for (const x of [13, 16, 19, 22]) k.box(N, 'mep', 'metal', x - 0.6, r + 0.05, 14.15, x + 0.6, r + 0.75, 14.25);
  k.box(N, 'mep', 'equip', 13, r + 0.05, 14.8, 19, r + 2.2, 18.6);
  for (const x of [14.5, 17.5]) for (const z of [15.8, 17.6]) {
    k.cyl(N, 'mep', 'dark', x, r + 2.2, z, 0.72, 0.3);
    k.cyl(N, 'mep', 'mech', x, r + 2.5, z, 0.15, 0.05);
  }
  for (let c = 0; c < 4; c++) {
    for (let row = 0; row < 4; row++) {
      const x = 25 + c * 1.2;
      const z = 6.5 + row * 2.4;
      k.tilted(N, 'mep', 'pv', x, r + 0.45, z, 1.0, 0.04, 1.7, -0.17);
      k.box(N, 'mep', 'metal', x - 0.5, r + 0.05, z - 0.85, x + 0.5, r + 0.3, z - 0.8);
      k.box(N, 'mep', 'metal', x - 0.5, r + 0.05, z + 0.8, x + 0.5, r + 0.6, z + 0.85);
    }
  }
  k.cyl(N, 'mep', 'mech', 22, r, 11, 0.4, 0.6);
  k.cyl(N, 'mep', 'mech', 22, r, 12.5, 0.4, 0.6);
  k.box(N, 'arch', 'metal', 16, r + 3.2, 8, 18, r + 3.3, 10);

  return {
    kit: k,
    center: new THREE.Vector3(15, 10, 10),
    view: { dist: 76, theta: 2.4, phi: 0.36 },
    gap: 3.4,
    shadow: 46,
    labels: [
      { text: 'Concrete core', layer: 'struct', f: 3, pos: [15, lvl(3) + 2.4, 7] },
      { text: 'Composite steel frame', layer: 'struct', f: 1, pos: [0.5, lvl(1) + 2, 0.5] },
      { text: 'Unitised curtain wall', layer: 'arch', f: 2, pos: [W + 0.4, lvl(2) + 2, 4] },
      { text: 'Roof terrace', layer: 'arch', f: N, pos: [4, r + 2.6, 10] },
      { text: 'Rooftop air handlers', layer: 'mep', f: N, pos: [23.5, r + 2.8, 3] },
      { text: 'VAV supply loop', layer: 'mep', f: 2, pos: [21.5, lvl(3) - 1.05, 10] },
      { text: 'Sprinkler mains', layer: 'mep', f: 1, pos: [29, lvl(2) - 0.85, 3] },
    ],
  };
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

export function createBuildingViewer({ canvas, stage, labelsEl, dark = true, reducedMotion = false }) {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  } catch (err) {
    console.warn('WebGL is not available for the building viewer.', err);
    return null;
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(32, 1, 0.5, 600);
  const hemi = new THREE.HemisphereLight(0xffffff, 0x000000, 1);
  const sun = new THREE.DirectionalLight(0xffffff, 2);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.03;
  scene.add(hemi, sun, sun.target);
  const SUN_DIR = new THREE.Vector3(-0.55, 0.75, -0.38).normalize();

  const mats = createMaterials();
  const models = {};
  for (const [id, make] of [['home', buildHome], ['office', buildOffice]]) {
    const spec = make();
    const built = spec.kit.build(mats);
    built.root.position.copy(spec.center).multiplyScalar(-1).setY(0);
    built.root.visible = false;
    scene.add(built.root);
    models[id] = { ...spec, ...built, top: Math.max(...built.floors.keys()) };
  }

  // ---------- Callouts ----------
  let labelEls = [];
  function makeLabels(model) {
    labelsEl.textContent = '';
    labelEls = model.labels.map((l) => {
      const el = document.createElement('span');
      el.className = `callout callout--${l.layer}`;
      el.textContent = l.text;
      labelsEl.appendChild(el);
      return el;
    });
  }

  // ---------- State ----------
  const state = { building: 'home', layers: { arch: true, struct: true, mep: true }, explode: 0, explodeTarget: 0 };
  const cam = { target: new THREE.Vector3(0, 3, 0), dist: 36, theta: 2.35, phi: 0.42 };
  let flight = null;
  let elapsed = 0;
  let lastInteract = -10;
  const size = { w: 1, h: 1 };

  function applyLayers() {
    const m = models[state.building];
    for (const { layers } of m.floors.values()) {
      for (const l of LAYERS) layers[l].visible = state.layers[l];
    }
  }
  function applyExplode() {
    const m = models[state.building];
    const t = easeInOutCubic(state.explode);
    for (const [f, { group }] of m.floors) group.position.y = f > 0 ? f * m.gap * t : 0;
  }
  function frameView(m) {
    const a = camera.aspect;
    const extra = a < 1 ? 1.5 : a < 1.3 ? 1.2 : 1;
    const e = state.explodeTarget;
    return {
      target: new THREE.Vector3(0, m.center.y * 0.9 + e * m.gap * m.top * 0.5, 0),
      dist: m.view.dist * extra * (1 + e * (0.15 + m.top * 0.06)),
      theta: m.view.theta,
      phi: m.view.phi,
    };
  }
  function flyTo(view) {
    flight = { from: { target: cam.target.clone(), dist: cam.dist, theta: cam.theta, phi: cam.phi }, to: view, t: 0, d: reducedMotion ? 0.001 : 1.2 };
  }
  function setBuilding(id, animate = true) {
    if (!models[id]) return;
    for (const [k, m] of Object.entries(models)) m.root.visible = k === id;
    state.building = id;
    const m = models[id];
    sun.shadow.camera.left = -m.shadow;
    sun.shadow.camera.right = m.shadow;
    sun.shadow.camera.top = m.shadow;
    sun.shadow.camera.bottom = -m.shadow;
    sun.shadow.camera.near = 1;
    sun.shadow.camera.far = m.shadow * 5;
    sun.shadow.camera.updateProjectionMatrix();
    sun.position.copy(SUN_DIR).multiplyScalar(m.shadow * 2.4);
    sun.target.position.set(0, 0, 0);
    makeLabels(m);
    applyLayers();
    applyExplode();
    const view = frameView(m);
    if (animate) flyTo(view);
    else Object.assign(cam, view, { target: view.target.clone() });
  }

  const envs = {};
  function setTheme(isDark) {
    const key = isDark ? 'dark' : 'light';
    const c = COLORS[key];
    renderer.setClearColor(c.bg);
    paintMaterials(mats, key);
    hemi.color.set(c.hemiSky);
    hemi.groundColor.set(c.hemiGround);
    hemi.intensity = c.hemiI;
    sun.intensity = c.sunI;
    if (!envs[key]) envs[key] = makeEnvironment(renderer, { ...c.env, sunDir: SUN_DIR, sun: isDark ? 0 : 6 });
    scene.environment = envs[key];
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
    cam.theta -= (e.clientX - drag.x) * 0.006;
    cam.phi = clamp(cam.phi + (e.clientY - drag.y) * 0.005, 0.05, 1.45);
    drag.x = e.clientX;
    drag.y = e.clientY;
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
    const base = models[state.building].view.dist;
    cam.dist = clamp(cam.dist * f, base * 0.25, base * 2.2);
    lastInteract = elapsed;
  }

  // ---------- Loop ----------
  function resize() {
    size.w = Math.max(stage.clientWidth, 1);
    size.h = Math.max(stage.clientHeight, 1);
    renderer.setSize(size.w, size.h, false);
    camera.aspect = size.w / size.h;
    camera.updateProjectionMatrix();
  }
  new ResizeObserver(resize).observe(stage);
  resize();

  const v = new THREE.Vector3();
  function updateLabels() {
    const m = models[state.building];
    const t = easeInOutCubic(state.explode);
    m.labels.forEach((l, i) => {
      const el = labelEls[i];
      if (!el) return;
      v.set(l.pos[0], l.pos[1] + (l.f > 0 ? l.f * m.gap * t : 0), l.pos[2]).add(m.root.position).project(camera);
      const off = !state.layers[l.layer] || v.z > 1 || Math.abs(v.x) > 1.05 || Math.abs(v.y) > 1.05;
      el.classList.toggle('is-off', off);
      if (off) return;
      el.style.transform = `translate(${((v.x * 0.5 + 0.5) * size.w).toFixed(1)}px, ${((-v.y * 0.5 + 0.5) * size.h - 12).toFixed(1)}px) translate(-50%, -100%)`;
    });
  }

  const clock = new THREE.Clock();
  let raf = 0;
  function frame() {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(clock.getDelta(), 0.05);
    elapsed += dt;
    if (state.explode !== state.explodeTarget) {
      const step = reducedMotion ? 1 : dt / 0.9;
      state.explode = state.explode < state.explodeTarget ? Math.min(state.explodeTarget, state.explode + step) : Math.max(state.explodeTarget, state.explode - step);
      applyExplode();
    }
    if (flight) {
      flight.t += dt;
      const k = easeInOutCubic(clamp(flight.t / flight.d, 0, 1));
      cam.target.lerpVectors(flight.from.target, flight.to.target, k);
      cam.dist = lerp(flight.from.dist, flight.to.dist, k);
      cam.theta = flight.from.theta + (((flight.to.theta - flight.from.theta + Math.PI * 3) % (Math.PI * 2)) - Math.PI) * k;
      cam.phi = lerp(flight.from.phi, flight.to.phi, k);
      if (k >= 1) flight = null;
    } else if (!reducedMotion && !drag && elapsed - lastInteract > 5) {
      cam.theta += dt * 0.05;
    }
    const cp = Math.cos(cam.phi);
    camera.position.set(cam.target.x + cam.dist * Math.sin(cam.theta) * cp, cam.target.y + cam.dist * Math.sin(cam.phi), cam.target.z + cam.dist * Math.cos(cam.theta) * cp);
    camera.lookAt(cam.target);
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
  new IntersectionObserver((entries) => {
    onScreen = entries[0].isIntersecting;
    if (onScreen && !document.hidden) start();
    else stop();
  }, { rootMargin: '100px' }).observe(stage);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stop();
    else if (onScreen) start();
  });

  setTheme(dark);
  setBuilding('home', false);
  frame();
  stop();

  return {
    setBuilding,
    setLayer(layer, on) {
      state.layers[layer] = on;
      applyLayers();
    },
    setExplode(on) {
      state.explodeTarget = on ? 1 : 0;
      flyTo(frameView(models[state.building]));
    },
    zoom,
    setTheme,
  };
}
