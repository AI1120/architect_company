// 1. Waterfront office building: five stories of curtain wall around a concrete core. The lobby sits on a
// stone podium above the design flood elevation, reached by steps and a ramp; a staff terrace and the
// air handlers share the roof. In front: a plaza, a promenade, a boardwalk on the seawall and a pier.
export default function build(k) {
  const { M } = k;
  const shore = 38;
  k.site({ shore, far: 620 });

  const y0 = 1.3; // podium top: the ground floor stands above the design flood elevation
  const gf = 4.8; // lobby, floor to floor
  const fh = 4; // offices, floor to floor (13 ft)
  const y1 = y0 + gf; // level 2
  const top = y1 + fh * 4; // main roof
  const X0 = -20; // office floors: x -20..12, z -11..11
  const X1 = 12;
  const Z = 11;
  const cx = (X0 + X1) / 2;

  // ---------- Podium ----------
  k.ext(M.precast, -26, 24, 0, y0 - 0.06, -15, 15);
  k.ext(M.slab, -26.05, 24.05, y0 - 0.06, y0, -15.05, 15.05);
  // Steps down to the plaza (5 treads) and an accessible ramp running east along the podium face.
  const rise = (y0 - 0.05) / 6;
  for (let j = 1; j <= 5; j++) k.ext(M.precast, -7, 5, 0, y0 - j * rise, 15 + (j - 1) * 0.42, 15 + j * 0.42);
  k.ext(M.precast, 5, 8, 0, y0 - 0.06, 15.05, 16.9);
  k.ext(M.slab, 5, 8, y0 - 0.06, y0, 15.05, 16.9);
  k.member(M.precast, 8, y0 - 0.06 - 1.6, 15.98, 24, -1.6, 15.98, 1.86, 3.2);
  k.member(M.slab, 8, y0 - 0.02, 15.98, 24, 0.02, 15.98, 1.9, 0.08);
  for (const z of [16.88, 15.08]) k.member(M.steel, 8, y0 + 0.92, z, 24, 0.92, z, 0.05, 0.05);
  for (let x = 8; x <= 24; x += 2) {
    const y = y0 - ((x - 8) / 16) * (y0 - 0.05);
    k.ext(M.steel, x - 0.03, x + 0.03, y, y + 0.92, 16.85, 16.91);
  }
  // Glass guard along the podium edge wherever it is not the steps.
  k.railGlass(-26, -7, 14.92, 15.0, y0, 1.05);
  k.railGlass(8, 24, 14.92, 15.0, y0, 1.05);
  k.railGlass(5, 8, 16.84, 16.92, y0, 1.05);
  k.railGlass(-26.0, -25.92, -15, 15, y0, 1.05);
  k.shrubRow(-25.2, -14.2, -25.2, 14, 1.25, 0.8, y0);

  // ---------- Lobby: glazed, set back behind a colonnade ----------
  k.ext(M.dark, -17.8, X1, y0, y1 - 0.5, -8.8, 8.8);
  const lob = k.sides(-18, X1, -9, 9);
  for (const f of [lob.front, lob.back, lob.left]) {
    k.curtain(f.F, -f.len / 2, f.len / 2, y0, y1 - 0.5, { fh: gf, slab: 0, ms: 2.4, lit: 0.95, glass: 'glass' });
  }
  // Entrance doors and canopy.
  const Fl = lob.front.F;
  for (const x of [-2.05, 0.05]) k.door(Fl, x + 3, y0, 2.0, 2.8, M.glassLit);
  k.ext(M.white, -5, 3, y0 + 3.75, y0 + 4.0, 8.95, 15.6);
  k.ext(M.frame, -5.05, 3.05, y0 + 3.7, y0 + 3.75, 9, 15.65);
  for (const x of [-4.6, 2.6]) k.ext(M.steel, x - 0.08, x + 0.08, y0, y0 + 3.7, 14.55, 14.71);
  // Timber-lined entrance canopy with recessed strips between the battens.
  for (let i = 0; i < 34; i++) k.box(i % 10 === 2 ? M.lamp : M.wood, 0.14, 0.075, 6.15, -4.8 + i * 0.23, y0 + 3.66, 12.25);
  k.spill(-1, y0 + .02, 12.4, 11, 8);
  // Columns at the overhang (24 ft grid).
  for (let i = 0; i < 5; i++) {
    const x = -19.2 + i * 7.3;
    k.ext(M.white, x - 0.3, x + 0.3, y0, y1 - 0.5, 9.9, 10.5);
    k.ext(M.white, x - 0.3, x + 0.3, y0, y1 - 0.5, -10.5, -9.9);
  }
  for (const z of [-3.4, 3.4]) k.ext(M.white, -19.5, -18.9, y0, y1 - 0.5, z - 0.3, z + 0.3);

  // ---------- Office floors: curtain wall with fritted spandrels, sunshade eyebrows and fins ----------
  k.ext(M.trim, X0 - 0.12, X1, y1 - 0.55, y1, -Z - 0.12, Z + 0.12);
  k.ext(M.dark, X0 + 0.2, X1, y1, top, -Z + 0.2, Z - 0.2);
  const up = k.sides(X0, X1, -Z, Z);
  for (const f of [up.front, up.back, up.left]) {
    k.curtain(f.F, -f.len / 2, f.len / 2, y1, top, { fh, slab: 0.95, ms: 1.52, lit: 0.5, eyebrow: 0.85, fin: 0.32, finEvery: 2 });
  }

  // ---------- Concrete core, expressed at the east end and rising past the roof ----------
  const cTop = top + 3.8;
  k.ext(M.concrete, X1, 19.6, y0, cTop, -Z - 0.4, Z + 0.4);
  k.flatRoof(X1, 19.6, -Z - 0.4, Z + 0.4, cTop, { parapet: 0.35, wall: M.concrete, cap: M.alum });
  const Fc = k.face((X1 + 19.6) / 2, Z + 0.4, 0);
  const Fe = k.face(19.6, 0, Math.PI / 2);
  for (let f = 0; f < 5; f++) {
    const y = f === 0 ? y0 + 0.9 : y1 + (f - 1) * fh + 0.9;
    k.win(Fc, 1.6, y, 0.9, 2.5, { surround: null, lit: 0.5 });
  }
  // Full-height stair glazing on the east face, with a transom at every floor.
  k.win(Fe, 4.5, y0 + 0.6, 1.8, cTop - y0 - 1.6, { surround: null, lit: 0.9, cols: 1 });
  for (let f = 1; f <= 5; f++) k.box(M.frame, 1.8, 0.07, 0.1, 4.5, (f === 1 ? y1 : y1 + (f - 1) * fh) + 0.2, 0, Fe);
  for (let f = 0; f < 5; f++) {
    const y = f === 0 ? y0 + 0.9 : y1 + (f - 1) * fh + 0.9;
    k.win(Fe, -5.5, y, 0.9, 2.5, { surround: null, lit: 0.4 });
  }
  // Vertical bronze fins partially screen the concrete stair core.
  for (let j = 0; j < 13; j++) {
    const x = X1 + 0.33 + j * 0.32;
    k.box(M.wood, .11, cTop - y0 - .75, .38, x, (cTop + y0) / 2, Z + .59);
  }
  // Form-tie reveal lines on the core.
  for (let f = 1; f <= 4; f++) {
    const y = y1 + (f - 1) * fh - 0.02;
    k.ext(M.stuccoGrey, X1 + 0.02, 19.64, y, y + 0.05, Z + 0.38, Z + 0.43);
    k.ext(M.stuccoGrey, 19.58, 19.64, y, y + 0.05, -Z - 0.4, Z + 0.4);
  }

  // ---------- Roof: parapet, staff terrace with pergola, screened air handlers ----------
  k.flatRoof(X0 - 0.15, X1, -Z - 0.15, Z + 0.15, top, { parapet: 0.5, wall: M.precast });
  // A thin white roof blade projecting over the water and west faces.
  k.ext(M.trim, X0 - 1.2, X1, top - 0.1, top + 0.5, Z - 0.1, Z + 1.2);
  k.ext(M.trim, X0 - 1.2, X0 + 0.1, top - 0.1, top + 0.5, -Z - 1.2, Z - 0.1);
  k.ext(M.trim, X0 - 1.2, X1, top - 0.1, top + 0.5, -Z - 1.2, -Z + 0.1);
  k.railGlass(X0 - 0.1, X1, Z + 0.02, Z + 0.1, top + 0.57, 0.6);
  k.railGlass(X0 - 0.1, X0 - 0.02, 0, Z + 0.1, top + 0.57, 0.6);
  const rt = top + 0.06;
  k.ext(M.deck, -19.6, 3, rt, rt + 0.1, 1.5, 10.6);
  for (const x of [-18.6, -13, -7.4]) for (const z of [3.2, 9.6]) k.ext(M.timber, x - 0.11, x + 0.11, rt + 0.1, rt + 2.9, z - 0.11, z + 0.11);
  for (const z of [3.2, 9.6]) k.ext(M.timber, -19.1, -6.9, rt + 2.9, rt + 3.15, z - 0.13, z + 0.13);
  for (let x = -18.9; x <= -7; x += 0.55) k.ext(M.timber, x - 0.05, x + 0.05, rt + 3.15, rt + 3.33, 2.7, 10.1);
  for (const [x0, x1, z0, z1] of [[-4, 2.6, 9.4, 10.5], [-19.5, -18.4, 1.6, 2.6], [-2, -0.8, 1.7, 4.8]]) {
    k.ext(M.concrete, x0, x1, rt + 0.1, rt + 0.75, z0, z1);
    k.shrubRow(x0 + 0.5, (z0 + z1) / 2, x1 - 0.5, (z0 + z1) / 2, 1, 0.65, rt + 0.6);
  }
  for (const [x, z] of [[-16, 5.2], [-16, 7.6], [-10.4, 5.2], [-10.4, 7.6]]) {
    k.ext(M.white, x - 0.5, x + 0.5, rt + 0.1, rt + 0.82, z - 0.5, z + 0.5);
    for (const d of [-0.85, 0.85]) k.ext(M.steel, x + d - 0.25, x + d + 0.25, rt + 0.1, rt + 0.55, z - 0.25, z + 0.25);
  }
  // Two rooftop air handlers behind a louvred screen.
  for (const x of [-12.5, -2.5]) {
    k.ext(M.alum, x - 3.6, x + 3.6, rt, rt + 2.3, -8.6, -4.8);
    k.ext(M.steel, x - 0.6, x + 0.6, rt + 2.3, rt + 2.6, -7.3, -6.1);
  }
  const sx0 = -17;
  const sx1 = 2.5;
  const sz0 = -9.6;
  const sz1 = -3.6;
  k.ext(M.louvre, sx0, sx1, rt, rt + 2.8, sz1 - 0.08, sz1);
  k.ext(M.louvre, sx0, sx1, rt, rt + 2.8, sz0, sz0 + 0.08);
  k.ext(M.louvre, sx0, sx0 + 0.08, rt, rt + 2.8, sz0, sz1);
  k.ext(M.louvre, sx1 - 0.08, sx1, rt, rt + 2.8, sz0, sz1);
  k.ext(M.alum, sx0 - 0.04, sx1 + 0.04, rt + 2.8, rt + 2.9, sz1 - 0.12, sz1 + 0.04);
  k.ext(M.alum, sx0 - 0.04, sx0 + 0.12, rt + 2.8, rt + 2.9, sz0, sz1);
  k.ext(M.alum, sx1 - 0.12, sx1 + 0.04, rt + 2.8, rt + 2.9, sz0, sz1);
  k.ext(M.steel, 4, 9, rt, rt + 0.9, -6, -3);

  // ---------- Plaza ----------
  k.ext(M.paver, -32, 9, 0, 0.05, 15, 28.4);
  k.ext(M.paver, 9, 30, 0, 0.05, 15, 18.8);
  k.ext(M.paver, 22.5, 25, 0, 0.05, 18.8, 28.4);
  k.ext(M.curb, 9, 22.5, 0, 0.12, 18.8, 19);
  // East lawn: low planting in front of the building, a pair of royal palms at its far edge.
  for (const [x, z, s, v] of [[24.2, 21.4, 1.04, 0], [26.6, 26.9, 0.9, 1]]) k.palm(x, z, s, v);
  for (const [x, z] of [[11, 24.5], [15.5, 20.6], [20.5, 23.6], [16, 27.2], [12.6, 21.2]]) for (let j = 0; j < 3; j++) k.shrub(x + k.r(-1.4, 1.4), z + k.r(-0.8, 0.8), k.r(0.7, 1.0));
  for (const [x0, x1, z0, z1, n] of [[-24, -15, 19.5, 23, 2], [-30.5, -27.5, 16.5, 26.5, 0]]) {
    k.ext(M.precast, x0, x1, 0, 0.55, z0, z1);
    k.ext(M.hedge, x0 + 0.18, x1 - 0.18, 0.5, 0.56, z0 + 0.18, z1 - 0.18);
    k.shrubRow(x0 + 0.7, (z0 + z1) / 2, x1 - 0.7, (z0 + z1) / 2, 1.0, 0.8, 0.55);
    if (n === 2) {
      k.palm(x0 + 2.2, (z0 + z1) / 2, 1.02, 0, 0.55);
      k.palm(x1 - 2.6, (z0 + z1) / 2 + 0.4, 0.9, 1, 0.55);
    } else if (n === 1) k.palm(x0 + 2.4, (z0 + z1) / 2, 0.96, 1, 0.55);
  }
  // A shallow reflecting pool west of the steps.
  k.slabHole(M.precast, -27, -9, 24.2, 27.2, 0, 0.42, -26.6, -9.4, 24.6, 26.8);
  k.ext(M.reflect, -26.6, -9.4, 0, 0.3, 24.6, 26.8);
  k.tree(29.5, 21.8, 0.85);
  // Benches on the plaza.
  for (const [x, z] of [[-19.5, 18.4], [5.5, 23.5], [-4, 27.2]]) {
    k.ext(M.timber, x - 1.1, x + 1.1, 0.42, 0.5, z - 0.25, z + 0.25);
    for (const d of [-0.85, 0.85]) k.ext(M.steel, x + d - 0.05, x + d + 0.05, 0.05, 0.42, z - 0.22, z + 0.22);
  }

  // People for scale: simple figures in everyday colours.
  const person = (x, z, ry, top, legs, y = 0) => k.person(x, z, ry, y, top, legs, k.rng() < 0.5 ? M.timber : M.doorWood);
  const tops = [M.white, M.awning, M.carTail, M.white, M.yellow, M.stuccoGrey, M.dark, M.white];
  const legsM = [M.dark, M.frame, M.awning, M.stuccoCream, M.dark];
  for (const [x, z, ry, y] of [
    [-2.4, 19.6, 0.3, 0.05], [-1.7, 19.9, 3.4, 0.05], [3.2, 26.1, 1.6, 0.05], [-14.5, 22.8, 2.9, 0.05],
    [-25.3, 30.2, 0, 0.06], [-24.6, 30.5, 0.1, 0.06], [-6, 30.9, 3.14, 0.06], [12, 29.6, -0.1, 0.06],
    [19.5, 34.6, 1.57, 0.3], [-33, 35.1, -1.5, 0.3], [-46, 33.9, 1.4, 0.3], [6.5, 33.6, 1.7, 0.3],
    [-36.2, 39.6, 0.2, -0.28], [1.5, 11.4, 0.4, 1.3],
  ]) person(x, z, ry, tops[Math.floor(k.r(0, tops.length))], legsM[Math.floor(k.r(0, legsM.length))], y);

  // ---------- Promenade, boardwalk, seawall rail, pier and boats ----------
  k.ext(M.slab, -420, 420, 0, 0.06, 28.4, 32.4);
  k.ext(M.deck, -420, 420, 0, 0.3, 32.4, shore - 0.6);
  k.postRail(-420, -40, shore - 0.75, 0.3);
  k.postRail(-37.6, 420, shore - 0.75, 0.3);
  for (let x = -96; x <= 96; x += 16) {
    k.lamp(x + 3, 28.9, -Math.PI / 2, 4.6);
    if (Math.abs(x + 11) > 6) {
      k.ext(M.timber, x - 1.1 + 11, x + 1.1 + 11, 0.44, 0.52, 31.4, 31.9);
      for (const d of [-0.85, 0.85]) k.ext(M.steel, x + 11 + d - 0.05, x + 11 + d + 0.05, 0.06, 0.44, 31.45, 31.85);
    }
  }
  for (let x = -92; x <= 92; x += 12) k.bollard(x, shore - 1.3);
  // Floating dock along the seawall, reached by a gangway, with boats tied alongside.
  k.ext(M.deck, -70, -8, -0.5, -0.28, shore + 0.3, shore + 2.7);
  k.ext(M.white, -70, -8, -0.78, -0.5, shore + 0.35, shore + 2.65);
  for (let x = -68; x <= -10; x += 8) k.ext(M.pile, x - 0.16, x + 0.16, -2.2, 1.2, shore + 2.75, shore + 3.07);
  k.member(M.alum, -38.8, 0.34, shore - 0.2, -38.8, -0.24, shore + 2.4, 1.3, 0.08);
  for (const z of [-0.62, 0.62]) k.member(M.steel, -38.8 + z, 1.34, shore - 0.2, -38.8 + z, 0.76, shore + 2.4, 0.04, 0.04);
  k.boat(-58, shore + 4.7, 0.02);
  k.boat(-44.5, shore + 4.75, Math.PI - 0.02);
  k.boat(-20, shore + 4.7, 0);

  // ---------- Landscape on either side of the plaza ----------
  // Coconut palms in loose clusters along the water, and a few shade trees and sea grape on the lawns.
  const palmSpots = [
    [-36, 26.6, 1.0, 2], [-38.5, 24.2, 0.82, 3], [-34.6, 21.5, 0.9, 3],
    [-52, 26.2, 1.08, 2], [-55, 22, 0.86, 3],
    [-72, 25.8, 0.95, 2], [-74.6, 26.8, 0.78, 3], [-70.6, 21.4, 1.1, 2],
    [-94, 25.4, 1.0, 3], [-108, 26.4, 0.9, 2], [-113, 22.4, 1.05, 2],
    [36, 26.4, 0.96, 2], [38.6, 23.4, 0.8, 3],
    [55, 25.8, 1.05, 2], [58.4, 26.8, 0.86, 3], [54, 21.8, 0.92, 3],
    [78, 26.2, 1.0, 2], [96, 24.6, 0.9, 3], [99, 26.6, 1.08, 2],
  ];
  for (const [x, z, s, v] of palmSpots) k.palm(x, z, s, v);
  for (const [x, z, s] of [[-46, 19, 1.1], [-84, 18.5, 1.2], [46, 18.5, 1.05], [88, 19, 1.15]]) k.tree(x, z, s);
  for (const [x, z] of [[-42, 24], [-62, 25], [-88, 24.5], [44, 24], [66, 25], [86, 24]]) {
    for (let j = 0; j < 4; j++) k.shrub(x + k.r(-2.2, 2.2), z + k.r(-1.2, 1.2), k.r(0.9, 1.5));
  }
  // Foundation planting around the podium.
  k.ext(M.hedge, -25.9, -7.3, 0.05, 0.08, 15.05, 16.7);
  k.shrubRow(-25.4, 15.85, -8, 15.85, 1.25, 0.8, 0.08);
  k.shrubRow(25, 13, 25, -13, 1.3, 0.85);

  // ---------- Parking east of the building and a drive behind it ----------
  k.ext(M.asphalt, 28, 66, 0, 0.03, -34, 8);
  k.ext(M.asphalt, -30, 28, 0, 0.03, -34, -19);
  k.ext(M.curb, 27.8, 66.2, 0, 0.15, 8, 8.2);
  k.stalls(31.5, 62.5, 2.8, 8);
  k.stalls(31.5, 62.5, -9.4, -4.2);
  k.stalls(31.5, 62.5, -14.6, -9.4);
  k.stalls(31.5, 62.5, -26.4, -21.2, 0.6);
  k.stalls(-20, 25, -34, -28.8, 0.55);
  for (const [z0, z1] of [[2.8, 8], [-14.6, -4.2], [-26.4, -21.2]]) {
    for (const [x0, x1] of [[28.4, 31.3], [62.7, 65.6]]) {
      k.ext(M.curb, x0, x1, 0, 0.15, z0, z1);
      k.ext(M.grass, x0 + 0.15, x1 - 0.15, 0, 0.17, z0 + 0.15, z1 - 0.15);
    }
  }
  for (const [x, z] of [[29.85, 5.4], [64.15, 5.4], [29.85, -6.8], [64.15, -6.8], [29.85, -23.8], [64.15, -23.8]]) k.tree(x, z, k.r(0.85, 1.05), 0.17);
  k.lamp(29.85, -12.4, 0, 8, 0.17);
  k.lamp(64.15, -12.4, Math.PI, 8, 0.17);
  // Landscape buffer between the lot and the plaza lawn.
  k.shrubRow(28.6, 9.4, 65.6, 9.4, 1.2, 0.95);
  for (const [x, z] of [[34, 11.8], [44.5, 12.4], [56, 11.6]]) k.tree(x, z, k.r(0.9, 1.1));
  // Street behind, with the drive in.
  k.roadX(-48, -40, { walk: 2.5, gaps1: [[30, 37], [-30, -23]] });
  k.ext(M.asphalt, 30, 37, 0, 0.03, -40, -34);
  k.ext(M.asphalt, -30, -23, 0, 0.03, -40, -34);
  for (let x = -80; x <= 120; x += 40) k.lamp(x, -38.6, -Math.PI / 2 - Math.PI, 8);

  // ---------- Neighbours and the city beyond ----------
  // Mid-rise neighbours with ribbon windows, and a hazy skyline of glass towers well behind the site.
  const ribbon = (x0, x1, z0, z1, floors, fh, wall) => {
    const h = 0.4 + floors * fh;
    k.ext(wall, x0, x1, 0, h, z0, z1);
    for (let f = 0; f < floors; f++) {
      const y = 0.4 + f * fh;
      k.ext(k.rng() < 0.25 ? M.cwLit : M.cw, x0 - 0.06, x1 + 0.06, y + 0.95, y + fh - 0.35, z0 - 0.06, z1 + 0.06);
    }
    k.flatRoof(x0, x1, z0, z1, h, { parapet: 0.9, wall });
    k.ext(M.steel, x0 + 4, x0 + 9, h + 0.06, h + 1.6, z0 + 4, z0 + 7);
  };
  const tower = (x, z, w, d, floors, mat) => {
    const fh = 3.5;
    for (let f = 0; f < floors; f++) {
      k.ext(k.rng() < 0.2 ? M.cwLit : M.cw, x - w / 2, x + w / 2, f * fh, f * fh + fh - 0.5, z - d / 2, z + d / 2);
      k.ext(mat, x - w / 2 - 0.08, x + w / 2 + 0.08, f * fh + fh - 0.5, f * fh + fh, z - d / 2 - 0.08, z + d / 2 + 0.08);
    }
    k.ext(mat, x - w / 2 + 2, x + w / 2 - 2, floors * fh, floors * fh + 4, z - d / 2 + 2, z + d / 2 - 2);
  };
  ribbon(-126, -96, -40, -14, 4, 3.8, M.stucco);
  ribbon(100, 130, -86, -58, 6, 3.7, M.stuccoGrey);
  for (const [x, z, w, d, n, m] of [
    [-300, -760, 34, 30, 16, M.trim], [-230, -820, 30, 30, 22, M.precast], [-150, -740, 30, 26, 13, M.trim],
    [-60, -800, 36, 30, 20, M.precast], [40, -780, 30, 30, 15, M.trim], [120, -820, 26, 32, 24, M.precast],
    [190, -760, 32, 28, 14, M.trim], [270, -800, 30, 26, 19, M.precast],
  ]) tower(x, z, w, d, n, m);
  k.context({
    n: 170, rMin: 70, rMax: 320, palms: 0.35,
    avoid: (x, z) => z > shore - 12 || (z > -56 && z < 30 && x > -40 && x < 72) || (x > -132 && x < -90 && z > -46 && z < -8) ||
      (x > 94 && x < 136 && z > -92 && z < -52) || Math.abs(z + 44) < 7,
  });
  return { view: { target: [-2, 10.3, 7], dist: 77, theta: -0.43, phi: 0.115 }, R: 84 };
}
