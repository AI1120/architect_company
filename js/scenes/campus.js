// 3. Office campus: three office buildings around a landscaped courtyard, a shared parking garage
// (a speed ramp along its east side, solar canopies on the roof deck) and a central plant with
// cooling towers that serves every building. Visitor parking, an entry drive lined with royal palms.
import { H } from '../scene-kit.js';

export default function build(k) {
  const { M } = k;
  // Lawn everywhere except a retention lake across the street, with low sandy banks.
  const LX0 = -96;
  const LX1 = 100;
  const LZ0 = 66;
  const LZ1 = 124;
  k.plane(M.grass, -H, H, -H, LZ0);
  k.plane(M.grass, -H, H, LZ1, H);
  k.plane(M.grass, -H, LX0, LZ0, LZ1);
  k.plane(M.grass, LX1, H, LZ0, LZ1);
  k.water(LX0, LX1, LZ0, LZ1);
  k.ext(M.sand, LX0, LX1, -1.6, -0.22, LZ0, LZ0 + 1.1);
  k.ext(M.sand, LX0, LX1, -1.6, -0.22, LZ1 - 1.1, LZ1);
  k.ext(M.sand, LX0, LX0 + 1.1, -1.6, -0.22, LZ0, LZ1);
  k.ext(M.sand, LX1 - 1.1, LX1, -1.6, -0.22, LZ0, LZ1);
  const FH = 4;

  // ---------- Small helpers ----------
  const pave = (x0, x1, z0, z1, y = 0.06, mat = M.paver) => k.ext(mat, x0, x1, 0, y, z0, z1);
  const curbX = (x0, x1, z) => k.ext(M.curb, x0, x1, 0, 0.15, z - 0.1, z + 0.1);
  const curbZ = (z0, z1, x) => k.ext(M.curb, x - 0.1, x + 0.1, 0, 0.15, z0, z1);
  const bench = (x, z, ry = 0, y = 0.065) => {
    const F = k.face(x, z, ry, y);
    k.box(M.concrete, 0.35, 0.4, 0.45, -0.75, 0.2, 0, F);
    k.box(M.concrete, 0.35, 0.4, 0.45, 0.75, 0.2, 0, F);
    k.box(M.wood, 2.1, 0.08, 0.5, 0, 0.44, 0, F);
  };
  // Cafe table under a square market umbrella, with two chairs.
  const umbrella = (x, z, y = 0.065) => {
    k.ext(M.steel, x - 0.03, x + 0.03, y, y + 2.45, z - 0.03, z + 0.03);
    k.ext(M.white, x - 1.25, x + 1.25, y + 2.2, y + 2.3, z - 1.25, z + 1.25);
    k.ext(M.white, x - 0.7, x + 0.7, y + 2.3, y + 2.45, z - 0.7, z + 0.7);
    k.ext(M.white, x - 0.4, x + 0.4, y + 0.72, y + 0.76, z - 0.4, z + 0.4);
    for (const s of [-1, 1]) k.ext(M.frame, x + s * 0.75 - 0.22, x + s * 0.75 + 0.22, y, y + 0.46, z - 0.22, z + 0.22);
  };

  // ---------- Office buildings ----------
  // Glass or banded facades on a dark core, precast corner piers, a parapet roof with a louvred
  // mechanical screen and a stair overrun, and a lobby canopy on the entrance side.
  const office = (x0, x1, z0, z1, floors, opts, entry) => {
    const top = 0.3 + floors * FH;
    k.ext(M.slab, x0 - 1.5, x1 + 1.5, 0, 0.3, z0 - 1.5, z1 + 1.5);
    k.ext(M.dark, x0 + 0.2, x1 - 0.2, 0.3, top, z0 + 0.2, z1 - 0.2);
    const S = k.sides(x0, x1, z0, z1);
    // Lit or dark a whole floor at a time (dusk), lobby floor always lit.
    const lit = Array.from({ length: floors }, (_, fl) => (fl === 0 || k.rng() < opts.lit ? 0.93 : 0.06));
    for (const f of Object.values(S)) {
      for (let fl = 0; fl < floors; fl++) {
        const y = 0.3 + fl * FH;
        k.curtain(f.F, -f.len / 2 + 0.45, f.len / 2 - 0.45, y, y + FH, { fh: FH, ...opts, lit: lit[fl] });
      }
    }
    k.flatRoof(x0, x1, z0, z1, top, { parapet: 1.1, wall: M.precast });
    for (const [cx, cz] of [[x0, z0], [x0, z1], [x1, z0], [x1, z1]]) k.ext(M.precast, cx - 0.45, cx + 0.45, 0.3, top + 1.25, cz - 0.45, cz + 0.45);
    const cx = (x0 + x1) / 2;
    const cz = (z0 + z1) / 2;
    const w = x1 - x0;
    const d = z1 - z0;
    k.ext(M.louvre, cx - w * 0.2, cx + w * 0.2, top + 0.06, top + 2.6, cz - d * 0.18, cz + d * 0.18);
    k.ext(M.precast, x0 + 1.5, x0 + 5.5, top + 0.06, top + 4.2, cz - 3, cz + 3);
    const E = S[entry[0]].F;
    const ex = entry[1];
    k.box(M.trim, 11, 0.45, 5, ex, 4.55, 2.5, E);
    k.box(M.lamp, 9, 0.03, 0.4, ex, 4.31, 2.6, E);
    for (const s of [-1, 1]) k.box(M.steel, 0.24, 4.35, 0.24, ex + s * 4.8, 2.175, 4.4, E);
    // A double door with sidelights under each entrance canopy.
    for (const sign of [-1, 1]) {
      k.door(E, ex + sign * .74, .3, 1.42, 2.9, M.glassLit);
      for (const dx of [-1, 1]) k.box(M.steel, .08, 3.95, .22, ex + sign * 2.2 + dx * .58, 2.28, .11, E);
    }
    return top;
  };
  // A: west wing, five floors, glass with vertical aluminium fins; lobby on the courtyard.
  office(-54, -32, -50, -10, 5, { slab: 0.85, ms: 1.5, lit: 0.55, fin: 0.5 }, ['right', 0]);
  // B: main building closing the courtyard, six floors of precast bands and ribbon glazing.
  office(-30, 20, -76, -54, 6, { slab: 1.45, slabMat: M.precast, ms: 1.6, lit: 0.5 }, ['front', 0]);
  // C: east wing, four floors, glass with deep sunshades.
  office(22, 42, -46, -14, 4, { slab: 0.9, ms: 1.5, lit: 0.6, eyebrow: 1.1 }, ['left', 0]);
  // Planting beds along the outer faces.
  k.shrubRow(-52.5, -7.6, -33.5, -7.6, 1.5);
  k.shrubRow(-56.4, -48, -56.4, -12, 1.6);
  k.shrubRow(23.5, -11.6, 40.5, -11.6, 1.5);
  k.shrubRow(44.4, -44, 44.4, -16, 1.5);
  k.shrubRow(-28, -51.6, -11, -51.6, 1.5);
  k.shrubRow(1, -51.6, 18, -51.6, 1.5);

  // ---------- Courtyard ----------
  pave(-8, -2, -52.5, 0); // main walk on the axis of building B
  pave(-30.5, 20.5, -32, -28); // cross walk between the lobbies of A and C
  pave(-16, 6, -40, -20, 0.065); // central plaza
  pave(-34, -30.5, -32, -28); // lobby aprons
  // Fountain: a precast basin with a dark reflecting surface and a low centre plinth.
  k.slabHole(M.precast, -9.5, -0.5, -34.5, -25.5, 0.065, 0.5, -9.1, -0.9, -34.1, -25.9);
  k.ext(M.reflect, -9.1, -0.9, 0.065, 0.4, -34.1, -25.9);
  k.ext(M.precast, -5.7, -4.3, 0.4, 1.1, -30.7, -29.3);
  for (const [x, z, ry] of [[-13.2, -23.5, 0], [3.2, -23.5, 0], [-13.2, -36.5, 0], [3.2, -36.5, 0], [-12, -30, Math.PI / 2], [2, -30, Math.PI / 2]]) bench(x, z, ry);
  // Shade trees in the lawn panels, irregular in spacing and size.
  for (const [x, z, s] of [[-24, -46, 1.2], [-18.5, -49.5, 0.9], [-23.5, -38, 0.85], [11, -47, 1.25], [14.5, -40.5, 0.85], [5, -50, 0.8],
    [-23.5, -17.5, 1.15], [-17, -11, 0.9], [-12, -15, 0.75], [9.5, -9.5, 1.05], [2.5, -14, 0.8]]) {
    k.tree(x + k.r(-0.5, 0.5), z + k.r(-0.5, 0.5), s);
  }
  // Palm groups: leaning coconut palms in clusters, royal palms framing the lobby of B.
  for (const [x, z, v, s] of [[-14, -44.5, 2, 1], [-12.3, -47, 3, 1.1], [-16, -47.6, 3, 0.85], [7.5, -19.5, 2, 1.05], [10, -17.8, 3, 0.95],
    [-20.5, -25, 3, 1], [-13, -49, 0, 0.95], [3, -49, 1, 1.05], [16.5, -10, 2, 0.9]]) {
    k.palm(x + k.r(-0.3, 0.3), z + k.r(-0.3, 0.3), s, v);
  }
  k.shrubRow(-9, -19, -9, -1.5, 1.4, 0.8);
  k.shrubRow(-1, -19, -1, -1.5, 1.4, 0.8);
  k.shrubRow(-28, -33, -17, -33, 1.5, 0.8);
  k.shrubRow(7, -27, 19, -27, 1.5, 0.8);
  for (const z of [-48, -42, -16, -10, -4]) {
    k.bollard(-8.4, z);
    k.bollard(-1.6, z);
  }
  // Cafe terrace in front of building C.
  pave(13, 20.5, -26, -17, 0.065);
  for (const [x, z] of [[15, -24.2], [18.5, -22.8], [15.2, -19.6], [18.7, -18.8]]) umbrella(x, z);

  // ---------- Parking garage ----------
  // Five levels at 3.2 m; the speed ramp along the east side rises from the back landing to the front one.
  const gx0 = -62;
  const gx1 = -34;
  const gz0 = 14;
  const gz1 = 46;
  const LH = 3.2;
  const RY = 4 * LH;
  const rx0 = -40.5;
  const rzA = 19;
  const rzB = 41;
  k.ext(M.concrete, gx0, gx1, 0, 0.12, gz0, gz1);
  for (let lv = 1; lv <= 4; lv++) {
    const y = lv * LH;
    k.ext(M.concrete, gx0, rx0, y - 0.35, y, gz0, gz1);
    k.ext(M.concrete, rx0, gx1, y - 0.35, y, gz0, rzA);
    k.ext(M.concrete, rx0, gx1, y - 0.35, y, rzB, gz1);
    k.ext(M.precast, -40.8, -40.55, y, y + 1.0, rzA + 1.5, rzB - 1.5);
    const s = 0.22;
    const sh = 1.1;
    k.ext(M.precast, gx0 - s, gx1, y - 0.35, y + sh, gz1, gz1 + s);
    k.ext(M.precast, gx0 - s, gx1 + s, y - 0.35, y + sh, gz0 - s, gz0);
    k.ext(M.precast, gx0 - s, gx0, y - 0.35, y + sh, gz0, gz1);
    k.ext(M.precast, gx1, gx1 + s, y - 0.35, y + sh, gz0, 39);
  }
  for (let lv = 1; lv <= 3; lv++) {
    for (const z of [22.4, 38]) for (let x = -59.5; x < -42; x += 3.4) k.ext(M.lamp, x, x + 2.2, lv * LH - 0.4, lv * LH - 0.35, z - 0.25, z + 0.25);
  }
  for (const z of [22.4, 38]) for (let x = -59.5; x < -42; x += 3.4) k.ext(M.lamp, x, x + 2.2, 4 * LH - 0.4, 4 * LH - 0.35, z - 0.25, z + 0.25);
  for (let lv = 0; lv < 4; lv++) {
    const ya = lv ? lv * LH : 0.12;
    const yb = (lv + 1) * LH;
    const t = 0.2 / (rzB - rzA);
    k.member(M.concrete, -37.6, ya - 0.18 - (yb - ya) * t, rzA - 0.2, -37.6, yb - 0.18 + (yb - ya) * t, rzB + 0.2, 5.7, 0.35);
  }
  for (const x of [-61.6, -52.75, -44.5, -40.8, -34.4]) {
    for (const z of [14.4, 30.2, 45.6]) k.ext(M.concrete, x - 0.3, x + 0.3, 0, RY, z - 0.3, z + 0.3);
  }
  for (let lv = 0; lv <= 4; lv++) {
    const y = lv ? lv * LH : 0.12;
    const fill = lv === 4 ? 0.55 : 0.85 - lv * 0.06;
    for (const [z0, z1] of [[14.6, 19.6], [25.2, 30.2], [30.2, 35.2], [40.8, 45.8]]) k.stalls(-61, -41.74, z0, z1, fill, y);
  }
  // Solar canopies on the roof deck, tilted toward the sun, on steel posts and beams.
  for (const [za, zb, zm] of [[25.2, 35.2, 30.2], [14.5, 19.9, 17.2]]) {
    k.member(M.pv, -51.4, RY + 4.5, za, -51.4, RY + 3.7, zb, 19.8, 0.12);
    k.ext(M.steel, -61, -41.8, RY + 3.75, RY + 3.98, zm - 0.15, zm + 0.15);
    for (const x of [-58.5, -51.4, -44.3]) k.ext(M.steel, x - 0.12, x + 0.12, RY, RY + 3.8, zm - 0.12, zm + 0.12);
  }
  k.lamp(-59, 38, 0, 6, RY);
  k.lamp(-48, 38, 0, 6, RY);
  k.lamp(-58, 22.4, 0, 6, RY);
  // Glazed stair and elevator tower at the front corner.
  k.ext(M.dark, -33.9, -28.7, 0, 16.4, 39.2, 45.8);
  k.curtain(k.face(-31.25, 46, 0), -2.75, 2.75, 0, 16.4, { fh: 3.2, slab: 0, ms: 1.4, lit: 0.85 });
  k.curtain(k.face(-28.5, 42.5, Math.PI / 2), -3.5, 3.5, 0, 16.4, { fh: 3.2, slab: 0, ms: 1.4, lit: 0.85 });
  k.ext(M.precast, -34, -28.5, 0, 16.4, 39, 39.25);
  k.ext(M.trim, -34.25, -28.25, 16.4, 16.9, 38.75, 46.25);
  k.shrubRow(-61, 47.4, -35, 47.4, 1.4);
  k.shrubRow(-32.8, 16, -32.8, 37.5, 1.5);

  // ---------- Central plant ----------
  // East of building C: chillers, pumps and switchgear behind louvres, three cooling-tower cells on the
  // roof, a generator and a service yard on the drive.
  const px0 = 51;
  const px1 = 67;
  const pz0 = -44;
  const pz1 = -28;
  k.ext(M.concrete, px0 - 3, px1 + 4, 0, 0.05, pz0 - 4, pz1 + 4);
  k.ext(M.precast, px0, px1, 0, 7.2, pz0, pz1);
  k.ext(M.louvre, px0 + 6.5, px1 - 1, 1.4, 6.2, pz1, pz1 + 0.12);
  k.ext(M.louvre, px1, px1 + 0.12, 1.4, 6.2, pz0 + 1, pz1 - 1);
  k.garage(k.face(px0 + 3.5, pz1, 0), 0, 5, 4.4, 0.05);
  k.flatRoof(px0, px1, pz0, pz1, 7.2, { parapet: 0.6, wall: M.precast });
  for (let i = 0; i < 3; i++) {
    const z = pz0 + 1.4 + i * 4.6;
    k.ext(M.louvre, px1 - 8.2, px1 - 1, 7.26, 10.6, z, z + 4);
    k.ext(M.alum, px1 - 7.8, px1 - 1.4, 10.6, 11.2, z + 0.3, z + 3.7);
    k.ext(M.dark, px1 - 6.1, px1 - 3.1, 11.2, 11.9, z + 0.5, z + 3.5);
  }
  k.ext(M.alum, px0 + 1.5, px0 + 6.5, 7.26, 9.0, pz0 + 1.5, pz1 - 1.5);
  k.ext(M.alum, px1 + 1, px1 + 3.4, 0.05, 2.3, pz0 + 1, pz0 + 7);
  k.ext(M.alum, px1 + 1, px1 + 2.8, 0.05, 1.8, pz0 + 9, pz0 + 11);
  k.ext(M.asphalt, 48, 55, 0, 0.03, pz1 + 4, 0);

  // ---------- Drives, parking and the street ----------
  // Front drive along the mouth of the courtyard, from the plant yard to the visitor lot.
  k.ext(M.asphalt, -46, 55, 0, 0.03, 0, 7);
  curbX(-46, -8, -0.1);
  curbX(-2, 48, -0.1);
  curbX(-46, -41.2, 7.1);
  curbX(-34.3, -12.1, 7.1);
  curbX(2.1, 42, 7.1);
  curbX(48, 55, 7.1);
  curbZ(0, 7, -46.1);
  curbZ(0, 7, 55.1);
  k.ext(M.asphalt, -41, -34.5, 0, 0.03, 7, 14); // garage entrance
  // Entry drive from the street with a planted median of royal palms.
  k.ext(M.asphalt, -12, 2, 0, 0.03, 7, 52);
  curbZ(7.2, 49.3, -12.1);
  curbZ(7.2, 49.3, 2.1);
  k.ext(M.curb, -6.6, -3.4, 0, 0.18, 12, 45);
  k.ext(M.grass, -6.4, -3.6, 0.18, 0.2, 12.2, 44.8);
  [14.5, 23, 31.5, 40.5].forEach((z, i) => k.palm(-5 + k.r(-0.2, 0.2), z + k.r(-0.6, 0.6), k.r(0.9, 1.05), i % 2, 0.2));
  for (const z of [18, 34]) {
    k.lamp(-13.2, z, 0, 8);
    k.lamp(3.2, z + 8, Math.PI, 8);
  }
  for (const x of [-40, -26, 14, 34]) k.lamp(x, -1.2, -Math.PI / 2, 8);
  // Visitor lot with a planted island.
  k.ext(M.asphalt, 16, 54, 0, 0.03, 14, 44);
  k.ext(M.asphalt, 42, 48, 0, 0.03, 7, 14);
  curbX(16, 42, 13.9);
  curbX(48, 54.2, 13.9);
  curbX(16, 54.2, 44.1);
  curbZ(14, 44, 15.9);
  curbZ(14, 44, 54.1);
  k.stalls(18, 52, 14.4, 19.4, 0.7);
  k.stalls(18, 52, 25.6, 30.6, 0.75);
  k.stalls(18, 52, 32.6, 37.6, 0.6);
  k.ext(M.curb, 18, 52, 0, 0.15, 30.6, 32.6);
  k.ext(M.grass, 18.2, 51.8, 0.15, 0.17, 30.8, 32.4);
  for (const [x, s] of [[23.5, 0.8], [35, 0.7], [46.5, 0.85]]) k.tree(x + k.r(-0.5, 0.5), 31.6, s, 0.17);
  k.lamp(29, 31.6, 0, 9, 0.17);
  k.lamp(41, 31.6, Math.PI, 9, 0.17);
  k.shrubRow(17, 45.5, 53, 45.5, 1.5);
  // Front lawns: a monument sign, shade trees, palm clusters; a walk from the garage tower to the courtyard.
  k.ext(M.precast, -27, -19, 0, 1.6, 45.4, 46.2);
  k.ext(M.dark, -26.2, -19.8, 0.5, 1.2, 46.2, 46.25);
  k.shrubRow(-28, 47.4, -18, 47.4, 0.9, 0.7);
  pave(-31.5, -29.3, 7.2, 39);
  for (const [x, z, s] of [[-21, 21, 1.2], [-17.5, 35, 0.85], [-25, 30, 0.75], [8, 21, 1.1], [10, 36, 0.8]]) k.tree(x + k.r(-0.5, 0.5), z + k.r(-0.5, 0.5), s);
  for (const [x, z, v] of [[-24, 13, 2], [-22.4, 11.4, 3], [6, 12, 3], [12.5, 28, 2], [56, 46, 2], [58, 44, 3]]) k.palm(x, z, k.r(0.85, 1.1), v);
  for (const x of [-16, 7, 21, 37, 51]) k.palm(x + k.r(-1.5, 1.5), 47.6, k.r(0.9, 1.05), k.rng() < 0.5 ? 0 : 1);
  k.roadX(52, 61, { gaps: [[-12, 2]] });
  // Lakeside: a few palms and shade trees on the banks, a jet fountain in the middle.
  for (const [x, z, v] of [[-70, 64.6, 2], [-67.5, 65.2, 3], [24, 64.8, 3], [70, 64.6, 2], [73, 65.2, 3], [-30, 127, 2], [40, 126.5, 3]]) k.palm(x, z, k.r(0.9, 1.1), v);
  for (const [x, z, sc] of [[-48, 64.8, 0.9], [-6, 64.8, 0.8], [48, 64.8, 1.0], [-80, 128, 1.2], [8, 129, 1.1], [80, 128, 1.0]]) k.tree(x, z, sc);
  // Aerating fountain: a faint, translucent spray rather than solid jets.
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    k.member(M.railGlass, 4, -0.75, 95, 4 + Math.cos(a) * 2.2, 1.6, 95 + Math.sin(a) * 2.2, 0.12, 0.12);
  }
  k.ext(M.railGlass, 3.9, 4.1, -0.75, 3.4, 94.9, 95.1);
  for (const [x, z, ry] of [[-74, 54.3, Math.PI], [28, 54.3, Math.PI], [96, 54.3, Math.PI], [-36, 58.7, 0], [-3, 58.7, 0], [66, 58.7, 0], [-9.3, 40, -Math.PI / 2], [-0.7, 24, Math.PI / 2]]) k.car(x, z, ry);

  // ---------- Context ----------
  // Low neighbouring offices half hidden in tree canopy; clumps of trees with gaps, thinning out with distance.
  for (const [x0, x1, z0, z1, n, w] of [[118, 150, -150, -124, 3, M.stuccoGrey], [-176, -140, -150, -126, 2, M.stucco], [-40, -4, -190, -166, 3, M.precast],
    [170, 196, -40, -14, 2, M.stuccoCream]]) {
    k.ctxBlock(x0, x1, z0, z1, n, 3.8, w);
  }
  const built = (x, z) => (x > -102 && x < 82 && z > -96 && z < 66) || (z > 44 && z < 70) || (x > LX0 - 6 && x < LX1 + 6 && z > LZ0 - 6 && z < LZ1 + 6)
    || (z > 60 && Math.abs((x + 8) * 0.878 - (z + 14) * 0.479) < 80)
    || (x > 112 && x < 156 && z > -156 && z < -118) || (x > -182 && x < -134 && z > -156 && z < -120)
    || (x > -46 && x < 2 && z > -196 && z < -160) || (x > 164 && x < 202 && z > -46 && z < -8);
  for (let i = 0; i < 150; i++) {
    const cx = k.r(-380, 380);
    const cz = k.r(-420, 160);
    if (built(cx, cz) || Math.hypot(cx, cz) < 105) continue;
    const m = 2 + Math.floor(k.r(0, 6));
    for (let j = 0; j < m; j++) {
      const x = cx + k.r(-10, 10);
      const z = cz + k.r(-8, 8);
      if (!built(x, z)) k.tree(x, z, k.r(0.95, 1.6), 0, Math.hypot(x, z) > 170);
    }
  }
  k.context({ n: 140, rMin: 95, rMax: 300, palms: 0.35, avoid: built });
  return { view: { target: [-6, 7, -14], dist: 172, theta: 0.51, phi: 0.27 }, R: 96 };
}
