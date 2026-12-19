// 4. Mixed-use apartments on a main street: four shops at street level, a screened parking level on the
// concrete podium, five floors of apartments where every unit has its own balcony, and a roof with a
// pool deck and one condensing unit per apartment. Street trees, parked cars, a cafe and passers-by.
import { H } from '../scene-kit.js';

export default function build(k) {
  const { M } = k;
  k.site();
  const x0 = -32;
  const x1 = 32;
  const zb = -14; // back of the building
  const zf = 8; // shopfront line on the street
  const AZ = 6; // apartment front wall; balconies project to zf
  const AY = 9.0; // first apartment floor (top of the podium)
  const FH = 3.2;
  const NF = 5;
  const TOP = AY + NF * FH;
  const SX0 = 38; // side street
  const SX1 = 48;

  // ---------- Helpers ----------
  const umbrella = (x, z, y = 0.14, top = M.white) => {
    k.ext(M.steel, x - 0.03, x + 0.03, y, y + 2.45, z - 0.03, z + 0.03);
    k.ext(top, x - 1.25, x + 1.25, y + 2.2, y + 2.3, z - 1.25, z + 1.25);
    k.ext(top, x - 0.7, x + 0.7, y + 2.3, y + 2.45, z - 0.7, z + 0.7);
    k.ext(M.white, x - 0.4, x + 0.4, y + 0.72, y + 0.76, z - 0.4, z + 0.4);
    for (const s of [-1, 1]) k.ext(M.frame, x + s * 0.75 - 0.22, x + s * 0.75 + 0.22, y, y + 0.46, z - 0.22, z + 0.22);
  };
  const SHIRT = [M.white, M.awning, M.carTail, M.yellow, M.stuccoDark, M.paint, M.wood, M.white, M.dark];
  const LEGS = [M.dark, M.frame, M.awning, M.stuccoGrey];
  const SKIN = [M.timber, M.doorWood, M.wood, M.timber];
  const pick = (a) => a[Math.floor(k.rng() * a.length)];
  const person = (x, z, y = 0.14) => {
    const F = k.face(x, z, k.r(0, 6.283), y);
    const s = k.r(0.92, 1.06);
    k.box(pick(LEGS), 0.34 * s, 0.84 * s, 0.22, 0, 0.42 * s, 0, F);
    k.box(pick(SHIRT), 0.46 * s, 0.62 * s, 0.27, 0, 1.15 * s, 0, F);
    k.box(pick(SKIN), 0.19, 0.24, 0.21, 0, 1.6 * s, 0, F);
  };
  // Row of letter-sized light blocks on a sign band: reads as lettering, glows at dusk.
  const sign = (xc, y, z, len) => {
    let x = xc - len / 2;
    while (x < xc + len / 2 - 0.2) {
      const w = k.r(0.22, 0.42);
      k.ext(M.lamp, x, x + w, y, y + 0.5, z, z + 0.08);
      x += w + k.r(0.1, 0.16) + (k.rng() < 0.15 ? 0.35 : 0);
    }
  };

  // ---------- Ground floor: four shops ----------
  k.ext(M.dark, x0 + 0.25, x1 - 0.25, 0, 5.4, zb + 0.25, zf - 0.25);
  const front = k.face(0, zf, 0);
  const shops = [[-32, -16], [-16, 0], [0, 16], [16, 32]];
  shops.forEach(([a, b], i) => {
    const xc = (a + b) / 2;
    k.curtain(front, a + 0.5, b - 0.5, 0.15, 4.1, { fh: 3.95, slab: 0.45, slabMat: M.stuccoDark, ms: 2.45, lit: 0.95, glass: 'glass' });
    k.ext(M.dark, xc - 6.2, xc + 2.2, 4.38, 5.12, zf + 0.2, zf + 0.26);
    sign(xc - 2, 4.5, zf + 0.26, 7);
    if (i === 1) {
      // Steel canopy with downlights.
      k.ext(M.frame, a + 1, b - 1, 3.92, 4.08, zf + 0.25, zf + 2.4);
      k.ext(M.lamp, a + 1.6, b - 1.6, 3.89, 3.92, zf + 1.1, zf + 1.4);
    } else if (i === 2) {
      // Timber canopy.
      k.ext(M.wood, a + 1, b - 1, 3.88, 4.1, zf + 0.25, zf + 2.2);
    } else {
      // Sloped fabric awning with a valance.
      k.member(M.awning, xc, 3.95, zf + 0.25, xc, 3.25, zf + 2.0, 13.6, 0.07);
      k.ext(M.awning, xc - 6.8, xc + 6.8, 3.0, 3.25, zf + 1.97, zf + 2.03);
    }
  });
  for (const p of [-32, -16, 0, 16, 32]) k.ext(M.stuccoDark, Math.max(x0, p - 0.5), Math.min(x1, p + 0.5), 0, 4.1, zf - 0.4, zf + 0.25);
  k.ext(M.stuccoDark, x0, x1, 4.1, 5.4, zf - 0.4, zf + 0.2);
  // The corner shop wraps onto the side street; behind it, the parking entrance and a service door.
  const base = k.sides(x0, x1, zb, zf);
  k.curtain(base.right.F, -10.4, -3, 0.15, 4.1, { fh: 3.95, slab: 0.45, slabMat: M.stuccoDark, ms: 2.3, lit: 0.9, glass: 'glass' });
  k.ext(M.stuccoDark, x1 - 0.3, x1, 0, 4.1, zb, -11);
  k.ext(M.stuccoDark, x1 - 0.3, x1, 0, 4.1, -4.6, -0.6);
  k.ext(M.stuccoDark, x1 - 0.4, x1 + 0.2, 0, 4.1, -0.6, 0);
  k.ext(M.stuccoDark, x1 - 0.4, x1 + 0.2, 4.1, 5.4, zb, zf - 0.4);
  k.ext(M.lamp, x1 + 0.2, x1 + 0.26, 4.3, 4.7, -10.4, -5.2);
  k.door(base.right.F, -0.5, 0, 1.0, 2.3, M.steel);
  k.ext(M.stuccoDark, x0 - 0.2, x0 + 0.3, 0, 5.4, zb, zf - 0.4);
  k.ext(M.stuccoDark, x0, x1, 0, 5.4, zb - 0.2, zb + 0.3);

  // ---------- Parking level on the podium, screened ----------
  k.ext(M.concrete, x0, x1, 5.4, AY, zb, zf - 0.3);
  k.ext(M.precast, x0 - 0.15, x1 + 0.15, 5.4, 5.9, zf - 0.3, zf + 0.15);
  k.ext(M.precast, x0 - 0.15, x1 + 0.15, 8.5, AY, zf - 0.3, zf + 0.15);
  for (let x = x0; x <= x1 + 0.01; x += 6.4) k.ext(M.precast, Math.max(x0 - 0.15, x - 0.3), Math.min(x1 + 0.15, x + 0.3), 5.9, 8.5, zf - 0.3, zf + 0.15);
  k.ext(M.louvre, x0, x1, 5.9, 8.5, zf - 0.24, zf - 0.12);
  k.ext(M.precast, x1 - 0.3, x1 + 0.15, 5.4, AY, zb, zf - 0.3);
  k.ext(M.louvre, x1 + 0.15, x1 + 0.27, 5.9, 8.5, zb + 1, zf - 1.2);
  k.ext(M.precast, x0 - 0.15, x0 + 0.3, 5.4, AY, zb, zf - 0.3);

  // ---------- Apartments ----------
  // White stucco, the end pairs of bays in cream. Balconies pair up across projecting party walls.
  k.ext(M.stuccoCream, x0, -19.2, AY, TOP, zb, AZ);
  k.ext(M.stucco, -19.2, 19.2, AY, TOP, zb, AZ);
  k.ext(M.stuccoCream, 19.2, x1, AY, TOP, zb, AZ);
  const F = k.face(0, AZ, 0);
  for (let i = 0; i < 10; i++) {
    const bs = x0 + 6.4 * i;
    const right = i % 2 === 0;
    const bx0 = right ? bs + 6.4 - 0.15 - 3.9 : bs + 0.15;
    const bx1 = bx0 + 3.9;
    const wx = right ? bs + 1.35 : bs + 6.4 - 1.35;
    for (let f = 0; f < NF; f++) {
      const y = AY + f * FH;
      k.ext(M.trim, bx0, bx1, y - 0.1, y + 0.12, AZ, 7.85);
      k.railGlass(bx0 + 0.05, bx1 - 0.05, 7.76, 7.82, y + 0.12);
      if (right) k.railGlass(bx0 + 0.03, bx0 + 0.09, AZ, 7.76, y + 0.12);
      else k.railGlass(bx1 - 0.09, bx1 - 0.03, AZ, 7.76, y + 0.12);
      k.win(F, (bx0 + bx1) / 2, y + 0.12, 3.0, 2.45, { surround: null, cols: 2, lit: 0.5 });
      k.win(F, wx, y + 0.95, 1.5, 1.55, { lit: 0.4 });
      if (k.rng() < 0.35) k.shrub(right ? bx0 + 0.45 : bx1 - 0.45, 7.4, k.r(0.35, 0.5), y + 0.12);
      if (k.rng() < 0.25) k.ext(M.wood, bx0 + 1.2, bx1 - 1.2, y + 0.12, y + 0.55, 6.9, 7.4);
    }
  }
  for (let j = 1; j < 10; j++) {
    const xb = x0 + 6.4 * j;
    if (j % 2) k.ext(M.stuccoGrey, xb - 0.15, xb + 0.15, AY, TOP + 1.1, AZ, 7.95);
    else k.ext(M.stuccoGrey, xb - 0.2, xb + 0.2, AY, TOP, AZ, AZ + 0.12);
  }
  // Side and back elevations; corner balconies on the side street.
  const s = k.sides(x0, x1, zb, AZ);
  for (let fl = 0; fl < NF; fl++) {
    const y = AY + fl * FH;
    for (const x of [-1, 3.5, 7.5]) k.win(s.right.F, x, y + 0.95, 1.5, 1.55, { lit: 0.4 });
    for (const x of [-6, -1.5, 3.5, 7.5]) k.win(s.left.F, x, y + 0.95, 1.5, 1.55, { surround: null });
    for (let i = 0; i < 16; i++) k.win(s.back.F, -30 + i * 4, y + 0.95, 1.3, 1.6, { surround: null });
    k.ext(M.trim, x1, x1 + 1.85, y - 0.1, y + 0.12, 0.4, 5.6);
    k.railGlass(x1 + 1.76, x1 + 1.82, 0.45, 5.55, y + 0.12);
    k.railGlass(x1, x1 + 1.76, 0.42, 0.48, y + 0.12);
    k.win(s.right.F, -7.8, y + 0.12, 3.0, 2.45, { surround: null, cols: 2, lit: 0.5 });
  }
  // Roof: parapet, a projecting cornice over the balconies, pool deck, pergola, condensing units.
  k.flatRoof(x0, x1, zb, AZ, TOP, { parapet: 1.1 });
  k.ext(M.trim, x0 - 0.4, x1 + 0.4, TOP + 1.1, TOP + 1.45, AZ - 0.6, 8.3);
  k.ext(M.deck, -28, -2, TOP + 0.06, TOP + 0.16, -11, 4.5);
  k.slabHole(M.deck, -23, -7, -7.4, 1.4, TOP + 0.06, TOP + 0.3, -22.35, -7.65, -6.75, 0.75);
  k.pool(-22, -8, -6.4, 0.4, TOP + 0.3);
  for (const x of [-20, -17, -14, -11]) k.box(M.white, 0.7, 0.3, 1.9, x, TOP + 0.31, 2.8);
  for (const x of [-27.6, -23]) for (const z of [-10.6, 3.4]) k.ext(M.steel, x - 0.08, x + 0.08, TOP + 0.16, TOP + 3, z, z + 0.16);
  for (let z = -10.6; z <= 3.6; z += 0.5) k.ext(M.wood, -27.9, -22.7, TOP + 3, TOP + 3.2, z, z + 0.12);
  for (const [x, z] of [[-26.5, -12.5], [-4, -12], [-4, 3.2], [-26.5, 5]]) {
    k.ext(M.precast, x - 0.7, x + 0.7, TOP + 0.06, TOP + 0.8, z - 0.7, z + 0.7);
    k.palm(x, z, k.r(0.38, 0.46), 3, TOP + 0.8);
  }
  for (let x = 4; x <= 29.6; x += 1.55) {
    for (let z = -12.8; z <= -3.7; z += 1.8) {
      k.ext(M.alum, x, x + 1.0, TOP + 0.06, TOP + 0.96, z, z + 1.0);
      k.ext(M.dark, x + 0.15, x + 0.85, TOP + 0.96, TOP + 0.98, z + 0.15, z + 0.85);
    }
  }
  k.ext(M.stucco, -31, -27.5, TOP, TOP + 3.6, -13.5, -8);
  k.ext(M.stucco, -1.5, 2.5, TOP, TOP + 3.6, -13.5, -8);
  k.ext(M.stucco, 27.5, 31, TOP, TOP + 3.6, -1.5, 4.5);

  // ---------- Street ----------
  k.ext(M.sidewalk, -H, SX0 - 0.2, 0, 0.14, zf - 0.4, 15.8);
  k.ext(M.sidewalk, SX1 + 0.2, H, 0, 0.14, zf - 0.4, 15.8);
  k.roadX(16, 28, { walk: 0, gaps: [[SX0, SX1]] });
  k.ext(M.sidewalk, -H, H, 0, 0.14, 28.2, 32.5);
  // Side street to the right of the building.
  k.ext(M.asphalt, SX0, SX1, 0, 0.03, -90, 16);
  k.ext(M.curb, SX0 - 0.2, SX0, 0, 0.15, -90, 15.8);
  k.ext(M.curb, SX1, SX1 + 0.2, 0, 0.15, -90, 15.8);
  k.ext(M.sidewalk, x1, SX0 - 0.2, 0, 0.14, -90, zf - 0.4);
  k.ext(M.sidewalk, SX1 + 0.2, 56, 0, 0.14, -90, zf - 0.4);
  for (let x = SX0 + 0.5; x < SX1 - 0.5; x += 1.1) k.ext(M.paint, x, x + 0.55, 0.03, 0.05, 9.5, 14.2);
  for (let z = 16.5; z < 27.6; z += 1.1) k.ext(M.paint, 50, 54.5, 0.03, 0.05, z, z + 0.55);
  for (let z = -40; z < 0; z += 9) k.ext(M.paint, 42.9, 43.1, 0.03, 0.05, z, z + 3);
  // Parked cars, irregularly spaced; a few cars moving.
  const park = (z, ry, xs, xe) => {
    for (let x = xs; x < xe; x += k.r(5.9, 6.9)) if (k.rng() < 0.72) k.car(x + k.r(-0.3, 0.3), z + k.r(-0.08, 0.08), ry + k.r(-0.02, 0.02));
  };
  park(17.2, Math.PI, -96, SX0 - 4);
  park(17.2, Math.PI, SX1 + 10, 120);
  park(26.8, 0, -96, -26);
  park(26.8, 0, -10, 47);
  park(26.8, 0, 58, 120);
  for (const [x, z, ry] of [[-14, 20.3, Math.PI], [72, 20.3, Math.PI], [20, 23.7, 0], [-62, 23.7, 0], [40.6, 6, -Math.PI / 2], [45.4, -22, Math.PI / 2]]) k.car(x, z, ry);
  // Street trees: royal palms in front of the shops, shade trees elsewhere; tree grates, lamps.
  for (let x = -90; x <= 110; x += x > x0 - 6 && x < x1 + 6 ? k.r(12, 14) : k.r(9, 11)) {
    if (x > SX0 - 4 && x < SX1 + 4) continue;
    k.ext(M.dark, x - 0.75, x + 0.75, 0.14, 0.152, 13.45, 14.95);
    if (x > x0 - 2 && x < x1 + 2) k.palm(x, 14.2, k.r(0.9, 1.05), k.rng() < 0.5 ? 0 : 1, 0.14);
    else k.tree(x, 14.2, k.r(0.7, 0.9), 0.14);
  }
  for (let x = -84; x <= 110; x += k.r(11, 15)) {
    if (x > -30 && x < 66) continue;
    if (x > SX1 && x < SX1 + 8) continue;
    k.ext(M.dark, x - 0.75, x + 0.75, 0.14, 0.152, 29.3, 30.8);
    if (k.rng() < 0.5) k.palm(x, 30.05, k.r(0.85, 1.0), 2 + Math.floor(k.rng() * 2), 0.14);
    else k.tree(x, 30.05, k.r(0.65, 0.85), 0.14);
  }
  for (const x of [-60, -40, -24, -8, 8, 24, 60, 80]) k.lamp(x + 4.5, 15.25, -Math.PI / 2, 7.5, 0.14);
  for (const x of [-50, -30, 0, 30, 70]) k.lamp(x, 28.8, Math.PI / 2, 7.5, 0.14);
  // Cafe tables outside the corner shop, planters, benches, bike rack, a bus shelter.
  for (const x of [19, 23.2, 27.4]) umbrella(x, 11.3, 0.14, M.white);
  for (const x of [17.5, 29.5]) {
    k.ext(M.precast, x - 0.5, x + 0.5, 0.14, 0.7, 12.3, 12.9);
    k.shrub(x, 12.6, 0.6, 0.7);
  }
  for (const x of [-27, -4]) {
    k.ext(M.concrete, x - 0.9, x - 0.6, 0.14, 0.55, 12.4, 12.9);
    k.ext(M.concrete, x + 0.6, x + 0.9, 0.14, 0.55, 12.4, 12.9);
    k.ext(M.wood, x - 1.05, x + 1.05, 0.55, 0.63, 12.3, 13.0);
  }
  for (let x = -12.5; x <= -9.5; x += 0.75) k.ext(M.steel, x - 0.03, x + 0.03, 0.14, 0.95, 12.8, 13.6);
  k.ext(M.steel, -23, -17, 2.7, 2.82, 29.5, 31.7);
  k.ext(M.railGlass, -23, -17, 0.14, 2.7, 31.5, 31.56);
  for (const x of [-22.9, -17.1]) k.ext(M.steel, x - 0.06, x + 0.06, 0.14, 2.7, 31.45, 31.65);
  k.ext(M.wood, -21.5, -18.5, 0.55, 0.62, 30.9, 31.4);
  // Passers-by and cafe customers.
  for (const [x, z] of [[-28, 10.5], [-27.2, 11.1], [-19, 12.6], [-8, 9.8], [-1.5, 11.8], [5, 10.2], [10.5, 12.9], [13.2, 9.6],
    [21, 12.6], [25.5, 12.8], [30.6, 10.4], [34.2, 12], [35, 4], [-44, 11.4], [-52, 9.8], [-20.5, 30.6], [-19, 30.4], [-40, 31.4],
    [6, 30.1], [38, 31.6], [62, 11.2], [44.8, 11.6]]) {
    person(x + k.r(-0.2, 0.2), z + k.r(-0.2, 0.2), x > SX0 && x < SX1 ? 0.03 : 0.14);
  }

  // ---------- Neighbours ----------
  // Lower main-street buildings: shops with awnings below, punched windows above.
  const neighbour = (xa, xb, za, zbk, floors, wall, awn) => {
    const top = 4.6 + (floors - 1) * 3.5;
    const len = xb - xa;
    const xc = (xa + xb) / 2;
    k.ext(M.dark, xa + 0.25, xb - 0.25, 0, 4.6, za + 0.25, zbk - 0.25);
    k.ext(wall, xa, xb, 4.1, top, za, zbk);
    k.ext(wall, xa, xb, 0, 4.1, za, za + 0.3);
    const Fn = k.face(xc, zbk, 0);
    k.curtain(Fn, -len / 2 + 0.6, len / 2 - 0.6, 0.15, 4.1, { fh: 3.95, slab: 0.45, slabMat: M.stuccoDark, ms: 2.2, lit: 0.9, glass: 'glass' });
    for (let f = 1; f < floors; f++) {
      const n = Math.floor(len / 3.6);
      for (let i = 0; i < n; i++) k.win(Fn, -len / 2 + (len * (i + 0.5)) / n, 4.6 + (f - 1) * 3.5 + 0.8, 1.3, 1.8, { lit: 0.45 });
    }
    k.member(awn, xc, 3.9, zbk + 0.1, xc, 3.2, zbk + 1.8, len - 2, 0.07);
    k.flatRoof(xa, xb, za, zbk, top, { parapet: 0.9, wall });
    for (const sx of [xa + 0.3, xb - 0.3]) k.ext(wall, sx - 0.3, sx + 0.3, 0, 4.1, zbk - 0.3, zbk + 0.2);
    k.ext(wall, xa, xa + 0.3, 0, 4.1, za, zbk - 0.3);
    k.ext(wall, xb - 0.3, xb, 0, 4.1, za, zbk - 0.3);
  };
  neighbour(-64, -36, -12, zf, 3, M.stuccoCream, M.awning);
  k.ext(M.paver, -36, x0, 0, 0.15, -14, zf - 0.4);
  neighbour(56, 84, -40, zf, 2, M.stuccoGrey, M.wood);
  neighbour(-96, -68, -10, zf, 2, M.stucco, M.frame);
  k.ext(M.asphalt, -66, 34, 0, 0.03, -46, -16);
  k.stalls(-62, 30, -23, -18, 0.6);
  k.stalls(-62, 30, -40, -35, 0.6);
  // Lower buildings further back, in the tree canopy.
  k.ctxBlock(-150, -118, -70, -40, 3, 3.6, M.stuccoGrey);
  k.ctxBlock(-70, -30, -112, -84, 4, 3.6, M.stucco);
  k.ctxBlock(66, 100, -96, -64, 4, 3.6, M.precast);
  k.ctxBlock(-200, -166, -10, 8, 2, 4.2, M.stuccoCream);
  // Trees and lamps along the side street.
  for (let z = -84; z < 0; z += k.r(9, 12)) {
    k.tree(35.4 + k.r(-0.2, 0.2), z, k.r(0.7, 0.9), 0.14);
    k.tree(50.6 + k.r(-0.2, 0.2), z + 4, k.r(0.7, 0.9), 0.14);
  }
  for (const z of [-60, -30, -4]) k.lamp(37.1, z, 0, 7.5, 0.14);
  // A linear park across the street.
  k.ext(M.paver, -H, H, 0, 0.05, 36, 38.4);
  k.shrubRow(-80, 34.2, -30, 34.2, 1.6, 0.8);
  k.shrubRow(-10, 34.2, 70, 34.2, 1.6, 0.8);
  for (const [x, z, sc] of [[-25, 45, 1.1], [-41, 41.5, 1.0], [-57, 45.5, 1.2], [-74, 42, 0.95]]) k.tree(x + k.r(-0.5, 0.5), z, sc);
  k.ext(M.paver, 6, 8.4, 0, 0.05, 32.5, 150);
  for (let i = 0; i < 40; i++) {
    const x = k.r(-100, 130);
    const z = k.r(42, 125);
    if ((x > -40 && x < 70 && z < 62) || (x > 3 && x < 11.5)) continue;
    if (k.rng() < 0.3) k.palm(x, z, k.r(0.85, 1.1), 2 + Math.floor(k.rng() * 2));
    else k.tree(x, z, k.r(0.9, 1.4));
  }
  for (const x of [-48, -33, -12, 6, 30]) {
    k.ext(M.concrete, x - 0.9, x - 0.6, 0.05, 0.45, 38.8, 39.3);
    k.ext(M.concrete, x + 0.6, x + 0.9, 0.05, 0.45, 38.8, 39.3);
    k.ext(M.wood, x - 1.05, x + 1.05, 0.45, 0.53, 38.7, 39.4);
  }
  for (const [x, z, v] of [[-34, 42, 2], [-31.5, 44, 3], [72, 41.5, 3], [74.5, 43.5, 2]]) k.palm(x, z, k.r(0.9, 1.1), v);
  k.context({ n: 380, rMin: 60, rMax: 420, palms: 0.3, avoid: (x, z) => (x > -102 && x < 90 && z > -50 && z < 48) || (x > 30 && x < 58 && z < 0) || (x > -156 && x < -112 && z > -76 && z < -34) || (x > -76 && x < -24 && z > -118 && z < -78) || (x > 60 && x < 106 && z > -102 && z < -58) || (x > -206 && x < -160 && z > -16 && z < 14) || (z > 30 && Math.abs((x - 4) * 0.878 - (z - 4) * 0.479) < 80) });
  return { view: { target: [4, 10.5, 4], dist: 100, theta: 0.5, phi: 0.2 }, R: 80 };
}
