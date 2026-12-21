// 2. Single-family homes: a street of three South Florida houses on concrete-block or wood-frame walls,
// each with impact windows and its air-conditioning condenser on a pad: a Mediterranean two-story with
// barrel tile, a modern two-story with flat roofs and a cantilevered upper floor, and a two-story
// coastal house with a standing-seam metal roof over a full-width veranda.
export default function build(k) {
  const { M } = k;
  // The street runs along a canal: a grass bank and a seawall across the road, more homes on the far bank.
  const shore = 31;
  k.site({ shore });
  k.plane(M.grass, -1400, 1400, 128, 1400, 0);
  k.ext(M.concrete, -1400, 1400, -2.4, 0.3, 127.4, 128);
  const drives = [[-20.2, -13.3], [2.6, 8.8], [11.8, 15.2]];
  k.roadX(15, 22, { walk: 1.8, center: null, gaps: drives });
  for (const [a, b] of drives) k.ext(M.slab, a, b, 0, 0.1, 13, 15);

  // Small things every lot has: a condenser on its pad, a mailbox at the curb.
  const condenser = (x, z) => {
    k.ext(M.slab, x - 0.6, x + 0.6, 0, 0.1, z - 0.6, z + 0.6);
    k.ext(M.alum, x - 0.45, x + 0.45, 0.1, 0.95, z - 0.45, z + 0.45);
    k.ext(M.dark, x - 0.38, x + 0.38, 0.95, 0.99, z - 0.38, z + 0.38);
  };
  // Wall lights beside doors and garages, and low path lights (they glow at dusk).
  const sconce = (F, x, y) => k.box(M.lamp, 0.16, 0.3, 0.14, x, y, 0.07, F);
  const pathLight = (x, z) => {
    k.ext(M.steel, x - 0.05, x + 0.05, 0, 0.55, z - 0.05, z + 0.05);
    k.ext(M.lamp, x - 0.09, x + 0.09, 0.55, 0.68, z - 0.09, z + 0.09);
  };
  const mailbox = (x, z) => {
    k.ext(M.white, x - 0.05, x + 0.05, 0, 1.05, z - 0.05, z + 0.05);
    k.ext(M.dark, x - 0.16, x + 0.16, 1.0, 1.24, z - 0.26, z + 0.22);
  };

  // ---------- House A: two-story Mediterranean, CMU and stucco, barrel tile ----------
  const ax = 5; // shift of the whole house along the street
  k.ext(M.stuccoCream, -38 + ax, -25.2 + ax, 0, 6.6, -11, 1);
  k.ext(M.trim, -38.08 + ax, -25.12 + ax, 3.3, 3.5, -11.08, 1.08);
  k.ext(M.stuccoGrey, -38.05 + ax, -25.15 + ax, 0, 0.35, -11.05, 1.05);
  let F = k.face(-31.6 + ax, 1, 0);
  for (const x of [-4.6, -2]) k.win(F, x, 1.0, 1.5, 2.0, { lit: 0.6, transom: 1 });
  for (const x of [-4.6, -2, 1.4, 4.4]) k.win(F, x, 4.2, 1.3, 1.7, { lit: 0.5 });
  k.door(F, 2.2, 0.35, 1.9, 2.5);
  for (const x of [0.95, 3.45]) sconce(F, x, 2.25);
  for (const x of [-30.7, -28.1]) k.ext(M.trim, x - 0.2 + ax, x + 0.2 + ax, 0.35, 3.1, 2.5, 2.9);
  k.ext(M.paver, -31.2 + ax, -27.6 + ax, 0, 0.35, 1, 3.3);
  k.hip(M.roofTile, -29.4 + ax, 3.1, 2.1, 4.2, 2.6, 0.42);
  F = k.face(-38 + ax, -5, -Math.PI / 2);
  for (const x of [-3, 2]) {
    k.win(F, x, 1.0, 1.3, 1.9, { lit: 0.5 });
    k.win(F, x, 4.2, 1.3, 1.7, { lit: 0.5 });
  }
  F = k.face(-31.6 + ax, -11, Math.PI);
  k.win(F, -1.2, 0.4, 4.4, 2.5, { cols: 3, lit: 0.7 });
  k.win(F, 4.2, 1.0, 1.3, 1.9);
  for (const x of [-4, -0.8, 2.6]) k.win(F, x, 4.2, 1.3, 1.7);
  k.hip(M.roofTile, -31.6 + ax, 6.6, -5, 14.2, 13.4, 0.42);
  // Garage wing.
  k.ext(M.stuccoCream, -25.2 + ax, -18.4 + ax, 0, 3.5, -9, 2.4);
  k.ext(M.stuccoGrey, -25.15 + ax, -18.35 + ax, 0, 0.3, -8.95, 2.45);
  k.garage(k.face(-21.8 + ax, 2.4, 0), 0, 5.0);
  for (const x of [-2.95, 2.95]) sconce(k.face(-21.8 + ax, 2.4, 0), x, 2.0);
  for (const z of [4.6, 7.8]) pathLight(-25.3 + ax, z);
  k.win(k.face(-18.4 + ax, -3.3, Math.PI / 2), 0, 1.0, 1.3, 1.6, { lit: 0.3 });
  k.hip(M.roofTile, -21.8 + ax, 3.5, -3.3, 7.8, 12.4, 0.42);
  // Pool deck behind.
  k.slabHole(M.paver, -38 + ax, -19 + ax, -22, -11, 0, 0.3, -35 + ax, -27 + ax, -20, -15.5);
  k.pool(-35 + ax, -27 + ax, -20, -15.5, 0.3);
  for (const x of [-34, -32.6, -31.2]) k.box(M.white, 0.7, 0.3, 1.9, x + ax, 0.45, -13.2);
  // Paver drive and walk, planting.
  k.ext(M.paver, -24.6 + ax, -18.9 + ax, 0, 0.06, 2.4, 13);
  k.ext(M.paver, -29.9 + ax, -28.3 + ax, 0, 0.06, 3.3, 9);
  k.ext(M.paver, -28.3 + ax, -24.6 + ax, 0, 0.06, 7.4, 9);
  k.shrubRow(-37.4 + ax, 1.9, -31.6 + ax, 1.9, 1.1);
  k.shrubRow(-27.2 + ax, 1.9, -25.6 + ax, 1.9, 1.1);
  k.shrubRow(-37.2 + ax, 3.2, -37.2 + ax, 10.5, 1.4, 0.9);
  k.palm(-35.4 + ax, 5.6, 1.0, 0);
  k.palm(-33.4 + ax, 8.4, 0.86, 1);
  k.tree(-31 + ax, -22.5, 1.2);
  condenser(-38.9 + ax, -7.5);
  mailbox(-20.9, 12.5);
  k.car(-21.75 + ax, 7.2, Math.PI / 2);

  // ---------- House B: modern two-story, upper floor cantilevered over the entry and drive ----------
  k.ext(M.stucco, -8, 8, 0, 3.6, -12, 0.5);
  k.ext(M.stucco, -8, 10, 3.6, 7.0, -13, 2.6);
  k.ext(M.trim, -8.5, 10.5, 7.0, 7.3, -13.5, 3.1);
  k.ext(M.roofFlat, -8.3, 10.3, 7.3, 7.34, -13.3, 2.9);
  // Rooftop solar array and a hatch.
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 7; c++) k.ext(M.pv, -6.2 + c * 1.75, -6.2 + c * 1.75 + 1.66, 7.36, 7.42, -10.6 + r * 2.4, -10.6 + r * 2.4 + 1.0 * 2.05);
  }
  k.ext(M.alum, 6.6, 7.6, 7.34, 7.7, -3.2, -2.2);
  k.ext(M.wood, -8, 10, 3.5, 3.6, 0.5, 2.6);
  k.ext(M.wood, 8, 10, 3.5, 3.6, -13, 0.5);
  k.ext(M.steel, 9.7, 9.9, 0, 3.5, 2.3, 2.5);
  F = k.face(0, 0.5, 0);
  k.garage(F, 5.1, 4.8, 2.5);
  for (const x of [2.35, 7.8]) sconce(F, x, 2.1);
  for (const z of [4.2, 7.6, 11]) pathLight(-1.95, z);
  k.win(F, -0.8, 0.06, 1.1, 2.8, { surround: null, lit: 0.8 });
  k.win(F, -5, 0.4, 4.2, 2.6, { surround: null, cols: 3, lit: 0.7 });
  F = k.face(1, 2.6, 0);
  k.win(F, -4.2, 4.1, 8.6, 2.3, { surround: null, cols: 5, lit: 0.6 });
  k.ext(M.wood, 1.6, 10, 3.6, 7.0, 2.6, 2.7);
  k.win(k.face(1, 2.7, 0), 6.6, 4.1, 0.7, 2.3, { surround: null, lit: 0.5 });
  for (let i = 0; i < 12; i++) k.box(M.wood, .085, 2.92, .34, 1.94 + i * .34, 5.27, 2.88);
  k.spill(-.86, .094, 1.7, 3.8, 4.2);
  F = k.face(10, -5.2, Math.PI / 2);
  for (const x of [-3.4, 3.6]) k.win(F, x, 4.3, 2.4, 1.8, { surround: null, cols: 2 });
  F = k.face(8, -5.75, Math.PI / 2);
  k.win(F, 0.6, 0.9, 1.6, 1.8, { surround: null });
  F = k.face(-8, -5.75, -Math.PI / 2);
  for (const x of [-3, 2.5]) {
    k.win(F, x, 0.9, 1.6, 1.8, { surround: null });
    k.win(F, x, 4.3, 1.6, 1.8, { surround: null });
  }
  k.win(k.face(0, -12, Math.PI), -1.5, 0.06, 9, 2.7, { surround: null, cols: 4, lit: 0.7 });
  k.win(k.face(1, -13, Math.PI), 0, 4.1, 6, 2.2, { surround: null, cols: 3 });
  k.slabHole(M.slab, -9, 9, -23, -12, 0, 0.2, -6, 4, -21, -16.5);
  k.pool(-6, 4, -21, -16.5, 0.2);
  // Concrete drive, stepping-stone walk, a low entry-court wall with planting behind it.
  k.ext(M.slab, 2.6, 8.8, 0, 0.06, 0.5, 13);
  for (let z = 1.4; z < 12.6; z += 1.1) k.ext(M.slab, -1.5, -0.2, 0, 0.07, z, z + 0.6);
  k.ext(M.stucco, -7.8, -2.4, 0, 1.0, 5.0, 5.3);
  k.ext(M.trim, -7.84, -2.36, 1.0, 1.06, 4.96, 5.34);
  k.ext(M.stucco, -7.8, -7.5, 0, 1.0, 0.5, 5.0);
  k.ext(M.sand, -7.5, -2.4, 0, 0.05, 0.5, 5.0);
  k.shrubRow(-7, 1.3, -2.6, 1.3, 1.0, 0.75);
  k.shrubRow(-7, 4.3, -3.2, 4.3, 1.1, 0.6);
  k.palm(-9.2, 9.4, 0.95, 2);
  k.palm(11.4, -15.5, 1, 2);
  condenser(-8.9, -8.5);
  mailbox(1.9, 12.5);
  k.car(5.7, 7.4, Math.PI / 2);

  // ---------- House C: two-story coastal, wood frame, metal roof over a full-width veranda ----------
  const C0 = 16.4;
  const C1 = 34.4;
  const cm = (C0 + C1) / 2;
  k.ext(M.stucco, C0, C1, 0, 6.3, -9, 1.5);
  k.ext(M.stuccoGrey, C0 - 0.05, C1 + 0.05, 0, 0.45, -9.05, 1.55);
  k.ext(M.trim, C0 - 0.06, C1 + 0.06, 3.15, 3.3, -9.06, 1.56);
  // Veranda: raised deck, upper balcony, two-story posts, rails; the main roof runs out over it.
  k.ext(M.deck, C0, C1, 0, 0.45, 1.55, 4.6);
  k.ext(M.trim, C0, C1, 3.15, 3.4, 1.5, 4.6);
  for (let i = 0; i <= 4; i++) {
    const x = lerp(C0 + 0.2, C1 - 0.2, i / 4);
    k.ext(M.trim, x - 0.14, x + 0.14, 0.45, 6.1, 4.18, 4.46);
  }
  const rail = (x0, x1, y) => {
    k.ext(M.trim, x0, x1, y + 0.9, y + 0.98, 4.26, 4.38);
    k.ext(M.trim, x0, x1, y + 0.08, y + 0.14, 4.28, 4.36);
    for (let x = x0 + 0.15; x < x1; x += 0.22) k.ext(M.trim, x - 0.025, x + 0.025, y + 0.14, y + 0.9, 4.29, 4.35);
  };
  for (let i = 0; i < 4; i++) {
    const a = lerp(C0 + 0.2, C1 - 0.2, i / 4) + 0.14;
    const b = lerp(C0 + 0.2, C1 - 0.2, (i + 1) / 4) - 0.14;
    rail(a, b, 3.4);
    if (i !== 2) rail(a, b, 0.45);
  }
  for (let j = 1; j <= 2; j++) k.ext(M.deck, cm + 0.9, cm + 3.5, 0, 0.45 - j * 0.15, 4.6, 4.6 + j * 0.32);
  k.hip(M.roofMetal, (C0 + C1) / 2, 6.3, -2.25, C1 - C0 + 1.6, 15.1, 0.3);
  F = k.face((C0 + C1) / 2, 1.5, 0);
  k.door(F, 2.2, 0.45, 1.0, 2.4, M.white);
  for (const x of [1.4, 3.0]) sconce(F, x, 2.45);
  for (const z of [7.4, 10.6]) pathLight(cm + 0.75, z);
  for (const x of [-6.8, -3.4, 0.2, 6.9]) k.win(F, x, 0.75, 1.3, 2.1, { surround: M.white, lit: 0.55 });
  for (const x of [-6.8, -3.4, 0.2, 3.5, 6.9]) {
    k.win(F, x, 3.85, 1.2, 1.9, { surround: M.white, lit: 0.45 });
    for (const s of [-1, 1]) k.box(M.awning, 0.5, 1.95, 0.06, x + s * 1.03, 3.85 + 0.97, 0.05, F);
  }
  F = k.face(C1, -3.75, Math.PI / 2);
  for (const x of [-3.2, 2.2]) {
    k.win(F, x, 0.95, 1.3, 1.8, { surround: M.white });
    k.win(F, x, 3.85, 1.2, 1.7, { surround: M.white });
    for (const s of [-1, 1]) k.box(M.awning, 0.5, 1.75, 0.06, x + s * 1.03, 3.85 + 0.87, 0.05, F);
  }
  F = k.face(C0, -3.75, -Math.PI / 2);
  for (const x of [-2.5, 2.5]) k.win(F, x, 3.85, 1.2, 1.7, { surround: M.white });
  F = k.face((C0 + C1) / 2, -9, Math.PI);
  for (const x of [-6, -2, 3, 7]) k.win(F, x, 1.0, 1.4, 1.8);
  // Side drive to a garage at the back, shell walk, planting.
  k.ext(M.slab, 11.8, 15.2, 0, 0.06, -14, 13);
  k.ext(M.stucco, 11.6, 18.2, 0, 3.0, -20, -14);
  k.garage(k.face(14.9, -14, 0), 0, 5.2, 2.3);
  k.hip(M.roofMetal, 14.9, 3.0, -17, 7.4, 6.8, 0.3);
  k.ext(M.paver, cm + 1.05, cm + 3.35, 0, 0.06, 5.24, 13);
  k.ext(M.slab, 11.8, 17.8, 0, 0.061, -14, -10.5);
  k.shrubRow(C0 + 0.6, 5.3, cm + 0.2, 5.3, 1.15, 0.8);
  k.shrubRow(cm + 4.2, 5.3, C1 - 0.4, 5.3, 1.15, 0.8);
  k.tree(C1 + 3.6, 10.6, 1.1);
  k.palm(C0 + 0.9, 10.6, 0.92, 3);
  k.palm(C1 + 2.2, -11, 1, 0);
  condenser(C1 + 0.9, -6.2);
  mailbox(15.7, 12.5);
  k.car(13.5, 3.6, -Math.PI / 2 + 0.02);

  // ---------- Lot lines, street, neighbours across the street, the wider neighbourhood ----------
  k.ext(M.hedge, -11.0, -10.3, 0, 1.8, -26, -1);
  k.ext(M.hedge, 10.6, 11.2, 0, 1.8, -26, -1);
  k.ext(M.hedge, 38.6, 39.3, 0, 1.8, -26, -2);
  // Mature trees along the back lot line screen the next street.
  for (const [x, z, s] of [[-30, -29.5, 1.35], [-14, -31, 1.2], [4, -30, 1.4], [22, -31.5, 1.25], [36, -29.5, 1.3]]) k.tree(x, z, s);
  for (const [x, z, s, v] of [[-22, -30, 1.05, 0], [13, -29.4, 0.95, 1], [28, -30.6, 1.1, 0]]) k.palm(x, z, s, v);
  k.ext(M.hedge, -46, 46, 0, 2.0, -27, -26.2);
  k.car(-6, 16.1, Math.PI);
  k.car(31, 20.9, 0.01);
  // Bins out by the curb for collection day.
  for (const [x, m] of [[6.2, M.awning], [7.0, M.dark]]) {
    k.ext(m, x - 0.32, x + 0.32, 0, 1.05, 12.2, 12.85);
    k.ext(m, x - 0.35, x + 0.35, 1.05, 1.1, 12.15, 12.9);
  }
  for (const [x, z, ry] of [[-10.6, 13.4, -Math.PI / 2], [39.6, 13.4, -Math.PI / 2], [-44, 23.6, Math.PI / 2], [52, 23.6, Math.PI / 2]]) k.lamp(x, z, ry, 7.5);
  // Canal bank: sea grape and a few coconut palms, kept clear of the view of the houses.
  for (const [x, z] of [[-22, 27.5], [3, 28.2], [28, 27.4], [52, 28]]) for (let j = 0; j < 3; j++) k.shrub(x + k.r(-1.5, 1.5), z + k.r(-0.8, 0.8), k.r(0.9, 1.3));
  for (const [x, z, s, v] of [[-30, 28.4, 1.0, 2], [-33, 26.6, 0.85, 3], [58, 27.6, 0.95, 2], [61, 28.8, 0.8, 3], [-70, 27.8, 1.05, 2], [92, 27.2, 0.9, 3]]) k.palm(x, z, s, v);
  // Homes on the far bank, backs to the water, with boats at their seawall.
  for (let i = 0; i < 13; i++) {
    const x = -156 + i * 26 + k.r(-2, 2);
    k.ctxHouse(x, 142, Math.PI, k.r(13, 16), k.r(10, 12), 3.4, k.rng() < 0.65 ? M.roofTile : M.roofMetal, k.rng() < 0.6 ? M.stucco : M.stuccoCream);
    if (i % 3 === 1) k.boat(x + 3, 124.6, Math.PI);
    if (i % 2 === 0) k.palm(x + k.r(-9, 9), 132 + k.r(0, 3), k.r(0.85, 1.1), 2 + (i % 4 === 0 ? 1 : 0));
  }
  for (let i = 0; i < 42; i++) {
    const row = Math.floor(i / 14);
    const x = -210 + (i % 14) * 32 + k.r(-3, 3);
    const z = [-62, -98, -134][row];
    if (Math.abs(x) < 52 && z > -70) continue;
    k.ctxHouse(x, z, row % 2 ? 0 : Math.PI, k.r(12, 16), k.r(9, 12), 3.4, k.rng() < 0.7 ? M.roofTile : M.roofMetal, k.rng() < 0.6 ? M.stucco : M.stuccoCream);
  }
  k.context({ n: 220, rMin: 50, rMax: 260, palms: 0.3, avoid: (x, z) => (Math.abs(x) < 50 && z > -30) || z > 10 && z < 150 });
  k.context({ n: 60, rMin: 150, rMax: 320, palms: 0.3, avoid: (x, z) => z < 150 });
  return { view: { target: [4, 3.4, -1], dist: 71, theta: 0.37, phi: 0.11 }, R: 64 };
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}
