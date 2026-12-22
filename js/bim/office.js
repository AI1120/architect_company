// Example 2 for the Building design viewer: a five-story waterfront office. Composite steel floors on a
// 24 x 21 ft column grid around a reinforced concrete core, on auger-cast piles; a unitised curtain wall with
// fritted spandrels; a glazed lobby raised above the flood elevation; a staff roof terrace beside screened plant.
// Units are metres. The building stands on x 0..30, z 0..20, with the street and main entrance to the east (+x),
// parking to the south, the service yard to the west and the bay to the north (+z).
// k is the coordinated-model kit (floor and discipline per element); site is the landscape kit shared with the
// Project types viewer. Every storey's ceiling plenum is banded by height (steel, sprinklers, cable trays, ducts,
// ceiling), so ducts, pipes and trays never pass through the steel and only vertical drops cross the bands.
import { plant, planter } from '../studio-detail.js';
import * as THREE from '../lib/three.js';
import { mulberry32 } from '../noise.js';
import { wBeam, wColumn, SOFA, TABLE, CHAIR, DESK, TASK_CHAIR, WC } from '../bim.js';

const W = 30;
const D = 20;
const N = 5; // occupied floors 0..4; f = 5 is the roof
const G0 = 0.75; // lobby floor, 0.7 m above the plaza: above the design flood elevation
const lvl = (i) => (i <= 0 ? G0 : G0 + 4.75 + (i - 1) * 4); // 15 ft 7 in. lobby, then 13 ft floor to floor
const RF = lvl(N);
const XS = [0.5, 7.75, 15, 22.25, 29.5]; // 24 ft bays
const ZS = [0.5, 6.83, 13.17, 19.5]; // 21 ft bays
const CORE = { x0: 11, x1: 19, z0: 7, z1: 13 };
const SH = { x0: 9.6, x1: 10.95 }; // HVAC shafts against the west face of the core
const RISERS = [[7.15, 8.85], [9.15, 10.85], [11.15, 12.85]]; // supply 1, return, supply 2
// Plenum bands, measured down from the top of the slab above (T).
const SLAB = 0.14; // 5½ in. slab
const TOS = SLAB + 0.02; // top of steel, under the 2 in. deck
const SPR = 0.69; // sprinkler mains and branch lines, just under the steel
const TRAY = 0.82; // cable tray bottom
const DUCT = 0.96; // duct centre line
const DH = 0.24; // duct depth
const CEIL = 1.2; // top of the ceiling: 2.78 m (9 ft 1 in.) clear in the offices
const SPAN = 1.15; // spandrel height: ceiling plenum and slab edge
const SPM = 'spandrel'; // spandrel glass
const qy = (a) => new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), a);
const V = (x, y, z) => new THREE.Vector3(x, y, z);

// Parts of [a, b] not covered by any of the cuts [c0, c1, ...].
function subtract(a, b, cuts) {
  const out = [];
  let s = a;
  for (const [c0, c1] of [...cuts].sort((p, q) => p[0] - q[0])) {
    if (c1 <= s || c0 >= b) continue;
    if (c0 > s) out.push([s, c0]);
    s = Math.max(s, c1);
  }
  if (s < b - 1e-6) out.push([s, b]);
  return out;
}

export default function buildOffice({ k, site, M }) {
  const rnd = mulberry32(2207);

  // ---------- Helpers ----------
  // Boxes covering [x0, x1] x [z0, z1] from y0 to y1, less rectangular holes [hx0, hx1, hz0, hz1].
  const rect = (f, layer, mat, x0, x1, z0, z1, y0, y1, holes = []) => {
    const cx = [x0, x1];
    for (const h of holes) for (const v of [h[0], h[1]]) if (v > x0 && v < x1) cx.push(v);
    cx.sort((p, q) => p - q);
    for (let i = 0; i < cx.length - 1; i++) {
      const a = cx[i];
      const b = cx[i + 1];
      if (b - a < 1e-4) continue;
      const m = (a + b) / 2;
      const cuts = holes.filter((h) => h[0] < m && h[1] > m).map((h) => [h[2], h[3]]);
      for (const [c0, c1] of subtract(z0, z1, cuts)) k.box(f, layer, mat, a, y0, c0, b, y1, c1);
    }
  };
  // Wall along x or z from a0 to a1, thickness c0..c1, height y0..y1, with openings [o0, o1, head above y0].
  const wall = (f, layer, mat, axis, a0, a1, c0, c1, y0, y1, ops = []) => {
    const put = (s0, s1, b0, b1) => (axis === 'x' ? k.box(f, layer, mat, s0, b0, c0, s1, b1, c1) : k.box(f, layer, mat, c0, b0, s0, c1, b1, s1));
    for (const [s0, s1] of subtract(a0, a1, ops)) put(s0, s1, y0, y1);
    for (const [o0, o1, hd] of ops) if (y0 + hd < y1) put(o0, o1, y0 + hd, y1);
  };
  // Facade coordinates: s runs along a face, o is the distance outside the slab edge.
  const FACES = {
    S: { L: W, n: 20, at: (s, o) => [s, -o] },
    N: { L: W, n: 20, at: (s, o) => [s, D + o] },
    W: { L: D, n: 13, at: (s, o) => [-o, s] },
    E: { L: D, n: 13, at: (s, o) => [W + o, s] },
  };
  const fb = (f, layer, mat, side, s0, s1, y0, y1, o0, o1) => {
    const [ax, az] = FACES[side].at(s0, o0);
    const [bx, bz] = FACES[side].at(s1, o1);
    k.box(f, layer, mat, Math.min(ax, bx), y0, Math.min(az, bz), Math.max(ax, bx), y1, Math.max(az, bz));
  };
  const pot = (f, x, y, z, s = 1) => {
    k.cyl(f, 'arch', 'dark', x, y, z, 0.24 * s, 0.5 * s);
    k.ball(f, 'arch', 'leaf', x, y + 1.0 * s, z, 0.42 * s, 0.6 * s, 0.42 * s);
  };
  const columns = [];
  for (const x of XS) for (const z of ZS) if (!(x === 15 && z > 1 && z < 19)) columns.push([x, z]);

  // =====================================================================================================
  // SITE: street and drop-off to the east, plaza and café terrace on the bay, parking south, service yard west
  // =====================================================================================================
  site.site({ shore: 36, far: 300 });
  const P = 0.08; // plaza paving top
  // Street running north to the waterfront, with a drop-off lay-by in front of the entrance.
  site.ext(M.asphalt, 42.8, 50.8, 0, 0.03, -420, 26);
  site.ext(M.asphalt, 40.2, 42.8, 0, 0.03, 1, 19);
  for (const [z0, z1] of subtract(-420, 26, [[1, 19], [-17, -11]])) site.ext(M.curb, 42.6, 42.8, 0, 0.15, z0, z1);
  site.ext(M.curb, 40.0, 40.2, 0, 0.15, 1, 19);
  for (const z of [1, 19]) site.ext(M.curb, 40.0, 42.8, 0, 0.15, z - 0.1, z + 0.1);
  site.ext(M.curb, 50.8, 51.0, 0, 0.15, -420, 26);
  site.ext(M.curb, 42.6, 51.0, 0, 0.15, 25.8, 26);
  site.ext(M.sidewalk, 51.0, 53.8, 0, 0.14, -420, 28);
  for (const [z0, z1] of subtract(-420, -3, [[-17, -11]])) site.ext(M.sidewalk, 38, 42.6, 0, 0.14, z0, z1);
  site.ext(M.asphalt, 38, 42.8, 0, 0.03, -17, -11);
  site.ext(M.yellow, 46.6, 46.72, 0.03, 0.036, -420, 25.5);
  site.ext(M.yellow, 46.88, 47.0, 0.03, 0.036, -420, 25.5);
  for (let i = 0; i < 8; i++) site.ext(M.paint, 43.3 + i * 0.95, 43.8 + i * 0.95, 0.03, 0.036, -3.2, -0.4);
  for (let x = 43.6; x < 50.5; x += 1.4) site.bollard(x, 26.6);
  // Plaza, walks, café plaza and the waterfront promenade.
  site.ext(M.slab, -2.5, 40.0, 0, P, -3.2, 28);
  for (const [z0, z1] of [[-3.2, 1], [19, 28]]) site.ext(M.slab, 40.0, 42.6, 0, P, z0, z1);
  site.ext(M.slab, -60, 70, 0, 0.1, 28, 30);
  site.ext(M.deck, -60, 70, 0, 0.16, 30, 35.4);
  site.postRail(-60, 70, 35.25, 0.16);
  site.dock(19.8, 22.2, 35.4, 54);
  site.boat(17.3, 45, -Math.PI / 2);
  site.boat(24.7, 49, -Math.PI / 2 + 0.03);
  // Lawn and palms between the café terrace and the promenade, a reflecting pool at the north-west corner.
  site.ext(M.grass, -2.5, 15.5, P, P + 0.02, 22.6, 27.0);
  site.slabHole(M.precast, 0.5, 13, 23.4, 26.2, P, 0.46, 0.9, 12.6, 23.8, 25.8);
  site.ext(M.reflect, 0.9, 12.6, P, 0.36, 23.8, 25.8);
  // Foundation planting against the plinth and a hedge along the parking edge.
  site.ext(M.hedge, -2.2, 30.3, P, P + 0.03, -2.4, -0.35);
  site.shrubRow(0.6, -1.4, 29.4, -1.4, 1.2, 0.85, P);
  site.shrubRow(-1.6, 0.8, -1.6, 2.6, 1.0, 0.8, P);
  site.shrubRow(-1.6, 17.4, -1.6, 19.4, 1.0, 0.8, P);
  site.shrubRow(-1.6, 21.2, 16.0, 21.2, 1.1, 0.85, P);
  site.ext(M.hedge, 30.35, 33.2, P, P + 0.03, -2.6, 4.6);
  site.shrubRow(31.0, -2.0, 31.0, 4.2, 1.1, 0.9, P);
  site.ext(M.hedge, 34.8, 39.6, P, P + 0.03, 15.4, 19.4);
  site.shrubRow(35.4, 16.0, 39.0, 16.0, 1.0, 0.8, P);
  site.shrubRow(-12, -4.8, 37.8, -4.8, 1.3, 0.95);
  // Royal palms on the street front and flanking the canopy; coconut palms along the water.
  for (const [x, z, s] of [[39.1, 2.6, 1.0], [39.1, 17.4, 1.05], [41.4, -6.5, 0.95], [41.4, -24, 1.0], [41.4, 23.6, 0.92], [36.8, -2.0, 0.9]]) site.palm(x, z, s, rnd() < 0.5 ? 0 : 1);
  for (const [x, z, s, v] of [[-1.0, 26.8, 1.0, 2], [3.6, 27.2, 0.85, 3], [9.4, 27.3, 0.95, 2], [33.6, 26.6, 1.05, 2], [36.4, 27.3, 0.82, 3], [-14, 26.6, 0.95, 2], [-24, 27.0, 1.0, 3], [55, 27.0, 0.9, 2], [62, 26.6, 1.0, 3]]) site.palm(x, z, s, v);
  for (const [x, z] of [[52.4, -14], [52.4, -2], [52.4, 10], [52.4, 22]]) site.tree(x, z, 0.85);
  // Street lights on both sidewalks and lower lamps along the promenade.
  for (const z of [-30, -6, 22]) site.lamp(42.2, z, 0);
  for (const z of [-18, 6]) site.lamp(51.4, z, Math.PI);
  for (let x = -54; x <= 66; x += 15) site.lamp(x, 28.6, -Math.PI / 2, 4.6);
  for (let x = -50; x <= 62; x += 15) {
    if (Math.abs(x - 21) < 4) continue;
    site.ext(M.deck, x - 1.1, x + 1.1, 0.42, 0.5, 29.2, 29.7);
    for (const d of [-0.85, 0.85]) site.ext(M.frame, x + d - 0.05, x + d + 0.05, 0.1, 0.42, 29.25, 29.65);
  }
  // Traffic: a car at the drop-off, one passing each way.
  site.car(41.5, 8.6, -Math.PI / 2);
  site.car(44.8, -16, -Math.PI / 2);
  site.car(48.8, 12, Math.PI / 2);
  // Surface parking south of the building, entered from the street.
  site.ext(M.asphalt, -12, 38, 0, 0.03, -36, -6);
  site.stalls(-10, 34, -11.4, -6.2, 0.75);
  site.stalls(-10, 34, -23.4, -18.2, 0.6);
  site.stalls(-10, 34, -28.6, -23.4, 0.55);
  for (const [z0, z1] of [[-11.4, -6.2], [-28.6, -18.2]]) {
    for (const x0 of [-12, 34.2]) {
      site.ext(M.curb, x0, x0 + 3.6, 0, 0.15, z0, z1);
      site.ext(M.grass, x0 + 0.15, x0 + 3.45, 0, 0.17, z0 + 0.15, z1 - 0.15);
      site.tree(x0 + 1.8, (z0 + z1) / 2, rnd() * 0.2 + 0.85, 0.17);
    }
  }
  site.ext(M.curb, -12, 38, 0, 0.15, -6.2, -6.0);
  site.lamp(-1, -23.4, 0, 8, 0.03);
  site.lamp(23, -23.4, Math.PI, 8, 0.03);
  // Service yard against the west wall: screen wall, rolling gate, drive from the parking lot.
  site.ext(M.asphalt, -9.6, -3.2, 0, 0.03, -6, 3);
  site.ext(M.concrete, -9.6, -2.5, 0, 0.12, 3, 17);
  site.ext(M.stuccoGrey, -9.8, -9.6, 0, 2.6, 2.8, 17.2);
  site.ext(M.stuccoGrey, -9.8, -2.5, 0, 2.6, 17.0, 17.2);
  site.ext(M.stuccoGrey, -9.8, -8.8, 0, 2.6, 2.8, 3.0);
  site.ext(M.stuccoGrey, -3.4, -2.5, 0, 2.6, 2.8, 3.0);
  site.ext(M.louvre, -8.8, -3.4, 0.05, 2.4, 2.86, 2.94);
  for (const [x0, x1, z0, z1] of [[-9.9, -2.4, 2.7, 3.1], [-9.9, -9.5, 2.7, 17.3], [-9.9, -2.4, 16.9, 17.3]]) site.ext(M.trim, x0, x1, 2.6, 2.68, z0, z1);
  site.ext(M.concrete, -2.5, -0.3, 0, G0 - 0.02, 7.4, 11.2); // loading platform at the overhead door
  site.ext(M.stuccoDark, -5.6, -3.6, 0.12, 1.5, 4.0, 5.8); // dumpster
  site.ext(M.awning, -5.65, -3.55, 1.5, 1.6, 3.95, 5.85);
  site.ext(M.concrete, -9.0, -6.4, 0.12, 0.25, 3.8, 6.6); // transformer and generator pads
  site.ext(M.concrete, -9.0, -6.0, 0.12, 0.25, 9.4, 15.6);
  site.shrubRow(-10.6, 3.5, -10.6, 16.4, 1.1, 1.0);
  // People for scale.
  const tops = [M.white, M.awning, M.carTail, M.yellow, M.stuccoGrey, M.dark, M.paint, M.white];
  const legsM = [M.dark, M.frame, M.awning, M.stuccoCream, M.dark];
  const skins = [M.doorWood, M.stuccoCream, M.deck];
  const person = (x, z, ry, y = P) => {
    site.person(x, z, ry, y, tops[Math.floor(rnd() * tops.length)], legsM[Math.floor(rnd() * legsM.length)], skins[Math.floor(rnd() * skins.length)]);
  };
  for (const [x, z, ry, y] of [
    [36.6, 9.2, 0.2], [36.9, 9.8, 3.1], [37.9, 4.4, 1.6], [33.0, 11.6, -1.5, G0], [39.2, 12.6, 1.4, 0.14], [52.4, -4, 1.6, 0.14],
    [8, 29.0, 0.1, 0.1], [8.7, 29.2, 3.0, 0.1], [-12, 32.4, 1.5, 0.16], [29, 33.6, -1.6, 0.16], [44, 31.8, 1.7, 0.16],
    [23.0, 22.4, 2.6, G0], [27.4, 23.0, 0.4, G0], [5, 22.0, 1.4], [-6.2, -8.6, 0], [17.5, -14.6, 3.1],
  ]) person(x, z, ry, y ?? P);
  site.spill(35, G0 + .02, 10, 10, 7);
  // Neighbours: low buildings well inside the camera's orbit (r < 59 m from the building's centre) and
  // mid-rise blocks beyond it (r > 88 m), so the orbiting camera never passes through or just over a roof.
  site.ctxBlock(56, 70, 4, 22, 2, 3.6, M.stuccoGrey);
  site.ctxBlock(56, 66, -18, -6, 2, 3.7, M.precast);
  site.ctxBlock(104, 132, -44, -10, 4, 3.7, M.precast);
  site.ctxBlock(-18, 20, -116, -92, 5, 3.6, M.stucco);
  site.ctxBlock(30, 58, -112, -88, 4, 3.6, M.stuccoGrey);
  site.ctxBlock(-100, -76, -26, 6, 3, 3.6, M.stuccoCream);
  site.ctxHouse(-21, -21, 0, 14, 11);
  site.ctxHouse(76, -64, Math.PI / 2, 13, 10);
  site.ctxHouse(-46, -68, 0.1, 12, 10);
  for (const [x, z] of [[-24, -9], [-26, 2], [-21, 14], [-30, 20], [-33, -22], [60, -1], [70, 28.5]]) site.tree(x, z, 1.1 + rnd() * 0.3);
  site.context({
    n: 70, rMin: 70, rMax: 260, palms: 0.4,
    avoid: (x, z) => z > 24 || (x > 36 && x < 56) || (x > -14 && x < 40 && z > -40 && z < 24) || (x > 54 && x < 74 && z > -22 && z < 26) ||
      (x > 100 && x < 136 && z > -48 && z < -6) || (z < -84 && z > -120 && x > -22 && x < 62) || (x > -104 && x < -72 && z > -30 && z < 10) ||
      (x > -32 && x < -10 && z > -30 && z < -12) || (x > 66 && x < 86 && z > -74 && z < -54) || (x > -56 && x < -36 && z > -78 && z < -58),
  });

  // =====================================================================================================
  // STRUCTURE
  // =====================================================================================================
  // ---- Foundations: pile caps on 18 in. auger-cast piles, grade beams between caps, a mat under the core ----
  const mat = { x0: 10.4, x1: 19.6, z0: 6.4, z1: 13.6 };
  for (const [x, z] of columns) {
    k.box(0, 'struct', 'concrete', x - 0.8, -0.5, z - 0.8, x + 0.8, 0.6, z + 0.8);
    for (const dx of [-0.42, 0.42]) k.cyl(0, 'struct', 'concrete', x + dx, -9, z, 0.23, 8.5);
  }
  k.box(0, 'struct', 'concrete', mat.x0, -0.9, mat.z0, mat.x1, 0.6, mat.z1);
  for (const x of [11.4, 15, 18.6]) for (const z of [7.4, 12.6]) k.cyl(0, 'struct', 'concrete', x, -9.4, z, 0.23, 8.5);
  const gradeLine = (dir, c, along) => {
    const blocks = along.filter((p) => columns.some(([x, z]) => (dir === 'x' ? x === p && z === c : x === c && z === p))).map((p) => [p - 0.8, p + 0.8]);
    if (dir === 'x' ? c > mat.z0 && c < mat.z1 : c > mat.x0 && c < mat.x1) blocks.push(dir === 'x' ? [mat.x0, mat.x1] : [mat.z0, mat.z1]);
    blocks.sort((p, q) => p[0] - q[0]);
    for (let i = 0; i < blocks.length - 1; i++) {
      const a = blocks[i][1];
      const b = blocks[i + 1][0];
      if (b - a < 0.2) continue;
      if (dir === 'x') k.box(0, 'struct', 'concrete', a, -0.3, c - 0.23, b, 0.6, c + 0.23);
      else k.box(0, 'struct', 'concrete', c - 0.23, -0.3, a, c + 0.23, 0.6, b);
    }
  };
  for (const z of ZS) gradeLine('x', z, XS);
  for (const x of XS) gradeLine('z', x, ZS);
  k.box(0, 'struct', 'concrete', 0, G0 - 0.15, 0, W, G0, D); // slab on grade
  for (const [x, z] of columns) k.box(0, 'struct', 'steel', x - 0.3, G0, z - 0.3, x + 0.3, G0 + 0.04, z + 0.3);

  // ---- Floors: slab on deck, W18 girders on the grid lines, W16 beams at third points ----
  const stairStart = (f) => (f === 0 ? 8.0 : 8.5); // first riser of the stair on floor f
  const holes = (f) => [
    [SH.x0, SH.x1, 7.05, 12.95],
    [11.3, 14.9, 7.3, 9.6],
    [16.4, 18.7, stairStart(f - 1), 12.7],
    [13.35, 13.85, 9.85, 12.65],
  ];
  const BX = [];
  for (let i = 0; i < XS.length; i++) {
    BX.push(XS[i]);
    if (i < XS.length - 1) BX.push(XS[i] + (XS[i + 1] - XS[i]) / 3, XS[i] + (2 * (XS[i + 1] - XS[i])) / 3);
  }
  for (let f = 1; f <= N; f++) {
    const y = lvl(f);
    const top = y - TOS;
    rect(f, 'struct', 'concrete', 0, W, 0, D, y - SLAB, y, holes(f));
    rect(f, 'struct', 'louvre', 0.03, W - 0.03, 0.03, D - 0.03, top, y - SLAB, holes(f));
    for (const z of ZS) {
      if (z > 1 && z < 19) {
        wBeam(k, f, 'x', 0.7, 7.55, z, top, 0.46, 0.19);
        wBeam(k, f, 'x', 7.95, 22.05, z, top, 0.46, 0.19); // runs past the core wall, which stands in for the column at x 15
        wBeam(k, f, 'x', 22.45, 29.3, z, top, 0.46, 0.19);
      } else {
        for (let i = 0; i < XS.length - 1; i++) wBeam(k, f, 'x', XS[i] + 0.2, XS[i + 1] - 0.2, z, top, 0.46, 0.19);
      }
    }
    for (const x of BX) {
      const onGrid = XS.includes(x);
      for (let j = 0; j < ZS.length - 1; j++) {
        if (j === 1 && x > 9.4 && x < 19.2) continue; // shafts and core
        wBeam(k, f, 'z', ZS[j] + (onGrid ? 0.2 : 0.1), ZS[j + 1] - (onGrid ? 0.2 : 0.1), x, top, 0.41, 0.18);
      }
    }
    wBeam(k, f, 'z', 6.93, 13.07, SH.x0 - 0.15, top, 0.31, 0.17); // header along the shaft opening
  }

  // ---- Columns (W14, spliced every two floors) and the concrete core, floor by floor ----
  const coreOpsS = [[11.65, 12.7, 2.4], [13.5, 14.55, 2.4], [15.2, 16.0, 2.2], [16.95, 17.95, 2.2]];
  const coreOpsN = [[11.8, 12.75, 2.2], [15.0, 15.95, 2.2]];
  for (let f = 0; f < N; f++) {
    const y = lvl(f);
    const T = lvl(f + 1);
    for (const [x, z] of columns) {
      wColumn(k, f, x, z, y + (f === 0 ? 0.04 : 0), T - TOS, 0.36);
      if (f === 2 || f === 4) {
        for (const s of [-1, 1]) k.box(f, 'struct', 'steel', x - 0.16, y + 1.1, z + s * 0.18, x + 0.16, y + 1.55, z + s * 0.2);
      }
    }
    const t = T - TOS;
    wall(f, 'struct', 'concrete', 'x', CORE.x0, CORE.x1, CORE.z0, CORE.z0 + 0.3, y, t, coreOpsS);
    wall(f, 'struct', 'concrete', 'x', CORE.x0, CORE.x1, CORE.z1 - 0.3, CORE.z1, y, t, coreOpsN);
    k.box(f, 'struct', 'concrete', CORE.x0, y, CORE.z0 + 0.3, CORE.x0 + 0.3, t, CORE.z1 - 0.3);
    k.box(f, 'struct', 'concrete', CORE.x1 - 0.3, y, CORE.z0 + 0.3, CORE.x1, t, CORE.z1 - 0.3);
    k.box(f, 'struct', 'concrete', 16.2, y, CORE.z0 + 0.3, 16.4, t, CORE.z1 - 0.3); // stair enclosure
    k.box(f, 'struct', 'concrete', CORE.x0 + 0.3, y, 9.6, 16.2, t, 9.8); // hoistway back wall
    k.box(f, 'struct', 'concrete', 13.05, y, 7.3, 13.15, t, 9.6);
    k.box(f, 'struct', 'concrete', 14.9, y, 7.3, 15.05, t, 9.6);
    // Stair: two flights of concrete-filled pans on steel stringers, landing at mid height.
    const H = T - y;
    const n = Math.round(H / 0.17);
    const rise = H / n;
    const half = n / 2;
    const zA = stairStart(f);
    const run = Math.min(0.28, (12.7 - 1.15 - zA) / (half - 1));
    const zB = zA + (half - 1) * run;
    k.box(f, 'struct', 'concrete', 16.4, y + half * rise - 0.16, zB, 18.7, y + half * rise, 12.7);
    for (let i = 0; i < half - 1; i++) {
      const t1 = y + (i + 1) * rise;
      k.box(f, 'struct', 'concrete', 16.45, t1 - 0.05, zA + i * run, 17.5, t1, zA + (i + 1) * run);
      const t2 = y + (half + i + 1) * rise;
      k.box(f, 'struct', 'concrete', 17.6, t2 - 0.05, zB - (i + 1) * run, 18.65, t2, zB - i * run);
    }
    const ang = Math.atan2((half - 1) * rise, (half - 1) * run);
    const len = Math.hypot((half - 1) * rise, (half - 1) * run) + 0.3;
    for (const x of [16.47, 17.48]) k.tilted(f, 'struct', 'steel', x, y + (half * rise) / 2 - 0.12, (zA + zB) / 2, 0.04, 0.26, len, -ang);
    for (const x of [17.62, 18.63]) k.tilted(f, 'struct', 'steel', x, y + 1.5 * half * rise - 0.12, (zA + zB) / 2, 0.04, 0.26, len, ang);
    k.pipe(f, 'arch', 'metal', [17.52, y + rise + 0.9, zA], [17.52, y + (half - 1) * rise + 0.9, zB], 0.02);
    k.pipe(f, 'arch', 'metal', [17.58, y + (half + 1) * rise + 0.9, zB], [17.58, y + (n - 1) * rise + 0.9, zA], 0.02);
  }

  // ---- Roof: penthouse over the core (stair and elevator overrun), parapet posts, screen frame, dunnage ----
  const PH = RF + 4.0;
  wall(N, 'struct', 'concrete', 'x', CORE.x0, CORE.x1, CORE.z0, CORE.z0 + 0.3, RF, PH);
  wall(N, 'struct', 'concrete', 'x', CORE.x0, CORE.x1, CORE.z1 - 0.3, CORE.z1, RF, PH);
  k.box(N, 'struct', 'concrete', CORE.x0, RF, CORE.z0 + 0.3, CORE.x0 + 0.3, PH, CORE.z1 - 0.3);
  wall(N, 'struct', 'concrete', 'z', CORE.z0 + 0.3, CORE.z1 - 0.3, CORE.x1 - 0.3, CORE.x1, RF, PH, [[9.4, 10.5, 2.3]]);
  k.box(N, 'struct', 'concrete', CORE.x0, PH, CORE.z0, CORE.x1, PH + 0.2, CORE.z1);
  for (const [x0, x1, z0, z1] of [[0.2, 29.8, 0.2, 0.2], [0.2, 29.8, 19.8, 19.8], [0.2, 0.2, 0.2, 19.8], [29.8, 29.8, 0.2, 19.8]]) {
    const len = Math.max(x1 - x0, z1 - z0);
    const nP = Math.round(len / 2.5);
    for (let i = 0; i <= nP; i++) {
      const px = x0 + ((x1 - x0) * i) / nP;
      const pz = z0 + ((z1 - z0) * i) / nP;
      k.box(N, 'struct', 'steel', px - 0.05, RF, pz - 0.05, px + 0.05, RF + 1.1, pz + 0.05);
    }
    k.box(N, 'struct', 'steel', x0 - 0.05, RF + 1.0, z0 - 0.05, x1 + 0.05, RF + 1.1, z1 + 0.05);
  }
  // Steel frame for the louvred equipment screen.
  const screen = [[0.85, 0.85, 0.85, 19.15], [0.85, 10.9, 0.85, 0.85], [0.85, 10.9, 19.15, 19.15], [10.9, 10.9, 0.85, 6.95], [10.9, 10.9, 13.05, 19.15]];
  for (const [x0, x1, z0, z1] of screen) {
    const len = Math.max(x1 - x0, z1 - z0);
    const nP = Math.max(1, Math.round(len / 3));
    for (let i = 0; i <= nP; i++) {
      const px = x0 + ((x1 - x0) * i) / nP;
      const pz = z0 + ((z1 - z0) * i) / nP;
      k.box(N, 'struct', 'steel', px - 0.04, RF, pz - 0.04, px + 0.04, RF + 2.98, pz + 0.04);
    }
    for (const h of [1.0, 2.9]) k.box(N, 'struct', 'steel', Math.min(x0, x1) - 0.035, RF + h - 0.05, Math.min(z0, z1) - 0.035, Math.max(x0, x1) + 0.035, RF + h + 0.05, Math.max(z0, z1) + 0.035);
  }
  // Dunnage: W8 rails on posts carry each unit clear of the roof membrane.
  const units = {
    ahu1: [5.4, 7.8, 1.4, 7.2], ahu2: [5.4, 7.8, 12.8, 18.6], doas: [1.3, 3.6, 8.6, 11.4], chiller: [1.2, 3.8, 1.4, 7.0],
  };
  const UY = RF + 0.6; // underside of the units
  for (const [x0, x1, z0, z1] of Object.values(units)) {
    for (const x of [x0 + 0.25, x1 - 0.25]) {
      wBeam(k, N, 'z', z0 - 0.3, z1 + 0.3, x, UY, 0.2, 0.13);
      for (const z of [z0 - 0.1, (z0 + z1) / 2, z1 + 0.1]) k.box(N, 'struct', 'steel', x - 0.07, RF + 0.05, z - 0.07, x + 0.07, UY - 0.2, z + 0.07);
    }
  }
  // Chilled-water pipe stands.
  for (const z of [6.4, 9.0, 11.6, 14.2]) k.box(N, 'struct', 'steel', 4.38, RF + 0.05, z - 0.04, 4.82, RF + 0.84, z + 0.04);

  // =====================================================================================================
  // ARCHITECTURE
  // =====================================================================================================
  // ---- Unitised curtain wall: 1.5 m units, vision glass over fritted spandrels, aluminium fins every 3 m ----
  const GL = [0.165, 0.185]; // glass plane outside the slab edge
  const MU = [0.04, 0.27]; // mullion depth, from the firestopped gap at the slab edge to the outside cap
  const DROPS = [0.45, 0.9, 1.4, 2.0, 2.6];
  const cwStorey = (f, side, y0, y1, { solid = [], cut = [], skip = [], parapet = false, shades = 0, clere = 0 } = {}) => {
    const { L, n } = FACES[side];
    const m = L / n;
    const wrap = side === 'S' || side === 'N' ? 0.27 : 0;
    const g0 = side === 'S' || side === 'N' ? -GL[1] : 0;
    const g1 = side === 'S' || side === 'N' ? L + GL[1] : L;
    const head = parapet ? y0 : y1 - SPAN;
    if (!parapet) {
      for (const [a, b] of subtract(g0, g1, [...solid, ...cut])) {
        // A lobby clerestory: the glass above the door heads glows when the lobby is lit.
        fb(f, 'arch', 'glass', side, a, b, y0 + 0.06, clere ? y0 + clere : head, GL[0], GL[1]);
        if (clere) {
          fb(f, 'arch', 'glass', side, a, b, y0 + clere, head, GL[0], GL[1]);
          fb(f, 'arch', 'mullion', side, a, b, y0 + clere - 0.03, y0 + clere + 0.03, MU[0], MU[1]);
        }
      }
      for (const [a, b, top, m = 'glass'] of cut) fb(f, 'arch', m, side, a, b, y0 + top, head, GL[0], GL[1]);
      for (const [a, b] of solid) fb(f, 'arch', SPM, side, a, b, y0 + 0.06, head, GL[0], GL[1]);
      fb(f, 'arch', 'mullion', side, -wrap, L + wrap, head - 0.035, head + 0.035, MU[0], MU[1]);
      // Roller shades at random drops: reflective by day, glowing at dusk when the offices are lit.
      for (let i = 0; i < n && shades; i++) {
        if (rnd() > shades) continue;
        const h = DROPS[Math.floor(rnd() * DROPS.length)];
        fb(f, 'arch', 'shade', side, i * m + 0.04, (i + 1) * m - 0.04, head - h, head, 0.082, 0.088);
        fb(f, 'arch', 'metal', side, i * m + 0.04, (i + 1) * m - 0.04, head - h, head - h + 0.03, 0.07, 0.10);
      }
    }
    fb(f, 'arch', SPM, side, g0, g1, head, y1, GL[0], GL[1]);
    fb(f, 'arch', 'mullion', side, -wrap, L + wrap, y0 - 0.03, y0 + 0.08, MU[0], MU[1]);
    for (let i = 1; i < n; i++) {
      if (skip.includes(i)) continue;
      const s = i * m;
      fb(f, 'arch', 'mullion', side, s - 0.035, s + 0.035, y0, y1, MU[0], MU[1]);
      if (i % 2 === 0) {
        fb(f, 'arch', 'metal', side, s - 0.028, s + 0.028, y0, y1, MU[1], 0.58);
        fb(f, 'arch', 'mullion', side, s - 0.044, s + 0.044, y0, y1, 0.58, 0.615);
      }
    }
    // Horizontal shading blades and clips attach to the slab-edge mullions.
    if (f > 0 && !parapet && (side === 'S' || side === 'N')) {
      for (const d of [0.36, 0.56, 0.76]) fb(f, 'arch', 'metal', side, -0.25, L + 0.25, head, head + 0.055, d, d + 0.15);
      for (let i = 0; i <= n; i += 2) fb(f, 'arch', 'mullion', side, i * m - 0.032, i * m + 0.032, head - 0.07, head, 0.25, 0.91);
    }
    if (side === 'S' || side === 'N') {
      for (const cx of [0, W]) {
        const sx = cx === 0 ? -1 : 1;
        const [za, zb] = side === 'S' ? [-0.27, -0.04] : [D + 0.04, D + 0.27];
        k.box(f, 'arch', 'mullion', Math.min(cx + sx * 0.04, cx + sx * 0.27), y0, za, Math.max(cx + sx * 0.04, cx + sx * 0.27), y1, zb);
      }
    }
  };
  for (let f = 0; f < N; f++) {
    const y0 = lvl(f);
    const y1 = lvl(f + 1);
    if (f === 0) {
      cwStorey(0, 'S', y0, y1, { solid: [[-0.2, 9.0]], clere: 2.75 });
      cwStorey(0, 'N', y0, y1, { solid: [[-0.2, 9.0]], clere: 2.75 });
      cwStorey(0, 'W', y0, y1, { solid: [[0, 7.69], [10.77, 20]], cut: [[7.69, 10.77, 3.0, SPM]], skip: [6] });
      cwStorey(0, 'E', y0, y1, { cut: [[8.98, 11.02, 2.75, 'glass']], skip: [6, 7], clere: 2.75 });
    } else {
      for (const side of ['S', 'N', 'W', 'E']) cwStorey(f, side, y0, y1, { shades: 0.5 });
    }
  }
  for (const side of ['S', 'N', 'W', 'E']) {
    cwStorey(N, side, RF, RF + 1.15, { parapet: true });
    const { L } = FACES[side];
    const wrap = side === 'S' || side === 'N' ? 0.34 : 0;
    fb(N, 'arch', 'metal', side, -wrap, L + wrap, RF + 1.15, RF + 1.22, -0.34, 0.34);
    fb(N, 'arch', 'metal', side, 0, L, RF, RF + 1.15, -0.34, -0.3);
  }
  // Stone plinth below the lobby glass.
  for (const side of ['S', 'N', 'W', 'E']) {
    const { L } = FACES[side];
    const wrap = side === 'S' || side === 'N' ? 0.27 : 0;
    fb(0, 'arch', 'stone', side, -wrap, L + wrap, P, G0 - 0.03, 0.0, 0.3);
  }

  // ---- Entrance: revolving door between swing doors, canopy over the drop-off, terrace, steps and ramp ----
  k.cyl(0, 'arch', 'glass', W + 0.18, G0 + 0.02, 10, 0.98, 2.68);
  k.cyl(0, 'arch', 'mullion', W + 0.18, G0 + 2.7, 10, 1.03, 0.3);
  k.cyl(0, 'arch', 'metal', W + 0.18, G0, 10, 1.03, 0.03);
  k.cyl(0, 'arch', 'metal', W + 0.18, G0, 10, 0.05, 2.7);
  for (const a of [Math.PI / 4, -Math.PI / 4]) k.push(0, 'arch', 'mullion', 'box', V(W + 0.18, G0 + 1.36, 10), qy(a), V(1.92, 2.64, 0.03));
  for (const [z0, z1] of [[7.69, 8.98], [11.02, 12.31]]) {
    fb(0, 'arch', 'mullion', 'E', z0, z1, G0 + 2.68, G0 + 2.75, MU[0], MU[1]);
    for (const z of [z0, (z0 + z1) / 2, z1]) fb(0, 'arch', 'mullion', 'E', z - 0.03, z + 0.03, G0, G0 + 2.7, MU[0], MU[1]);
    for (const z of [(z0 * 3 + z1) / 4, (z0 + z1 * 3) / 4]) fb(0, 'arch', 'metal', 'E', z - 0.2, z + 0.2, G0 + 0.98, G0 + 1.03, MU[1], MU[1] + 0.06);
  }
  // Café doors to the bay terrace and the service door into the yard.
  fb(0, 'arch', 'mullion', 'N', 21, 24, G0 + 2.68, G0 + 2.75, MU[0], MU[1]);
  for (const x of [21.75, 23.25]) fb(0, 'arch', 'metal', 'N', x - 0.25, x + 0.25, G0 + 0.98, G0 + 1.03, MU[1], MU[1] + 0.06);
  fb(0, 'arch', 'louvre', 'W', 7.75, 10.71, G0 + 0.02, G0 + 3.0, GL[0], GL[1]);
  fb(0, 'arch', 'mullion', 'W', 7.69, 10.77, G0 + 3.0, G0 + 3.1, MU[0], MU[1]);
  // Canopy: a thin white blade on two columns, timber soffit and downlights.
  const CX = 40.0;
  k.box(0, 'arch', 'white', W + 0.3, 4.32, 6.3, CX, 4.62, 13.7);
  k.box(0, 'arch', 'wood', W + 0.3, 4.28, 6.4, CX - 0.08, 4.32, 13.6);
  k.box(0, 'arch', 'metal', W + 0.3, 4.62, 6.3, CX, 4.64, 13.7);
  for (const z of [7.0, 13.0]) k.cyl(0, 'arch', 'white', CX - 0.45, P, z, 0.17, 4.2);
  for (const x of [32.2, 34.6, 37.0]) for (const z of [8.0, 10.0, 12.0]) k.cyl(0, 'arch', 'light', x, 4.26, z, 0.11, 0.02);
  // Entry terrace at lobby level, steps down to the sidewalk, and a 1:12 ramp along the building to the bay plaza.
  k.box(0, 'arch', 'stone', W + 0.3, P, 4.6, 34.4, G0, 15.0);
  const rise = (G0 - P) / 4;
  for (let j = 1; j <= 3; j++) k.box(0, 'arch', 'stone', 34.4 + (j - 1) * 0.36, P, 7.0, 34.4 + j * 0.36, G0 - j * rise, 13.0);
  for (const z of [7.0, 10.0, 13.0]) k.pipe(0, 'arch', 'metal', [34.3, G0 + 0.9, z], [35.6, P + 0.92, z], 0.025);
  for (const [x0, x1, z0, z1] of [[34.4, 35.9, 4.6, 7.0], [34.4, 35.9, 13.0, 15.0]]) {
    k.box(0, 'arch', 'stone', x0, P, z0, x1, G0 - 0.1, z1);
    k.box(0, 'arch', 'green', x0 + 0.1, G0 - 0.1, z0 + 0.1, x1 - 0.1, G0 - 0.06, z1 - 0.1);
    for (const z of [z0 + 0.6, (z0 + z1) / 2, z1 - 0.6]) k.ball(0, 'arch', 'leaf', (x0 + x1) / 2, G0 + 0.15, z, 0.5, 0.35, 0.5);
  }
  const rampL = 8.2;
  const rampA = Math.atan2(G0 - P, rampL);
  k.tilted(0, 'arch', 'stone', W + 1.2, (G0 + P) / 2 - 0.4, 15.0 + rampL / 2, 1.6, 0.8, rampL / Math.cos(rampA), rampA);
  k.box(0, 'arch', 'stone', W + 0.3, P, 15.0 + rampL - 0.4, W + 2.0, P + 0.02, 15.0 + rampL + 0.6);
  for (let i = 0; i <= 4; i++) {
    const z = 15.0 + (rampL * i) / 4;
    const yy = G0 - ((G0 - P) * i) / 4;
    k.box(0, 'arch', 'metal', W + 1.97, yy - 0.05, z - 0.025, W + 2.02, yy + 0.92, z + 0.025);
  }
  k.pipe(0, 'arch', 'metal', [W + 2.0, G0 + 0.92, 15.0], [W + 2.0, P + 0.92, 15.0 + rampL], 0.025);
  // Café terrace on the bay side, raised to lobby level with steps down to the plaza.
  k.box(0, 'arch', 'stone', 17.0, P, D + 0.3, W + 0.3, G0, 23.6);
  for (let j = 1; j <= 3; j++) k.box(0, 'arch', 'stone', 19.0, P, 23.6 + (j - 1) * 0.36, 29.0, G0 - j * rise, 23.6 + j * 0.36);
  k.box(0, 'arch', 'stone', 17.0, G0, 23.3, 18.9, G0 + 0.45, 23.6);
  k.box(0, 'arch', 'green', 17.1, G0, D + 0.4, 18.9, G0 + 0.4, 23.3);
  for (const z of [21.2, 22.6]) k.ball(0, 'arch', 'leaf', 18.0, G0 + 0.65, z, 0.6, 0.45, 0.55);
  for (const [x, z] of [[20.6, 21.8], [23.4, 22.1], [26.2, 21.8], [28.8, 22.2]]) {
    k.piece(0, 'arch', TABLE(0.8, 0.8, 'white'), x, G0, z, 0);
    for (const [dx, dz, rot] of [[0, -0.65, 180], [0, 0.65, 0]]) k.piece(0, 'arch', CHAIR, x + dx, G0, z + dz, rot);
    k.pipe(0, 'arch', 'metal', [x, G0, z], [x, G0 + 2.5, z], 0.025);
    k.push(0, 'arch', 'white', 'cone', V(x, G0 + 2.42, z), new THREE.Quaternion(), V(2.6, 0.45, 2.6));
  }

  // ---- Interiors ----
  const coreHole = [SH.x0 - 0.1, CORE.x1 + 0.05, CORE.z0 - 0.05, CORE.z1 + 0.05];
  // Shaft enclosures, core finishes and doors on every floor; restrooms in the core.
  const coreFinish = (f, y, yc) => {
    k.box(f, 'arch', 'interior', SH.x0 - 0.1, y, CORE.z0 - 0.05, SH.x0, lvl(f + 1) - TOS, CORE.z1 + 0.05);
    k.box(f, 'arch', 'interior', SH.x0 - 0.1, y, CORE.z0 - 0.05, CORE.x0, lvl(f + 1) - TOS, CORE.z0 + 0.05);
    k.box(f, 'arch', 'interior', SH.x0 - 0.1, y, CORE.z1 - 0.05, CORE.x0, lvl(f + 1) - TOS, CORE.z1 + 0.05);
    wall(f, 'arch', f === 0 ? 'stone' : 'light', 'x', CORE.x0, CORE.x1 + 0.02, CORE.z0 - 0.02, CORE.z0, y, yc, coreOpsS);
    wall(f, 'arch', 'light', 'x', CORE.x0, CORE.x1 + 0.02, CORE.z1, CORE.z1 + 0.02, y, yc, coreOpsN);
    k.box(f, 'arch', f === 0 ? 'wood' : 'light', CORE.x1, y, CORE.z0, CORE.x1 + 0.03, yc, CORE.z1);
    for (const [a, b] of [[11.65, 12.7], [13.5, 14.55]]) {
      k.box(f, 'arch', 'metal', a + 0.03, y, CORE.z0 - 0.04, b - 0.03, y + 2.38, CORE.z0 - 0.01);
      k.box(f, 'arch', 'dark', (a + b) / 2 - 0.006, y, CORE.z0 - 0.045, (a + b) / 2 + 0.006, y + 2.38, CORE.z0 - 0.035);
    }
    for (const [a, b] of [[15.2, 16.0], [16.95, 17.95]]) k.box(f, 'arch', 'dark', a + 0.03, y, CORE.z0 - 0.04, b - 0.03, y + 2.18, CORE.z0 - 0.01);
    for (const [a, b] of coreOpsN) k.box(f, 'arch', 'wood', a + 0.03, y, CORE.z1 + 0.01, b - 0.03, y + 2.18, CORE.z1 + 0.04);
    // Restrooms either side of the plumbing chase: wall-hung WCs, partitions, vanity.
    k.box(f, 'arch', 'stone', CORE.x0 + 0.3, y, 9.8, 16.2, y + 0.012, CORE.z1 - 0.3);
    for (const x of [13.25, 13.85]) k.box(f, 'arch', 'interior', x, y, 9.8, x + 0.1, yc, CORE.z1 - 0.3);
    for (const z of [10.3, 11.2, 12.1]) {
      k.piece(f, 'arch', WC, 12.97, y, z, 270);
      k.piece(f, 'arch', WC, 14.23, y, z, 90);
    }
    for (const z of [10.75, 11.65]) {
      k.box(f, 'arch', 'stone', 12.1, y + 0.15, z - 0.015, 13.25, y + 2.0, z + 0.015);
      k.box(f, 'arch', 'stone', 13.95, y + 0.15, z - 0.015, 15.1, y + 2.0, z + 0.015);
    }
    k.box(f, 'arch', 'stone', CORE.x0 + 0.3, y + 0.82, 10.0, 11.85, y + 0.86, 12.0);
    k.box(f, 'arch', 'stone', 15.65, y + 0.82, 10.0, 16.2, y + 0.86, 12.2);
  };
  // Open office floors: benching on the window sides, meeting rooms in the corners, a lounge, a pantry.
  const meeting = (f, y, yc, x0, x1, z0, z1, wallsAt) => {
    for (const [ax, a0, a1, c] of wallsAt) {
      if (ax === 'x') {
        k.box(f, 'arch', 'glass', a0, y, c - 0.012, a1, yc, c + 0.012);
        k.box(f, 'arch', 'mullion', a0, yc - 0.06, c - 0.03, a1, yc, c + 0.03);
        k.box(f, 'arch', 'mullion', a0, y, c - 0.03, a1, y + 0.06, c + 0.03);
      } else {
        k.box(f, 'arch', 'glass', c - 0.012, y, a0, c + 0.012, yc, a1);
        k.box(f, 'arch', 'mullion', c - 0.03, yc - 0.06, a0, c + 0.03, yc, a1);
        k.box(f, 'arch', 'mullion', c - 0.03, y, a0, c + 0.03, y + 0.06, a1);
      }
    }
    const cx = (x0 + x1) / 2;
    const cz = (z0 + z1) / 2;
    k.piece(f, 'arch', TABLE(3.0, 1.1, 'wood'), cx, y, cz, 0);
    for (const dx of [-0.9, 0, 0.9]) {
      k.piece(f, 'arch', CHAIR, cx + dx, y, cz - 0.85, 180);
      k.piece(f, 'arch', CHAIR, cx + dx, y, cz + 0.85, 0);
    }
    k.box(f, 'arch', 'dark', cx - 0.9, y + 1.0, z1 - 0.12, cx + 0.9, y + 2.0, z1 - 0.08);
  };
  const bench = (f, y, x0, x1, zc) => {
    for (let x = x0; x <= x1 + 1e-6; x += 1.6) {
      k.piece(f, 'arch', DESK, x, y, zc - 0.4, 0);
      k.piece(f, 'arch', DESK, x, y, zc + 0.4, 180);
      if (rnd() < 0.85) k.piece(f, 'arch', TASK_CHAIR, x + (rnd() - 0.5) * 0.2, y, zc - 1.05, 0);
      if (rnd() < 0.85) k.piece(f, 'arch', TASK_CHAIR, x + (rnd() - 0.5) * 0.2, y, zc + 1.05, 180);
    }
  };
  const officeFloor = (f) => {
    const y = lvl(f);
    const T = lvl(f + 1);
    const yc = T - CEIL;
    rect(f, 'arch', 'fabric', 0.03, W - 0.03, 0.03, D - 0.03, y, y + 0.012, [coreHole]);
    rect(f, 'arch', 'light', 0.03, W - 0.03, 0.03, D - 0.03, yc - 0.02, yc, [coreHole]);
    for (const z of [3.0, 6.0, 14.0, 17.0]) k.box(f, 'arch', 'light', 1.0, yc - 0.035, z - 0.05, W - 1.0, yc - 0.02, z + 0.05);
    for (const z of [8.2, 11.8]) {
      k.box(f, 'arch', 'light', 1.0, yc - 0.035, z - 0.05, 8.6, yc - 0.02, z + 0.05);
      k.box(f, 'arch', 'light', 20.0, yc - 0.035, z - 0.05, W - 1.0, yc - 0.02, z + 0.05);
    }
    for (const [x, z] of columns) k.box(f, 'arch', 'white', x - 0.28, y + 0.012, z - 0.28, x + 0.28, yc - 0.02, z + 0.28);
    coreFinish(f, y, yc);
    // South and north benching, a meeting room in each south corner, a lounge and a project room to the north.
    bench(f, y, 7.9, 22.3, 2.6);
    bench(f, y, 7.9, 22.3, 17.4);
    meeting(f, y, yc, 0.8, 5.9, 0.6, 5.2, [['x', 0.3, 6.2, 5.6], ['z', 0.3, 5.6, 6.2]]);
    meeting(f, y, yc, 24.1, 29.2, 0.6, 5.2, [['x', 23.8, 29.7, 5.6], ['z', 0.3, 5.6, 23.8]]);
    if (f % 2) {
      for (const [x, z, rot] of [[2.6, 15.6, 180], [2.6, 18.6, 0]]) k.piece(f, 'arch', SOFA, x, y, z, rot);
      k.piece(f, 'arch', TABLE(1.2, 0.7, 'wood'), 2.6, y - 0.3, 17.1, 0);
      pot(f, 5.4, y, 18.8);
      meeting(f, y, yc, 24.1, 29.2, 14.8, 19.4, [['x', 23.8, 29.7, 14.4], ['z', 14.4, 19.7, 23.8]]);
    } else {
      k.piece(f, 'arch', TABLE(2.4, 1.0, 'white'), 3.2, y, 17.0, 0);
      for (const dx of [-0.8, 0, 0.8]) for (const s of [-1, 1]) k.piece(f, 'arch', CHAIR, 3.2 + dx, y, 17.0 + s * 0.8, s < 0 ? 180 : 0);
      for (const [x, z, rot] of [[26.6, 15.4, 180], [26.6, 18.6, 0]]) k.piece(f, 'arch', SOFA, x, y, z, rot);
      pot(f, 24.2, y, 18.9);
      pot(f, 1.0, y, 14.6, 0.9);
    }
    // East wing: two short benches beside the core; west: pantry against the shafts and a big table.
    for (const z of [8.2, 9.8, 11.4]) {
      k.piece(f, 'arch', DESK, 23.6, y, z, 270);
      k.piece(f, 'arch', DESK, 24.4, y, z, 90);
      k.piece(f, 'arch', TASK_CHAIR, 22.95, y, z, 270);
      k.piece(f, 'arch', TASK_CHAIR, 25.05, y, z, 90);
    }
    k.box(f, 'arch', 'white', SH.x0 - 0.75, y, 7.6, SH.x0 - 0.1, y + 0.88, 12.4);
    k.box(f, 'arch', 'stone', SH.x0 - 0.78, y + 0.88, 7.55, SH.x0 - 0.1, y + 0.92, 12.45);
    k.box(f, 'arch', 'white', SH.x0 - 0.45, y + 1.5, 7.6, SH.x0 - 0.1, y + 2.3, 12.4);
    k.piece(f, 'arch', TABLE(3.2, 1.1, 'wood'), 5.6, y, 10.0, 0);
    for (const dx of [-1.1, 0, 1.1]) for (const s of [-1, 1]) k.piece(f, 'arch', CHAIR, 5.6 + dx, y, 10.0 + s * 0.85, s < 0 ? 180 : 0);
    for (const [x, z] of [[0.9, 6.3], [29.1, 13.7], [20.3, 6.4]]) pot(f, x, y, z, 1.1);
    // An elevator car stopped at this floor now and then.
    if (f === 3) k.box(f, 'arch', 'metal', 13.3, y + 0.02, 7.45, 14.75, y + 2.55, 9.45);
  };
  for (let f = 1; f < N; f++) officeFloor(f);

  // Lobby floor: stone floor, timber feature wall and reception, lounge, café on the bay side, back of house west.
  {
    const f = 0;
    const y = G0;
    const T = lvl(1);
    const yc = T - CEIL;
    rect(f, 'arch', 'stone', 9.0, W - 0.03, 0.03, D - 0.03, y, y + 0.012, [coreHole]);
    rect(f, 'arch', 'light', 9.0, W - 0.03, 0.03, D - 0.03, yc - 0.02, yc, [coreHole, [21.5, W, 5.2, 14.8]]);
    for (let x = 21.7; x < W - 0.1; x += 0.24) k.box(f, 'arch', 'wood', x, yc - 0.16, 5.2, x + 0.07, yc, 14.8);
    k.box(f, 'arch', 'light', 21.5, yc - 0.02, 5.2, W, yc, 14.8);
    k.box(f, 'arch', 'interior', 0.03, yc - 0.02, 0.03, 9.0, yc, D - 0.03);
    for (let x = 10.2; x < 21; x += 2.4) for (const z of [1.5, 4.0, 15.6, 18.4]) k.cyl(f, 'arch', 'light', x, yc - 0.03, z, 0.1, 0.02);
    for (const [x, z] of [[22.6, 6.4], [22.6, 13.6], [25.6, 6.4], [25.6, 13.6], [28.6, 6.4], [28.6, 13.6]]) k.cyl(f, 'arch', 'light', x, yc - 0.19, z, 0.12, 0.03);
    for (const z of [2.4, 17.6]) k.box(f, 'arch', 'light', 21.0, yc - 0.035, z - 0.06, W - 1.0, yc - 0.02, z + 0.06);
    for (const [x, z] of columns) if (x > 8) k.box(f, 'arch', 'stone', x - 0.3, y + 0.012, z - 0.3, x + 0.3, yc - 0.02, z + 0.3);
    coreFinish(f, y, yc);
    k.box(f, 'arch', 'light', CORE.x1 + 0.03, y + 0.4, 8.4, CORE.x1 + 0.06, y + 0.45, 11.6);
    // Reception desk facing the doors, lounge seating by the glass, planters.
    k.box(f, 'arch', 'wood', 23.4, y, 8.4, 24.2, y + 1.05, 11.6);
    k.box(f, 'arch', 'stone', 23.3, y + 1.05, 8.3, 24.4, y + 1.1, 11.7);
    for (const z of [9.3, 10.7]) k.piece(f, 'arch', TASK_CHAIR, 22.8, y, z, 270);
    for (const [x, z, rot] of [[26.4, 2.2, 0], [26.4, 4.6, 180], [26.4, 15.4, 0], [26.4, 17.8, 180]]) k.piece(f, 'arch', SOFA, x, y, z, rot);
    for (const z of [3.4, 16.6]) {
      k.box(f, 'arch', 'fabric', 24.8, y + 0.012, z - 1.7, 28.0, y + 0.02, z + 1.7);
      k.piece(f, 'arch', TABLE(1.2, 0.6, 'stone'), 26.4, y - 0.32, z, 0);
    }
    for (const [x, z] of [[29.0, 1.2], [29.0, 18.8], [20.0, 1.0], [20.0, 19.0]]) pot(f, x, y, z, 1.3);
    // Café along the bay glass, fitness room on the south side, back of house to the west.
    k.box(f, 'arch', 'white', 11.4, y, 14.2, 17.6, y + 1.0, 14.9);
    k.box(f, 'arch', 'stone', 11.35, y + 1.0, 14.15, 17.65, y + 1.04, 14.95);
    for (const [x, z] of [[12.0, 17.6], [14.4, 18.3], [16.8, 17.6], [19.2, 18.3]]) {
      k.piece(f, 'arch', TABLE(0.8, 0.8, 'white'), x, y, z, 0);
      k.piece(f, 'arch', CHAIR, x - 0.62, y, z, 90);
      k.piece(f, 'arch', CHAIR, x + 0.62, y, z, 270);
    }
    for (const x of [10.6, 12.2, 13.8, 15.4]) {
      k.box(f, 'arch', 'dark', x - 0.4, y, 1.2, x + 0.4, y + 0.25, 3.0);
      k.box(f, 'arch', 'dark', x - 0.4, y + 0.25, 2.6, x + 0.4, y + 1.4, 2.8);
    }
    wall(f, 'arch', 'interior', 'z', 0.3, D - 0.3, 9.0, 9.12, y, yc, [[3.6, 5.0, 2.2], [14.2, 15.6, 2.2]]);
    k.box(f, 'arch', 'interior', 0.3, y, 6.9, 9.0, yc, 7.02);
    k.box(f, 'arch', 'interior', 0.3, y, 12.98, 9.0, yc, 13.1);
    k.box(f, 'arch', 'metal', 11.45, y + 0.02, 7.45, 12.9, y + 2.55, 9.45);
  }

  // ---- Roof: membrane, staff terrace with a solar pergola, louvred screen around the plant, clad penthouse ----
  {
    const f = N;
    const y = RF;
    rect(f, 'arch', 'roof', 0.05, W - 0.05, 0.05, D - 0.05, y, y + 0.05, [[SH.x0 - 0.05, CORE.x1 + 0.03, CORE.z0 - 0.05, CORE.z1 + 0.05]]);
    for (const [x0, x1, z0, z1] of [[SH.x0 - 0.1, SH.x1 + 0.05, 7.0, 7.1], [SH.x0 - 0.1, SH.x1 + 0.05, 12.9, 13.0], [SH.x0 - 0.1, SH.x0, 7.0, 13.0]]) k.box(f, 'arch', 'metal', x0, y, z0, x1, y + 0.4, z1);
    // Terrace: pavers on pedestals, timber deck under the pergola, planters along the parapet.
    k.box(f, 'arch', 'paving', 19.3, y + 0.05, 0.35, W - 0.35, y + 0.16, D - 0.35);
    k.box(f, 'arch', 'paving', CORE.x0, y + 0.05, CORE.z1 + 0.2, 19.3, y + 0.16, D - 0.35);
    k.box(f, 'arch', 'timber', 21.0, y + 0.16, 6.6, 27.6, y + 0.2, 13.4);
    for (const [x0, x1, z0, z1] of [[28.6, W - 0.35, 0.6, 6.0], [28.6, W - 0.35, 14.0, 19.4], [12.0, 18.0, D - 1.1, D - 0.35], [20.0, 27.0, D - 1.1, D - 0.35], [20.0, 27.0, 0.35, 1.1]]) {
      k.box(f, 'arch', 'stone', x0, y + 0.16, z0, x1, y + 0.85, z1);
      k.box(f, 'arch', 'green', x0 + 0.08, y + 0.85, z0 + 0.08, x1 - 0.08, y + 0.88, z1 - 0.08);
      const along = x1 - x0 > z1 - z0;
      const nB = Math.max(1, Math.round((along ? x1 - x0 : z1 - z0) / 1.2));
      for (let i = 0; i < nB; i++) {
        const t = (i + 0.5) / nB;
        const bx = along ? x0 + (x1 - x0) * t : (x0 + x1) / 2;
        const bz = along ? (z0 + z1) / 2 : z0 + (z1 - z0) * t;
        k.ball(f, 'arch', 'leaf', bx, y + 1.05, bz, 0.42 + rnd() * 0.12, 0.3 + rnd() * 0.15, 0.4);
      }
    }
    // Pergola: white steel frame carrying the PV canopy.
    for (const x of [21.2, 27.4]) {
      for (const z of [6.9, 13.1]) k.box(f, 'arch', 'white', x - 0.08, y + 0.2, z - 0.08, x + 0.08, y + 3.0, z + 0.08);
      k.box(f, 'arch', 'white', x - 0.1, y + 2.85, 6.6, x + 0.1, y + 3.08, 13.4);
    }
    for (const z of [6.9, 10.0, 13.1]) k.box(f, 'arch', 'white', 20.8, y + 3.08, z - 0.05, 27.8, y + 3.16, z + 0.05);
    for (const [x, z, rot] of [[23.0, 8.2, 180], [23.0, 11.8, 0], [25.8, 8.2, 180], [25.8, 11.8, 0]]) k.piece(f, 'arch', SOFA, x, y + 0.2, z, rot);
    for (const x of [23.0, 25.8]) k.piece(f, 'arch', TABLE(1.4, 0.8, 'wood'), x, y - 0.12, 10.0, 0);
    for (const [x, z] of [[13.5, 16.0], [16.5, 16.6], [22.0, 16.4], [25.2, 16.2], [22.6, 3.4], [25.6, 3.8]]) {
      k.piece(f, 'arch', TABLE(0.9, 0.9, 'white'), x, y + 0.16, z, 0);
      for (const dx of [-0.75, 0.75]) k.piece(f, 'arch', CHAIR, x + dx, y + 0.16, z, dx < 0 ? 90 : 270);
      k.pipe(f, 'arch', 'metal', [x, y + 0.16, z], [x, y + 2.55, z], 0.025);
      k.push(f, 'arch', 'white', 'cone', V(x, y + 2.48, z), new THREE.Quaternion(), V(2.5, 0.42, 2.5));
    }
    k.box(f, 'arch', 'wood', 19.6, y + 0.16, 2.4, 20.3, y + 1.1, 5.6);
    k.box(f, 'arch', 'stone', 19.55, y + 1.1, 2.35, 20.4, y + 1.14, 5.65);
    // Louvred screen around the plant.
    for (const [x0, x1, z0, z1] of screen) {
      const pad = 0.05;
      k.box(f, 'arch', 'louvre', Math.min(x0, x1) - pad, y + 0.15, Math.min(z0, z1) - pad, Math.max(x0, x1) + pad, y + 3.0, Math.max(z0, z1) + pad);
      k.box(f, 'arch', 'metal', Math.min(x0, x1) - 0.09, y + 3.0, Math.min(z0, z1) - 0.09, Math.max(x0, x1) + 0.09, y + 3.06, Math.max(z0, z1) + 0.09);
    }
    // Penthouse cladding: metal panel with a louvred overrun vent and the terrace door.
    const c = 0.03;
    wall(f, 'arch', 'cladding', 'x', CORE.x0 - c, CORE.x1 + c, CORE.z0 - c, CORE.z0, y, PH + 0.2);
    wall(f, 'arch', 'cladding', 'x', CORE.x0 - c, CORE.x1 + c, CORE.z1, CORE.z1 + c, y, PH + 0.2);
    k.box(f, 'arch', 'cladding', CORE.x0 - c, y, CORE.z0, CORE.x0, PH + 0.2, CORE.z1);
    wall(f, 'arch', 'cladding', 'z', CORE.z0, CORE.z1, CORE.x1, CORE.x1 + c, y, PH + 0.2, [[9.4, 10.5, 2.3]]);
    k.box(f, 'arch', 'dark', CORE.x1 - 0.05, y, 9.45, CORE.x1 + 0.01, y + 2.28, 10.45);
    k.box(f, 'arch', 'metal', CORE.x1 + c, y + 2.3, 9.2, CORE.x1 + 1.2, y + 2.38, 10.7);
    k.box(f, 'arch', 'louvre', 11.6, y + 2.6, CORE.z0 - c - 0.02, 14.6, y + 3.6, CORE.z0 - c);
    k.box(f, 'arch', 'metal', CORE.x0 - 0.1, PH + 0.2, CORE.z0 - 0.1, CORE.x1 + 0.1, PH + 0.28, CORE.z1 + 0.1);
    k.box(f, 'arch', 'roof', CORE.x0 + 0.05, PH + 0.2, CORE.z0 + 0.05, CORE.x1 - 0.05, PH + 0.24, CORE.z1 - 0.05);
  }

  // =====================================================================================================
  // MEP
  // =====================================================================================================
  // Per floor: supply risers in the shafts feed a loop round the core; fan-powered VAV boxes on the loop serve
  // slot diffusers along the glass and square diffusers inside. Sprinkler mains and a gridded branch system run
  // just under the steel, cable trays below them, ductwork below that, ceiling below the ducts.
  const LX = [3.0, 27.0];
  const LZ = [3.6, 16.4];
  const mepFloor = (f) => {
    const y = lvl(f);
    const T = lvl(f + 1);
    const yd = T - DUCT;
    const yc = T - CEIL;
    const occ = [];
    const duct = (pts, w, h = DH) => {
      k.duct(f, 'mep', 'mech', pts, w, h);
      for (let i = 0; i < pts.length - 1; i++) {
        const [a, b] = [pts[i], pts[i + 1]];
        occ.push([Math.min(a[0], b[0]) - w / 2, Math.max(a[0], b[0]) + w / 2, Math.min(a[2], b[2]) - w / 2, Math.max(a[2], b[2]) + w / 2]);
      }
    };
    const occBox = (f2, layer, m, x0, y0, z0, x1, y1, z1) => {
      k.box(f2, layer, m, x0, y0, z0, x1, y1, z1);
      occ.push([x0, x1, z0, z1]);
    };
    // Risers in the shafts and the floor connections.
    for (const [z0, z1] of RISERS) k.box(f, 'mep', 'mech', SH.x0 + 0.15, y, z0 + 0.05, SH.x1 - 0.05, T, z1 - 0.05);
    duct([[SH.x0 + 0.15, yd, 8.0], [LX[0], yd, 8.0]], 0.7);
    duct([[SH.x0 + 0.15, yd, 12.0], [LX[0], yd, 12.0]], 0.7);
    duct([[LX[0], yd, LZ[0]], [LX[1], yd, LZ[0]], [LX[1], yd, LZ[1]], [LX[0], yd, LZ[1]], [LX[0], yd, LZ[0]]], 0.6);
    duct([[SH.x0 + 0.15, yd, 10.0], [SH.x0 - 0.6, yd, 10.0]], 0.8, 0.3);
    occBox(f, 'mep', 'equip', SH.x0 - 0.68, yd - 0.17, 9.55, SH.x0 - 0.62, yd + 0.17, 10.45);
    // VAV boxes and branch ducts to slot diffusers 1 m inside the glass.
    const vav = (x0, x1, z0, z1) => {
      occBox(f, 'mep', 'equip', x0, T - 1.1, z0, x1, T - 0.84, z1);
      k.box(f, 'mep', 'elec', x0 + 0.05, T - 1.05, z0 - 0.06, x0 + 0.25, T - 0.9, z0);
    };
    const slot = (x, z, along) => {
      const [x0, x1, z0, z1] = along === 'x' ? [x - 1.2, x + 1.2, z - 0.12, z + 0.12] : [x - 0.12, x + 0.12, z - 1.2, z + 1.2];
      occBox(f, 'mep', 'mech', x0, yc, z0, x1, T - 1.08, z1);
      k.box(f, 'mep', 'white', x0 + 0.02, yc - 0.035, z0 + 0.05, x1 - 0.02, yc - 0.02, z1 - 0.05);
    };
    const square = (x, z) => {
      occBox(f, 'mep', 'mech', x - 0.28, yc, z - 0.28, x + 0.28, T - 1.08, z + 0.28);
      k.box(f, 'mep', 'white', x - 0.3, yc - 0.035, z - 0.3, x + 0.3, yc - 0.02, z + 0.3);
    };
    for (const x of [3.0, 9.0, 15.0, 21.0, 27.0]) {
      vav(x - 0.25, x + 0.25, LZ[0] - 1.25, LZ[0] - 0.35);
      duct([[x, yd, LZ[0] - 1.25], [x, yd, 1.0]], 0.36, 0.2);
      slot(x, 1.0, 'x');
      vav(x - 0.25, x + 0.25, LZ[1] + 0.35, LZ[1] + 1.25);
      duct([[x, yd, LZ[1] + 1.25], [x, yd, D - 1.0]], 0.36, 0.2);
      slot(x, D - 1.0, 'x');
    }
    for (const z of [7.0, 13.0]) {
      vav(LX[0] - 1.25, LX[0] - 0.35, z - 0.25, z + 0.25);
      duct([[LX[0] - 1.25, yd, z], [1.0, yd, z]], 0.36, 0.2);
      slot(1.0, z, 'z');
      vav(LX[1] + 0.35, LX[1] + 1.25, z - 0.25, z + 0.25);
      duct([[LX[1] + 1.25, yd, z], [W - 1.0, yd, z]], 0.36, 0.2);
      slot(W - 1.0, z, 'z');
    }
    for (const [ax, az, bx, bz] of [[6, LZ[0], 6, 5.3], [24, LZ[0], 24, 5.3], [6, LZ[1], 6, 14.7], [24, LZ[1], 24, 14.7], [LX[0], 10, 6, 10], [LX[1], 10, 24, 10]]) {
      duct([[ax, yd, az], [bx, yd, bz]], 0.3, 0.2);
      square(bx, bz);
    }
    // Cable trays round the core from the electrical closet.
    const yt = T - TRAY;
    const tray = (pts) => {
      for (let i = 0; i < pts.length - 1; i++) {
        const [a, b] = [pts[i], pts[i + 1]];
        const alongX = a[1] === b[1];
        const x0 = Math.min(a[0], b[0]) - 0.15;
        const x1 = Math.max(a[0], b[0]) + 0.15;
        const z0 = Math.min(a[1], b[1]) - 0.15;
        const z1 = Math.max(a[1], b[1]) + 0.15;
        occBox(f, 'mep', 'elec', x0, yt, z0, x1, yt + 0.015, z1);
        if (alongX) {
          for (const z of [z0, z1 - 0.015]) k.box(f, 'mep', 'elec', x0, yt, z, x1, yt + 0.07, z + 0.015);
        } else {
          for (const x of [x0, x1 - 0.015]) k.box(f, 'mep', 'elec', x, yt, z0, x + 0.015, yt + 0.07, z1);
        }
        k.box(f, 'mep', 'dark', x0 + 0.04, yt + 0.015, z0 + 0.04, x1 - 0.04, yt + 0.05, z1 - 0.04);
      }
    };
    tray([[8.8, 6.2], [20.6, 6.2], [20.6, 13.8], [8.8, 13.8], [8.8, 6.2]]);
    tray([[15.6, 6.2], [15.6, 7.25]]);
    // Electrical closet: riser, panelboards, step-down transformer.
    k.box(f, 'mep', 'elec', 15.15, y, 7.4, 15.45, T, 7.6);
    for (const z of [7.75, 8.6]) k.box(f, 'mep', 'elec', 15.95, y + 0.5, z, 16.17, y + 1.9, z + 0.7);
    k.box(f, 'mep', 'elec', 15.15, y, 8.7, 15.75, y + 1.0, 9.5);
    // Sprinklers: standpipe in the stair, a floor control valve, two mains, gridded branch lines, pendent heads.
    const ys = T - SPR;
    k.pipe(f, 'mep', 'fire', [18.45, y, 7.5], [18.45, T, 7.5], 0.075);
    k.box(f, 'mep', 'fire', 18.3, y + 1.3, 7.35, 18.6, y + 1.6, 7.65);
    k.run(f, 'mep', 'fire', [[18.45, ys, 7.5], [18.45, ys, 5.6]], 0.05);
    for (const z of [5.6, 14.4]) k.pipe(f, 'mep', 'fire', [1.5, ys, z], [28.5, ys, z], 0.05);
    const linesX = [];
    for (let x = 1.5; x < W; x += 3) linesX.push(x);
    const outer = (x) => x < 9.4 || x > 19.2;
    for (const x of linesX) {
      k.pipe(f, 'mep', 'fire', [x, ys, 1.6], [x, ys, 5.6], 0.025);
      k.pipe(f, 'mep', 'fire', [x, ys, 14.4], [x, ys, 18.4], 0.025);
      if (outer(x)) k.pipe(f, 'mep', 'fire', [x, ys, 5.6], [x, ys, 14.4], 0.025);
    }
    const clear = (x, z) => !occ.some(([x0, x1, z0, z1]) => x > x0 - 0.12 && x < x1 + 0.12 && z > z0 - 0.12 && z < z1 + 0.12);
    for (const x of linesX) {
      const rows = outer(x) ? [1.6, 4.5, 9.0, 11.0, 15.5, 18.4] : [1.6, 4.5, 15.5, 18.4];
      for (const z0 of rows) {
        const z = [z0, z0 + 0.35, z0 - 0.35].find((zz) => clear(x, zz));
        if (z === undefined) continue;
        if (z !== z0) k.pipe(f, 'mep', 'fire', [x, ys, z0], [x, ys, z], 0.025);
        k.pipe(f, 'mep', 'fire', [x, ys, z], [x, yc, z], 0.014);
        k.cyl(f, 'mep', 'white', x, yc - 0.05, z, 0.045, 0.035);
      }
    }
    // Plumbing risers in the chase between the restrooms, with fixture branches.
    for (const [z, r] of [[10.05, 0.04], [10.35, 0.03], [11.0, 0.08], [11.6, 0.05], [12.25, 0.08]]) k.pipe(f, 'mep', 'plumb', [13.6, y, z], [13.6, T, z], r);
    k.pipe(f, 'mep', 'plumb', [13.6, y + 0.28, 10.2], [13.6, y + 0.28, 12.2], 0.05);
    k.pipe(f, 'mep', 'plumb', [13.6, y + 0.95, 10.05], [13.6, y + 0.95, 12.2], 0.02);
    for (const z of [10.3, 11.2, 12.1]) {
      k.pipe(f, 'mep', 'plumb', [12.9, y + 0.28, z], [14.3, y + 0.28, z], 0.04);
      k.pipe(f, 'mep', 'plumb', [13.0, y + 0.95, z + 0.12], [14.2, y + 0.95, z + 0.12], 0.015);
    }
    // Restroom exhaust riser beside the plumbing.
    k.box(f, 'mep', 'mech', 13.4, y, 9.85, 13.8, T, 9.98);
  };
  for (let f = 0; f < N; f++) mepFloor(f);

  // ---- Ground floor services: switchboard and transfer switch, generator, transformer, water, fire ----
  {
    const y = G0;
    const yt = lvl(1) - TRAY;
    k.box(0, 'mep', 'elec', 0.7, y, 0.6, 4.6, y + 2.3, 1.5);
    k.box(0, 'mep', 'elec', 5.2, y, 0.6, 6.4, y + 2.0, 1.4);
    k.box(0, 'mep', 'elec', 2.4, y + 2.3, 0.9, 2.9, yt, 1.3);
    k.box(0, 'mep', 'elec', 2.5, yt, 1.3, 2.8, yt + 0.07, 6.2);
    k.box(0, 'mep', 'elec', 2.5, yt, 6.05, 8.8, yt + 0.07, 6.35);
    // Generator with its belly tank, exhaust and radiator louvre; pad-mount utility transformer.
    k.box(0, 'mep', 'dark', -8.8, 0.25, 9.6, -6.2, 0.8, 15.4);
    k.box(0, 'mep', 'elec', -8.7, 0.8, 9.8, -6.3, 2.6, 15.2);
    k.box(0, 'mep', 'equip', -8.6, 1.0, 9.76, -6.4, 2.4, 9.8);
    k.pipe(0, 'mep', 'dark', [-7.0, 2.6, 14.4], [-7.0, 3.6, 14.4], 0.09);
    k.box(0, 'mep', 'elec', -8.8, 0.25, 4.0, -6.6, 1.95, 6.4);
    k.box(0, 'mep', 'dark', -6.62, 0.6, 4.3, -6.58, 1.7, 6.1);
    k.run(0, 'mep', 'elec', [[-6.6, 0.4, 5.2], [-4.2, 0.4, 5.2], [-4.2, 0.4, 2.0], [-0.3, 0.4, 2.0]], 0.07);
    // Rainwater cistern and pump for irrigation and toilet flushing.
    k.cyl(0, 'mep', 'plumb', -4.4, 0.12, 14.6, 1.05, 2.6);
    k.cyl(0, 'mep', 'plumb', -4.4, 2.72, 14.6, 0.2, 0.25);
    k.box(0, 'mep', 'plumb', -3.2, 0.12, 13.2, -2.7, 0.8, 13.8);
    k.run(0, 'mep', 'plumb', [[-3.35, 0.5, 13.5], [-0.3, 0.5, 13.5]], 0.04);
    // Backflow preventers for the domestic and fire services at the street, a hydrant, and the FDC.
    for (const [z, m] of [[-4.6, 'plumb'], [-7.6, 'fire']]) {
      k.pipe(0, 'mep', m, [38.6, 0, z - 0.7], [38.6, 0.85, z - 0.7], 0.06);
      k.pipe(0, 'mep', m, [38.6, 0, z + 0.7], [38.6, 0.85, z + 0.7], 0.06);
      k.pipe(0, 'mep', m, [38.6, 0.85, z - 0.76], [38.6, 0.85, z + 0.76], 0.07);
      k.box(0, 'mep', m, 38.45, 0.75, z - 0.35, 38.75, 1.0, z + 0.35);
    }
    k.cyl(0, 'mep', 'fire', 42.0, 0.14, -9.5, 0.13, 0.7);
    k.ball(0, 'mep', 'fire', 42.0, 0.86, -9.5, 0.14);
    k.pipe(0, 'mep', 'fire', [41.85, 0.55, -9.5], [42.15, 0.55, -9.5], 0.06);
    k.box(0, 'mep', 'fire', W + 0.3, 0.7, 2.6, W + 0.36, 1.15, 3.4);
    for (const z of [2.8, 3.2]) k.pipe(0, 'mep', 'fire', [W + 0.36, 0.92, z], [W + 0.52, 0.92, z], 0.05);
  }

  // ---- Rooftop plant: two air handlers, a dedicated outdoor-air unit, an air-cooled chiller, solar arrays ----
  {
    const f = N;
    const y = RF;
    const ahu = ([x0, x1, z0, z1]) => {
      k.box(f, 'mep', 'mech', x0, UY, z0, x1, UY + 0.12, z1);
      k.box(f, 'mep', 'equip', x0 + 0.03, UY + 0.12, z0 + 0.03, x1 - 0.03, UY + 2.0, z1 - 0.03);
      k.box(f, 'mep', 'mech', x0 - 0.02, UY + 1.98, z0, x1 + 0.02, UY + 2.06, z1);
      for (let z = z0 + 0.7; z < z1 - 0.5; z += 1.5) k.box(f, 'mep', 'mech', x1 - 0.02, UY + 0.4, z, x1 + 0.02, UY + 1.8, z + 0.9);
      k.box(f, 'mep', 'elec', x1 + 0.02, UY + 0.9, z0 + 0.25, x1 + 0.2, UY + 1.35, z0 + 0.55);
    };
    ahu(units.ahu1);
    ahu(units.ahu2);
    ahu(units.doas);
    k.box(f, 'mep', 'mech', units.doas[0] - 0.5, UY + 1.0, 9.2, units.doas[0], UY + 1.9, 10.8);
    // Chiller: coil casing with condenser fans on top.
    const [cx0, cx1, cz0, cz1] = units.chiller;
    k.box(f, 'mep', 'mech', cx0, UY, cz0, cx1, UY + 0.2, cz1);
    k.box(f, 'mep', 'equip', cx0 + 0.05, UY + 0.2, cz0 + 0.05, cx1 - 0.05, UY + 1.85, cz1 - 0.05);
    k.box(f, 'mep', 'mech', cx0, UY + 1.85, cz0, cx1, UY + 1.95, cz1);
    for (const z of [2.45, 4.2, 5.95]) {
      k.cyl(f, 'mep', 'dark', (cx0 + cx1) / 2, UY + 1.95, z, 0.72, 0.18);
      k.cyl(f, 'mep', 'mech', (cx0 + cx1) / 2, UY + 2.13, z, 0.16, 0.04);
    }
    // Supply into the shafts, return out of them, outdoor air from the DOAS into the return.
    const sy = y + 1.95;
    k.duct(f, 'mep', 'mech', [[6.6, sy, units.ahu1[3]], [6.6, sy, 8.0], [10.3, sy, 8.0], [10.3, y + 0.05, 8.0]], 0.9, 0.7);
    k.duct(f, 'mep', 'mech', [[6.6, sy, units.ahu2[2]], [6.6, sy, 12.0], [10.3, sy, 12.0], [10.3, y + 0.05, 12.0]], 0.9, 0.7);
    k.duct(f, 'mep', 'mech', [[10.3, y + 0.05, 10.0], [10.3, sy, 10.0], [4.6, sy, 10.0]], 0.9, 0.7);
    k.duct(f, 'mep', 'mech', [[4.6, sy, 10.0], [4.6, sy, 2.4], [units.ahu1[0], sy, 2.4]], 0.9, 0.7);
    k.duct(f, 'mep', 'mech', [[4.6, sy, 10.0], [4.6, sy, 17.6], [units.ahu2[0], sy, 17.6]], 0.9, 0.7);
    k.duct(f, 'mep', 'mech', [[units.doas[1], sy, 10.0], [4.15, sy, 10.0]], 0.6, 0.5);
    // Chilled water to both air handlers, under the return duct.
    const py = y + 0.95;
    for (const [dx, dz, r] of [[0, 0, 0.09], [0.3, 0.3, 0.09]]) {
      k.run(f, 'mep', 'mech', [[cx1, py, 3.2 + dz], [units.ahu1[0], py, 3.2 + dz]], r);
      k.run(f, 'mep', 'mech', [[cx1, py, 6.2 + dz], [4.45 + dx, py, 6.2 + dz], [4.45 + dx, py, 16.3 - dz], [units.ahu2[0], py, 16.3 - dz]], r);
    }
    // Restroom exhaust fan on the penthouse roof, roof drains, rooftop disconnects.
    k.box(f, 'mep', 'mech', 13.25, PH + 0.2, 9.6, 13.95, PH + 0.5, 10.3);
    k.cyl(f, 'mep', 'mech', 13.6, PH + 0.5, 9.95, 0.32, 0.3);
    k.cyl(f, 'mep', 'mech', 13.6, PH + 0.8, 9.95, 0.45, 0.1);
    for (const [x, z] of [[2.2, 18.2], [9.6, 1.6], [20.6, 1.8], [18.4, 18.4]]) k.cyl(f, 'mep', 'plumb', x, y + 0.05, z, 0.18, 0.06);
    // PV: the pergola canopy, the penthouse roof, and low racks south of the penthouse.
    for (const z of [7.4, 9.1, 10.8, 12.5]) {
      k.tilted(f, 'mep', 'pv', 24.3, y + 3.3, z, 6.8, 0.04, 1.6, -0.1);
    }
    for (const z of [8.0, 9.9, 11.8]) {
      k.tilted(f, 'mep', 'pv', 15.0, PH + 0.55, z, 7.2, 0.04, 1.5, -0.2);
      k.box(f, 'mep', 'metal', 11.6, PH + 0.24, z - 0.75, 18.4, PH + 0.32, z - 0.7);
      k.box(f, 'mep', 'metal', 11.6, PH + 0.24, z + 0.7, 18.4, PH + 0.75, z + 0.75);
    }
    for (const z of [1.8, 3.7, 5.6]) {
      k.tilted(f, 'mep', 'pv', 15.1, y + 0.45, z, 7.4, 0.04, 1.5, -0.2);
      k.box(f, 'mep', 'metal', 11.4, y + 0.05, z - 0.72, 18.8, y + 0.28, z - 0.68);
      k.box(f, 'mep', 'metal', 11.4, y + 0.05, z + 0.68, 18.8, y + 0.62, z + 0.72);
    }
    k.box(f, 'mep', 'elec', 18.85, y + 0.05, 1.2, 19.2, y + 1.3, 2.0);
    k.run(f, 'mep', 'elec', [[19.0, y + 0.1, 2.0], [19.0, y + 0.1, 6.9]], 0.03);
  }

  // The deeper east and west screens limit low-angle light. A pale projecting
  // slab-edge band wraps all four elevations, with a bronze reveal beneath it.
  for (let f = 1; f <= N; f++) {
    const y = lvl(f);
    for (const [side, { L, at }] of Object.entries(FACES)) {
      const long = side === 'N' || side === 'S';
      const end = f === N ? 1.48 : 1.08;
      const r = long ? end : 0;
      const panel = (m, a, b, lo, hi, i, o) => fb(f,'arch',m,side,a,b,y + lo,y + hi,i,o);
      panel('porcelain', -r, L + r, -.32, .07, .28, end);
      panel('patina', -r, L + r, -.41, -.32, .3, end - .05);
      panel('cedar', -r, L + r, -.45, -.41, .32, end - .085);
      if (f === N || f === 1) panel('strip', -r * .9, L + r * .9, -.49, -.45, end - .22, end - .14);
      if (f === N) continue;
      // A pair of grouped screens, interrupted at the lobby axis.
      const bays = long ? [[.05,3.02],[12.04,14.98],[26.97,29.95]] : [[.05,4.6],[15.4,19.95]];
      for (const [a,b] of bays) {
        for (const lo of [.16, 3.32]) panel('patina',a,b,lo,lo + .065,.28,.69);
        for (let u = a + .09; u < b; u += .27) {
          panel('bronze',u,u + .087,.08,3.54,.69,1.06);
          panel('cedar',u + .01,u + .076,.08,3.54,1.06,1.083);
        }
      }
      for (const s of (long ? [3.15,11.88,15.16,26.84] : [4.78,15.22])) {
        panel('limestone', s - .135, s + .135,.07,3.55,.3,1.08);
      }
      const beds = long ? [[3.39,8.86],[20.9,26.6]] : [[6.16,13.84]];
      if (f % 2 === (long ? 0 : 1)) for (const [a,b] of beds) {
        panel('patina',a,b,.06,.44,.39,1.055);
        panel('bronze',a,b,.4,.445,1.055,1.085);
        for (let u = a + .19; u < b - .06; u += .32) {
          const [x,z] = at(u,.79);
          plant(k,f,x,y + .435,z,.54 + .19 * Math.sin(u * 3.57),u % .95 < .35 ? 'grass' : 'broad');
        }
      }
    }
  }
  // Street-level stone piers, ceiling battens and a slim light along the canopy.
  for (const side of ['N','S']) {
    fb(0,'arch','limestone',side,-.3,8.94,G0,4.96,.29,.64);
    for (let x = .08; x < 2.9; x += .19) fb(0,'arch','bronze',side,x,x + .085,G0,4.96,.64,.86);
  }
  for (const z of [5.46,14.54]) {
    fb(0,'arch','limestone','E', z - .34,z + .34,G0,5.05,.29,.94);
    fb(0,'arch','strip','E',z - .032,z + .032,1.35,3.48,.94,.965);
  }
  for (let z = 6.47; z < 13.62; z += .155) k.box(0,'arch','cedar',30.37,4.225,z,39.91,4.28,z + .085);
  for (const z of [6.55,9.41,10.58,13.42]) k.box(0,'arch','strip',30.8,4.198,z,39.67,4.225,z + .05);
  k.box(0,'arch','bronze',39.96,4.27,6.3,40.035,4.36,13.7);
  for (const z of [6.4,13.6]) planter(k,0,32.11,G0,z,.43);
  for (let x = .96; x < 15.9; x += .41) {
    plant(k,-1,x,P,22.14,.6 + .16 * Math.sin(x * 3.35),'grass','site');
    plant(k,-1,x,P,20.85,.86 + .29 * Math.cos(x * 3.6),'broad','site');
  }
  for (const z of [23.25,26.36]) for (let x = .5; x < 13; x += .45)
    plant(k,-1,x,P,z,.43 + .15 * Math.cos(x * 3.73),'grass','site');
  for (let z = -2.2; z < 4.56; z += .44) plant(k,-1,32.87,P,z,.84 + .24 * Math.cos(3.6 * z),'broad','site');

  return {
    kit: k,
    center: new THREE.Vector3(15, 11, 10),
    view: { dist: 61.5, theta: .51, phi: .12, y: 11.5 },
    views: {
      detail: { dist: 26, theta: .33, phi: .074, x: 6.7, y: 13.35, z: 10 },
      entry: { dist: 16.8, theta: 1.47, phi: .046, x: 17.6, y: 3.2, z: 0 },
      aerial: { dist: 73, theta: .88, phi: .76, x: 0, y: 12.9, z: 0 },
    },
    gap: 4.2,
    R: 58,
    labels: [
      { text: 'Concrete core', layer: 'struct', f: 2, pos: [15, lvl(2) + 2.6, CORE.z1] },
      { text: 'Composite steel frame', layer: 'struct', f: 4, pos: [0.5, lvl(4) - 0.4, D - 0.5] },
      { text: 'Bronze sun fins', layer: 'arch', f: 2, pos: [28.5, lvl(2) + 2.3, 21] },
      { text: 'Impact-rated curtain wall', layer: 'arch', f: 3, pos: [7.5, lvl(3) + 1.6, D + 0.3] },
      { text: 'Glazed lobby', layer: 'arch', f: 0, pos: [W + 0.4, G0 + 3.4, 16.5] },
      { text: 'Roof terrace', layer: 'arch', f: N, pos: [24.3, RF + 3.4, 13.0] },
      { text: 'Rooftop air handlers', layer: 'mep', f: N, pos: [6.6, UY + 2.1, 15.5] },
      { text: 'VAV supply loop', layer: 'mep', f: 3, pos: [21, lvl(4) - DUCT, LZ[1]] },
      { text: 'Sprinkler mains', layer: 'mep', f: 1, pos: [24, lvl(2) - SPR, 14.4] },
    ],
  };
}
