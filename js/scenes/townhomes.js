// 5. Waterfront townhomes: a row of six three-story units raised above the design flood elevation on a
// pile-supported slab. Parking and the stair lobbies are under the slab; balconies and roof decks face the water,
// and a shared dock runs along the seawall.
import { clamp } from '../noise.js';

export default function build(k) {
  const { M } = k;
  const shore = 24;
  k.site({ shore, far: 420 });
  const n = 6;
  const uw = 8;
  const X0 = -24;
  const X1 = X0 + n * uw;
  const ZB = -8; // street-side wall
  const ZF = 6.5; // water-side glass line; the walls behind it sit 0.2 m back
  const G = 3.3; // underside of the raised slab
  const L1 = 3.85; // first living floor, above the design flood elevation
  const FL = 3.1;
  const L2 = L1 + FL;
  const L3 = L2 + FL;
  const RF = L3 + FL; // roof deck
  const F = k.face(0, ZF, 0);
  const B = k.face(0, ZB, Math.PI);

  // ---------- Parking level: slab on grade, columns on piles, the raised slab with its deep edge ----------
  k.ext(M.slab, X0 - 0.6, X1 + 0.6, 0, 0.1, ZB - 0.6, ZF + 0.4);
  for (let i = 0; i <= n; i++) {
    const cx = clamp(X0 + i * uw, X0 + 0.3, X1 - 0.3);
    for (const z of [ZB + 0.3, -1.2, ZF - 0.2]) k.ext(M.concrete, cx - 0.28, cx + 0.28, 0.1, G, z - 0.28, z + 0.28);
  }
  k.ext(M.concrete, X0 - 0.15, X1 + 0.15, G, L1, ZB - 0.15, ZF + 0.15);

  // ---------- Living floors ----------
  k.ext(M.stucco, X0, X1, L1, RF - 0.35, ZB, ZF - 0.2);
  for (const y of [L2, L3]) k.ext(M.trim, X0 - 0.05, X1 + 0.05, y - 0.32, y, ZF - 0.22, ZF + 0.06);
  for (let u = 0; u < n; u++) {
    const x0 = X0 + u * uw;
    const xc = x0 + uw / 2;
    const m = u % 2 ? -1 : 1; // units mirror in pairs
    const L = (a, b) => (m > 0 ? [xc + a, xc + b] : [xc - b, xc - a]); // unit-local span (-4 to 4) to world x
    const lx = (a) => xc + m * a;

    // Under the slab: stair, lift and storage enclosure with its front door; one or two cars.
    const [s0, s1] = L(1.35, 3.75);
    k.ext(M.stucco, s0, s1, 0.1, G, ZB + 0.1, ZB + 4.6);
    const sc = (s0 + s1) / 2;
    k.door(k.face(sc, ZB + 4.6, 0), 0, 0.1, 1.0, 2.3);
    k.door(k.face(sc, ZB + 0.1, Math.PI), 0, 0.1, 1.0, 2.3); // front door, from the street
    k.ext(M.lamp, sc + 0.75, sc + 0.95, 2.1, 2.35, ZB + 0.02, ZB + 0.1);
    k.ext(M.paver, sc - 0.6, sc + 0.6, 0, 0.06, -19.8, ZB - 0.6);
    const cars = [2, 1, 2, 2, 1, 2][u];
    for (let c = 0; c < cars; c++) k.car(lx(-2.45 + c * 2.45), 0.2 + k.r(-0.15, 0.15), -Math.PI / 2 + k.r(-0.03, 0.03), 0.1);

    // Floor 1, living: sliding glass the full width, a deep balcony with a glass rail.
    k.curtain(F, x0 + 0.45, x0 + uw - 0.45, L1, L2 - 0.32, { fh: 3, slab: 0, ms: 1.85, glass: 'cw', lit: 0.65 });
    k.ext(M.trim, x0 + 0.18, x0 + uw - 0.18, L1 - 0.32, L1 - 0.03, ZF + 0.1, ZF + 2.4);
    k.ext(M.paver, x0 + 0.25, x0 + uw - 0.25, L1 - 0.05, L1, ZF + 0.15, ZF + 2.28);
    k.railGlass(x0 + 0.2, x0 + uw - 0.2, ZF + 2.3, ZF + 2.36, L1);

    k.cafe(lx(-1.5), L1, ZF + 1.1);
    k.box(M.precast, 1.4, .48, .55, lx(2.42), L1 + .24, ZF + 1.6);
    for (const dx of [2.0, 2.45, 2.85]) k.shrub(lx(dx), ZF + 1.6, 0.42, L1 + .45);
    // Floor 2, bedrooms: a timber-clad bay with a strip window, and glass with a shallow balcony.
    const [b0, b1] = L(0.5, 3.82);
    k.ext(M.wood, b0, b1, L2 - 0.05, L3 - 0.32, ZF - 0.25, ZF + 0.75);
    k.win(k.face(0, ZF + 0.75, 0), (b0 + b1) / 2, L2 + 0.85, 2.4, 1.45, { surround: null, lit: 0.5 });
    const [g0, g1] = L(-3.62, 0.35);
    k.curtain(F, g0, g1, L2, L3 - 0.32, { fh: 3, slab: 0, ms: 1.4, glass: 'glass', lit: 0.5 });
    const [p0, p1] = L(-3.82, 0.5);
    k.ext(M.trim, p0, p1, L2 - 0.27, L2 - 0.03, ZF + 0.1, ZF + 1.35);
    k.railGlass(p0 + 0.05, p1 - 0.05, ZF + 1.26, ZF + 1.32, L2 - 0.03);

    // Floor 3, primary suite: glass under the roof overhang.
    k.curtain(F, x0 + 0.45, x0 + uw - 0.45, L3, RF - 0.35, { fh: 3, slab: 0, ms: 1.6, glass: 'cw', lit: 0.45 });

    // Street side: punched windows over the parking.
    for (const y of [L1 + 0.9, L2 + 0.9, L3 + 0.9]) {
      k.win(B, -lx(-1.6), y, 1.5, 1.6, { lit: 0.4, depth: 0.06 });
      k.win(B, -lx(2.55), y, 0.9, 1.6, { lit: 0.4, depth: 0.06 });
    }

    // Roof deck: stair and lift bulkhead with a glass door, pergola, loungers; condensers on the back roof.
    k.ext(M.stucco, s0, s1, RF, RF + 2.8, ZB + 0.15, -3.4);
    k.ext(M.trim, s0 - 0.08, s1 + 0.08, RF + 2.8, RF + 2.95, ZB + 0.07, -3.32);
    k.door(k.face((s0 + s1) / 2, -3.4, 0), 0, RF + 0.06, 0.95, 2.3, M.glassLit);
    const [q0, q1] = L(-3.55, 0.9);
    for (const x of [q0, q1]) for (const z of [0.8, ZF + 0.7]) k.ext(M.steel, x - 0.06, x + 0.06, RF + 0.06, RF + 2.65, z - 0.06, z + 0.06);
    for (const z of [0.8, ZF + 0.7]) k.ext(M.steel, q0 - 0.1, q1 + 0.1, RF + 2.5, RF + 2.68, z - 0.07, z + 0.07);
    for (let x = q0 + 0.1; x <= q1; x += 0.36) k.ext(M.wood, x - 0.04, x + 0.04, RF + 2.68, RF + 2.84, 0.5, ZF + 1.0);
    const E = (mat, a, b, ya, yb, za, zb) => {
      const [p, q] = L(a, b);
      k.ext(mat, p, q, ya, yb, za, zb);
    };
    E(M.white, -3.3, -1.0, RF + 0.06, RF + 0.48, 1.3, 2.1); // outdoor sofa, coffee table
    E(M.white, -3.3, -2.5, RF + 0.06, RF + 0.48, 2.1, 4.3);
    E(M.doorWood, -2.1, -1.0, RF + 0.06, RF + 0.4, 3.0, 4.0);
    for (const a of [1.55, 2.65]) {
      E(M.white, a - 0.33, a + 0.33, RF + 0.06, RF + 0.36, 4.4, 6.3); // loungers
      E(M.white, a - 0.33, a + 0.33, RF + 0.36, RF + 0.85, 4.4, 4.7);
    }
    if (u === 1 || u === 4) {
      const sx = lx(2.55); // spa
      k.slabHole(M.trim, sx - 1.15, sx + 1.15, -0.6, 1.7, RF + 0.06, RF + 0.75, sx - 0.95, sx + 0.95, -0.4, 1.5);
      k.ext(M.pool, sx - 0.95, sx + 0.95, RF + 0.06, RF + 0.66, -0.4, 1.5);
    }
    for (const a of [-3.0, -1.7]) {
      const x = lx(a);
      k.ext(M.alum, x - 0.45, x + 0.45, RF + 0.04, RF + 0.84, ZB + 0.8, ZB + 1.25);
    }
  }

  // Street side: floor bands and shallow pilasters on the party lines.
  for (const y of [L2, L3]) k.ext(M.trim, X0 - 0.05, X1 + 0.05, y - 0.3, y, ZB - 0.08, ZB + 0.1);
  for (let i = 1; i < n; i++) k.ext(M.stuccoGrey, X0 + i * uw - 0.2, X0 + i * uw + 0.2, G, RF + 1.0, ZB - 0.25, ZB + 0.1);

  // Party walls: deep fins between the units frame each balcony and continue as low dividers on the roof.
  for (let i = 0; i <= n; i++) {
    const cx = clamp(X0 + i * uw, X0 + 0.15, X1 - 0.15);
    k.ext(M.stuccoGrey, cx - 0.18, cx + 0.18, L1 - 0.32, L2, ZF - 0.25, ZF + 2.6);
    k.ext(M.stuccoGrey, cx - 0.18, cx + 0.18, L2, RF - 0.35, ZF - 0.25, ZF + 1.62);
    if (i > 0 && i < n) k.ext(M.stuccoGrey, cx - 0.14, cx + 0.14, RF + 0.06, RF + 1.3, -3.4, ZF - 0.6);
  }

  // Roof: overhanging slab, timber deck facing the water, membrane behind, parapets and glass rails.
  k.ext(M.trim, X0 - 0.1, X1 + 0.1, RF - 0.35, RF, ZB - 0.1, ZF + 1.62);
  k.ext(M.deck, X0 + 0.2, X1 - 0.2, RF, RF + 0.06, -3.4, ZF + 1.5);
  k.ext(M.roofFlat, X0 + 0.2, X1 - 0.2, RF, RF + 0.04, ZB + 0.15, -3.4);
  k.railGlass(X0 + 0.15, X1 - 0.15, ZF + 1.48, ZF + 1.54, RF + 0.06);
  for (const x of [X0 + 0.12, X1 - 0.18]) k.railGlass(x, x + 0.06, -3.4, ZF + 1.48, RF + 0.06);
  k.ext(M.stucco, X0 - 0.1, X1 + 0.1, RF, RF + 1.0, ZB - 0.1, ZB + 0.15);
  for (const x of [X0 - 0.1, X1 - 0.15]) k.ext(M.stucco, x, x + 0.25, RF, RF + 1.0, ZB + 0.15, -3.4);
  k.ext(M.trim, X0 - 0.14, X1 + 0.14, RF + 1.0, RF + 1.06, ZB - 0.14, ZB + 0.19);

  // End walls: punched windows on each floor.
  const s = k.sides(X0, X1, ZB, ZF - 0.2);
  for (const f of [s.left, s.right]) {
    for (const y of [L1 + 0.9, L2 + 0.9, L3 + 0.9]) {
      k.win(f.F, -3.2, y, 1.4, 1.7, { surround: null, lit: 0.4 });
      k.win(f.F, 2.6, y, 1.0, 1.7, { surround: null, lit: 0.4 });
    }
  }

  // ---------- Water side: patios, lawn, paths, shared dock and boats ----------
  k.ext(M.paver, X0 - 0.4, X1 + 0.4, 0, 0.06, ZF + 0.4, ZF + 4.6);
  const pathX = [-19.5, -13.2, -3.6, 2.8, 12.5, 18.9];
  for (const x of pathX) k.ext(M.paver, x - 0.6, x + 0.6, 0, 0.05, ZF + 4.6, shore - 0.6);
  for (let u = 0; u < n; u++) {
    const x0 = X0 + u * uw;
    const cl = [[x0 + 0.9, x0 + 2.8], [x0 + 5.0, x0 + 7.2]][u % 2];
    for (let x = cl[0]; x <= cl[1]; x += k.r(0.7, 1.1)) k.shrub(x, ZF + 5.0 + k.r(-0.2, 0.3), k.r(0.6, 0.9));
  }
  for (const x of [X0 + 8, X0 + 24, X0 + 40]) {
    k.ext(M.hedge, x - 0.32, x + 0.32, 0, 0.95, ZF + 5.3, shore - 3.6); // clipped hedge on the property line
    k.shrub(x, shore - 3.0, 0.8);
  }
  for (const u of [0, 2, 5]) {
    const x = X0 + u * uw + (u % 2 ? 2.4 : 5.6); // patio table and chairs
    k.ext(M.doorWood, x - 0.8, x + 0.8, 0.72, 0.78, ZF + 2.9, ZF + 3.8);
    k.ext(M.steel, x - 0.05, x + 0.05, 0.06, 0.72, ZF + 3.3, ZF + 3.4);
    for (const [dx, dz] of [[-0.45, -0.75], [0.45, -0.75], [-0.45, 0.75], [0.45, 0.75]]) k.ext(M.white, x + dx - 0.24, x + dx + 0.24, 0.06, 0.48, ZF + 3.35 + dz - 0.22, ZF + 3.35 + dz + 0.22);
  }
  for (const [x, z] of [[-22.2, 21.6], [-8.4, 21.9], [-6.8, 21.4], [9.2, 21.7], [21.4, 21.5]]) for (let j = 0; j < 3; j++) k.shrub(x + k.r(-0.9, 0.9), z + k.r(-0.4, 0.4), k.r(0.7, 1.05));
  k.tree(-5.2, 15.6, 0.55);
  k.palm(-28.5, 12.5, 1.0, 0);
  k.palm(28.8, 13.5, 0.95, 1);
  k.palm(-11.8, 20.4, 1.0, 3);
  k.palm(6.4, 21.0, 0.95, 2);
  k.palm(17.7, 19.4, 0.9, 3);
  for (const x of pathX) k.bollard(x + 0.95, shore - 1.4);

  // Marginal dock on piles along the seawall, boats moored alongside, mooring piles beyond.
  const dz0 = shore - 0.05;
  const dz1 = shore + 2.4;
  k.ext(M.deck, -23, 23, 0.12, 0.32, dz0, dz1);
  for (let x = -22.7; x <= 23; x += 3.2) for (const z of [dz0 + 0.2, dz1 - 0.15]) k.ext(M.pile, x - 0.15, x + 0.15, -2.2, 0.75, z - 0.15, z + 0.15);
  for (const [x, ry] of [[-15.5, 0], [-2.5, Math.PI], [12.5, 0]]) {
    k.boat(x, dz1 + 1.55, ry);
    for (const dx of [-3.2, 3.2]) k.ext(M.pile, x + dx - 0.15, x + dx + 0.15, -2.2, 1.4, dz1 + 3.7, dz1 + 4.0);
  }
  k.ext(M.yellow, 4.6, 7.8, 0.32, 0.62, dz0 + 0.5, dz0 + 1.1);
  k.ext(M.carTail, 4.9, 8.0, 0.32, 0.6, dz0 + 1.3, dz0 + 1.85);

  // ---------- Street side: road, driveways, small trees ----------
  k.roadX(-30, -22, { walk: 2.0, center: null, gaps1: Array.from({ length: n }, (_, u) => {
    const xc = X0 + u * uw + uw / 2;
    const [a, b] = u % 2 ? [xc - 1.1, xc + 3.7] : [xc - 3.7, xc + 1.1];
    return [a, b];
  }) });
  for (let u = 0; u < n; u++) {
    const xc = X0 + u * uw + uw / 2;
    const [a, b] = u % 2 ? [xc - 1.1, xc + 3.7] : [xc - 3.7, xc + 1.1];
    k.ext(M.slab, a, b, 0, 0.09, -21.8, ZB - 0.6);
    for (const a of [1.45, 3.65]) k.shrub(xc + (u % 2 ? -a : a), -9.4 + k.r(-0.2, 0.2), k.r(0.8, 1.0));
  }
  for (const x of [-16, 0, 16]) k.tree(x + k.r(-0.4, 0.4), -18.6, 0.6);
  k.car(-41, -28.4, 0, 0.03);
  k.car(33, -23.6, Math.PI, 0.03);

  // ---------- Neighbours ----------
  k.ctxHouse(-52, -2, 0, 15, 12, 6.6, M.roofTile, M.stuccoCream);
  k.ctxHouse(53, -1, 0, 16, 12, 6.6, M.roofMetal, M.stucco);
  k.ctxBlock(-96, -72, -12, 4, 3, 3.4, M.stucco, { lit: 0.35 });
  k.ctxHouse(84, -2, 0, 14, 11, 3.4, M.roofTile, M.stuccoCream);
  for (const [x, ry] of [[-52.5, 0], [53, Math.PI]]) {
    k.dock(x - 1, x + 1, shore, shore + 10);
    k.boat(x + 2.6, shore + 6.5, ry - Math.PI / 2);
  }
  k.dock(84, 86, shore, shore + 9);
  for (const [x, z, v] of [[-44, 14, 2], [-60, 11, 0], [-41, -12, 1], [45, 16, 3], [62, 9, 1], [74, 15, 2]]) k.palm(x, z, k.r(0.9, 1.05), v);
  k.tree(-61, -14, 1.0);
  k.tree(64, -13, 0.9);
  // Across the street: a row of houses facing it, with trees between.
  for (let x = -96, i = 0; x <= 96; x += k.r(19, 24), i++) {
    const w = k.r(12, 16);
    k.ctxHouse(x, -44 + k.r(-1.5, 1.5), 0, w, k.r(10, 12), i % 3 === 1 ? 6.6 : 3.4, i % 2 ? M.roofTile : M.roofMetal, i % 2 ? M.stuccoCream : M.stucco);
    if (k.rng() < 0.6) k.palm(x + w / 2 + 2.5, -34.6, k.r(0.85, 1.05));
    else k.tree(x + w / 2 + 2.5, -34.8, k.r(0.75, 0.95));
    k.ext(M.slab, x - 4, x - 0.5, 0, 0.08, -38.2, -32.2);
  }
  // The neighbourhood beyond: streets of houses under trees, more houses along the shore.
  for (const z of [-74, -102, -131, -160]) {
    for (let x = -240 + k.r(0, 12); x <= 130; x += k.r(20, 27)) {
      if (k.rng() < 0.12) continue;
      const w = k.r(11, 16);
      const zz = z + k.r(-2, 2);
      k.ctxHouse(x, zz, k.rng() < 0.5 ? 0 : Math.PI, w, k.r(9, 12), k.rng() < 0.3 ? 6.6 : 3.4, k.rng() < 0.55 ? M.roofTile : M.roofMetal, k.rng() < 0.5 ? M.stucco : M.stuccoCream);
      for (let j = 0; j < 2; j++) {
        if (k.rng() < 0.45) k.palm(x + w / 2 + k.r(1.5, 3), zz + k.r(-7, 7), k.r(0.85, 1.1));
        else k.tree(x + w / 2 + k.r(1.5, 3), zz + k.r(-7, 7), k.r(0.9, 1.3));
      }
    }
  }
  for (const x of [-122, -148, -174, 114, 140]) {
    const w = k.r(13, 17);
    k.ctxHouse(x, -2 + k.r(-2, 2), 0, w, 12, k.rng() < 0.5 ? 6.6 : 3.4, k.rng() < 0.5 ? M.roofTile : M.roofMetal, M.stucco);
    k.dock(x - 1, x + 1, shore, shore + 9);
    k.palm(x + w / 2 + 2, 12 + k.r(-3, 3), k.r(0.85, 1.05));
    k.tree(x - w / 2 - 3, -14, k.r(0.9, 1.2));
  }
  k.context({ n: 140, rMin: 80, rMax: 330, palms: 0.4, avoid: (x, z) => z > shore - 3 || (x > -250 && x < 150 && z > -175) });
  return { view: { target: [1, 6.5, 4], dist: 76, theta: 0.47, phi: 0.135 }, R: 54 };
}
