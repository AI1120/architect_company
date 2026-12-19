// 8. Renovation and change of use: a 1920s brick commercial block converted to offices. New storefronts and
// impact windows set in the old masonry openings, a glass rooftop addition with a roof terrace and screened
// rooftop units, a new glazed stair and elevator tower, and an accessible ramp to the entrance.
// A wall face with rectangular openings, built as strips of solid boxes so the openings are real reveals.
// Coordinates are local to frame F (x along the wall, y up); the skin is t deep behind the face.
function skin(k, mat, F, xa, xb, ya, yb, t, holes) {
  const ys = [...new Set([ya, yb, ...holes.flatMap((h) => [h[2], h[3]])])].filter((y) => y >= ya && y <= yb).sort((a, b) => a - b);
  for (let i = 0; i < ys.length - 1; i++) {
    const y0 = ys[i];
    const y1 = ys[i + 1];
    if (y1 - y0 < 1e-4) continue;
    const hs = holes.filter((h) => h[2] < y1 - 1e-4 && h[3] > y0 + 1e-4).sort((a, b) => a[0] - b[0]);
    let x = xa;
    for (const h of hs) {
      if (h[0] > x + 1e-4) k.box(mat, h[0] - x, y1 - y0, t, (x + h[0]) / 2, (y0 + y1) / 2, -t / 2, F);
      x = Math.max(x, h[1]);
    }
    if (xb > x + 1e-4) k.box(mat, xb - x, y1 - y0, t, (x + xb) / 2, (y0 + y1) / 2, -t / 2, F);
  }
}

// A simple standing figure for scale, facing local +z.
function person(k, x, z, ry, shirt, legs = k.M.dark, y = 0.14) {
  const { M } = k;
  const F = k.face(x, z, ry, y);
  k.box(legs, 0.14, 0.84, 0.17, -0.09, 0.42, 0, F);
  k.box(legs, 0.14, 0.84, 0.17, 0.09, 0.42, 0, F);
  k.box(shirt, 0.4, 0.6, 0.23, 0, 1.13, 0, F);
  k.box(shirt, 0.09, 0.56, 0.11, -0.25, 1.12, 0.01, F);
  k.box(shirt, 0.09, 0.56, 0.11, 0.25, 1.12, 0.01, F);
  k.box(M.timber, 0.17, 0.12, 0.17, 0, 1.47, 0, F);
  k.box(M.timber, 0.2, 0.24, 0.22, 0, 1.62, 0, F);
}

export default function build(k) {
  const { M } = k;
  k.site();
  const X0 = -20;
  const X1 = 20;
  const Z0 = -10;
  const Z1 = 10;
  const TOP = 13.0;
  const T = 0.3; // depth of the brick skin: the new windows sit 0.2 m back in the old openings
  const fl = [0.6, 4.6, 8.9];

  // ---------- The existing masonry block ----------
  k.ext(M.brick, X0 + T, X1 - T, 0, TOP, Z0 + T, Z1 - T);
  k.ext(M.precast, X0 - 0.05, X1 + 0.05, 0, 0.6, Z0 - 0.05, Z1 + 0.05); // stone base course
  const sides = k.sides(X0, X1, Z0, Z1);
  for (const [key, f] of Object.entries(sides)) {
    const long = key === 'front' || key === 'back';
    const half = long ? f.len / 2 : f.len / 2 - T;
    const Fi = f.F.clone().multiply(k.face(0, -0.2, 0));
    const holes = [];
    const bays = Math.round(f.len / 5);
    for (let b = 0; b < bays; b++) {
      const xc = -f.len / 2 + 2.5 + b * 5;
      if (key === 'front') {
        // New aluminium storefronts in the old shop openings, with kick plates and transoms.
        holes.push([xc - 1.8, xc + 1.8, 0.6, 4.0]);
        k.win(Fi, xc, 0.6, 3.6, 3.4, { surround: null, cols: xc === 2.5 ? 4 : 3, transom: 1, lit: 0.85 });
        k.box(M.frame, 3.6, 0.38, 0.1, xc, 0.79, 0, Fi);
      } else {
        holes.push([xc - 1.0, xc + 1.0, 1.2, 3.8]);
        k.win(Fi, xc, 1.2, 2.0, 2.6, { surround: null, cols: 2, transom: 1, lit: 0.6 });
        k.box(M.precast, 2.2, 0.12, 0.36, xc, 1.16, -0.12, f.F);
        k.box(M.precast, 2.3, 0.3, 0.33, xc, 3.93, -0.135, f.F);
      }
      // Upper floors: paired impact windows with precast sills and lintels.
      for (const y of [fl[1] + 0.8, fl[2] + 0.8]) {
        for (const dx of [-1.1, 1.1]) {
          const x = xc + dx;
          holes.push([x - 0.65, x + 0.65, y, y + 2.5]);
          k.win(Fi, x, y, 1.3, 2.5, { surround: null, cols: 1, transom: 1, lit: 0.55 });
          k.box(M.precast, 1.5, 0.12, 0.38, x, y - 0.04, -0.11, f.F);
          k.box(M.precast, 1.6, 0.3, 0.33, x, y + 2.63, -0.135, f.F);
        }
      }
    }
    skin(k, M.brick, f.F, -half, half, 0.6, TOP, T, holes);
  }
  // Front: brick pilasters between the bays, a storefront cornice, a frieze and the main cornice.
  for (let x = -15; x <= 15; x += 5) k.ext(M.brick, x - 0.35, x + 0.35, 0.6, TOP - 0.4, Z1, Z1 + 0.15);
  for (const x of [X0, X1 - 0.6]) k.ext(M.brick, x, x + 0.6, 0.6, TOP - 0.4, Z1, Z1 + 0.15);
  k.ext(M.precast, X0 - 0.08, X1 + 0.08, 3.98, 4.5, Z1 - 0.1, Z1 + 0.24);
  k.ext(M.precast, X0 - 0.2, X1 + 0.2, TOP - 0.4, TOP, Z0 - 0.2, Z1 + 0.2);
  k.ext(M.precast, X0 - 0.45, X1 + 0.45, TOP, TOP + 0.45, Z0 - 0.45, Z1 + 0.45);
  for (let x = X0 - 0.2; x < X1 + 0.2; x += 0.55) k.ext(M.precast, x, x + 0.22, TOP - 0.16, TOP, Z1 + 0.2, Z1 + 0.36);
  k.flatRoof(X0, X1, Z0, Z1, TOP + 0.45, { parapet: 0.75, t: 0.35, wall: M.brick, cap: M.precast });
  const roofY = TOP + 0.51;

  // ---------- Glass rooftop addition, set back 5 m behind the front parapet ----------
  const ax0 = -17;
  const ax1 = 12;
  const az0 = -8;
  const az1 = 5;
  const atop = 17.7;
  k.ext(M.dark, ax0 + 0.2, ax1 - 0.2, roofY, atop, az0 + 0.2, az1 - 0.2);
  for (const f of Object.values(k.sides(ax0, ax1, az0, az1))) {
    k.curtain(f.F, -f.len / 2, f.len / 2, roofY, atop, { fh: 4.2, slab: 0, ms: 1.45, lit: 0.75, fin: 0.28, finEvery: 2 });
  }
  k.ext(M.frame, ax0 - 0.7, ax1 + 0.7, atop, atop + 0.38, az0 - 0.7, az1 + 0.9);
  k.ext(M.roofFlat, ax0 - 0.66, ax1 + 0.66, atop + 0.38, atop + 0.42, az0 - 0.66, az1 + 0.86);
  // Roof terrace: timber deck, planters, tables and umbrellas, glass guard behind the parapet.
  k.ext(M.deck, X0 + 0.36, X1 - 0.36, roofY, roofY + 0.1, az1, Z1 - 0.36);
  const ty = roofY + 0.1;
  for (const [x0, x1] of [[-19.4, -15.6], [-12.6, -8.4], [-1.8, 1.8], [8.4, 12.6], [15.6, 19.4]]) {
    k.ext(M.stuccoDark, x0, x1, ty, ty + 0.6, 8.5, 9.5);
    let x = x0 + 0.45;
    while (x < x1 - 0.3) {
      k.shrub(x, 9.0 + k.r(-0.12, 0.12), k.r(0.5, 0.75), ty + 0.5);
      x += k.r(0.6, 1.0);
    }
  }
  k.railGlass(X0 + 0.4, X1 - 0.4, Z1 - 0.32, Z1 - 0.28, TOP + 0.45 + 0.82, 0.4);
  for (const [x, z] of [[-11, 6.8], [-4.5, 7.0], [4.5, 6.8]]) {
    k.ext(M.white, x - 0.45, x + 0.45, ty + 0.72, ty + 0.76, z - 0.45, z + 0.45);
    k.ext(M.frame, x - 0.03, x + 0.03, ty, ty + 2.35, z - 0.03, z + 0.03);
    k.ext(M.awning, x - 1.25, x + 1.25, ty + 2.2, ty + 2.28, z - 1.25, z + 1.25);
    k.ext(M.awning, x - 0.75, x + 0.75, ty + 2.28, ty + 2.4, z - 0.75, z + 0.75);
    for (const dx of [-0.8, 0.8]) k.ext(M.frame, x + dx - 0.22, x + dx + 0.22, ty, ty + 0.45, z - 0.22, z + 0.22);
  }
  // Pergola over the east end of the terrace.
  for (const x of [13.2, 18.8]) for (const z of [5.6, 8.0]) k.ext(M.steel, x - 0.08, x + 0.08, ty, ty + 2.9, z - 0.08, z + 0.08);
  for (const z of [5.6, 8.0]) k.ext(M.steel, 12.9, 19.1, ty + 2.9, ty + 3.1, z - 0.1, z + 0.1);
  for (let x = 13.1; x <= 19; x += 0.45) k.ext(M.timber, x - 0.05, x + 0.05, ty + 3.1, ty + 3.26, 5.2, 8.4);
  // New rooftop units for the all-new MEP, behind a louvred screen.
  k.ext(M.louvre, 13.2, 19.4, roofY, roofY + 2.0, -9.4, -9.3);
  k.ext(M.louvre, 13.2, 19.4, roofY, roofY + 2.0, -0.6, -0.5);
  k.ext(M.louvre, 13.1, 13.2, roofY, roofY + 2.0, -9.4, -0.5);
  for (const z of [-7.6, -4.9, -2.3]) {
    k.ext(M.alum, 14.4, 18.4, roofY, roofY + 1.35, z - 0.95, z + 0.95);
    for (const x of [15.4, 17.4]) k.ext(M.dark, x - 0.55, x + 0.55, roofY + 1.35, roofY + 1.4, z - 0.55, z + 0.55);
  }

  // ---------- New stair and elevator tower on the east side ----------
  const tx0 = X1;
  const tx1 = 25.6;
  const tz0 = -7;
  const tzs = -3.2; // elevator shaft behind, glazed stair in front
  const tz1 = 1.9;
  const ttop = 19.0;
  k.ext(M.stuccoDark, tx0, tx1, 0, ttop, tz0, tzs);
  for (let z = tz0 + 1.25; z < tzs - 0.3; z += 1.25) k.ext(M.frame, tx1, tx1 + 0.03, 0.4, ttop - 0.2, z - 0.02, z + 0.02);
  for (let y = 3.2; y < ttop; y += 3.2) k.ext(M.frame, tx1, tx1 + 0.03, y - 0.02, y + 0.02, tz0 + 0.1, tzs - 0.1);
  k.ext(M.stuccoDark, tx0, tx1 + 0.3, ttop, ttop + 0.45, tz0 - 0.3, tz1 + 0.3);
  // Switchback stair seen through the glass: flights, half landings, floor landings, handrails.
  const levels = [0.14, 4.6, 8.9, roofY];
  const sxA = 21.6;
  const sxB = 24.2;
  for (let i = 0; i < levels.length - 1; i++) {
    const ya = levels[i];
    const yb2 = levels[i + 1];
    const ym = (ya + yb2) / 2;
    k.member(M.concrete, sxA, ya - 0.12, 1.0, sxA, ym - 0.12, -2.0, 2.1, 0.24);
    k.ext(M.concrete, tx0 + 0.3, tx1 - 0.3, ym - 0.25, ym, -3.15, -2.0);
    k.ext(M.lamp, tx0 + 0.8, tx1 - 0.8, ym - 0.29, ym - 0.25, -2.8, -2.6);
    k.member(M.concrete, sxB, ym - 0.12, -2.0, sxB, yb2 - 0.12, 1.0, 2.1, 0.24);
    k.ext(M.concrete, tx0 + 0.3, tx1 - 0.3, yb2 - 0.25, yb2, 1.0, 1.75);
    k.member(M.steel, sxA + 1.0, ya + 0.9, 1.0, sxA + 1.0, ym + 0.9, -2.0, 0.05, 0.05);
    k.member(M.steel, sxB - 1.0, ym + 0.9, -2.0, sxB - 1.0, yb2 + 0.9, 1.0, 0.05, 0.05);
  }
  for (let y = 3.0; y < ttop; y += 4.3) k.ext(M.lamp, 22.4, 23.4, y, y + 0.08, tzs, tzs + 0.06);
  k.ext(M.sidewalk, tx0 + 0.06, 29.4, 0, 0.12, tz1, Z1); // path from the stair door to the street
  // Glazing: transparent glass on a slim frame.
  k.ext(M.railGlass, tx0 + 0.05, tx1 - 0.05, 0.05, ttop, tz1 - 0.05, tz1 - 0.02);
  k.ext(M.railGlass, tx1 - 0.05, tx1 - 0.02, 0.05, ttop, tzs + 0.05, tz1 - 0.05);
  for (let x = tx0 + 0.05; x <= tx1; x += (tx1 - tx0 - 0.1) / 4) k.ext(M.frame, x - 0.05, x + 0.05, 0, ttop, tz1 - 0.08, tz1);
  for (let z = tzs + 0.05; z <= tz1; z += (tz1 - tzs - 0.1) / 4) k.ext(M.frame, tx1 - 0.08, tx1, 0, ttop, z - 0.05, z + 0.05);
  for (const y of [0.05, 4.4, 8.7, roofY - 0.2, ttop - 0.05]) {
    k.ext(M.frame, tx0, tx1, y - 0.06, y + 0.06, tz1 - 0.09, tz1 + 0.01);
    k.ext(M.frame, tx1 - 0.09, tx1 + 0.01, y - 0.06, y + 0.06, tzs, tz1);
  }
  k.ext(M.frame, 23.6, 25.2, 0.05, 2.45, tz1 - 0.04, tz1 + 0.04); // exit door

  // ---------- Entrance: landing, steps, canopy and the accessible ramp ----------
  const walkY = 0.14;
  k.ext(M.concrete, 0.0, 5.0, 0, 0.6, Z1 + 0.06, 11.9);
  for (let s = 0; s < 2; s++) k.ext(M.concrete, 0.4, 4.6, 0, 0.6 - (s + 1) * 0.153, 11.9 + s * 0.32, 12.22 + s * 0.32);
  // Ramp, 1:16, running east along the facade from the sidewalk up to the landing.
  const rx0 = 5.0;
  const rx1 = 12.8;
  const rz0 = Z1 + 0.25;
  const rz1 = 11.9;
  k.member(M.concrete, rx1 + 0.2, walkY - 0.31, (rz0 + rz1) / 2, rx0, 0.6 - 0.3, (rz0 + rz1) / 2, rz1 - rz0, 0.6);
  k.member(M.concrete, rx1, walkY + 0.02, rz1 + 0.1, rx0, 0.62, rz1 + 0.1, 0.2, 0.3); // curb on the open side
  for (const z of [rz0 + 0.05, rz1 + 0.12]) {
    k.member(M.steel, rx1 + 0.3, walkY + 0.86, z, rx0, 0.6 + 0.86, z, 0.05, 0.05);
    k.member(M.steel, rx1 + 0.3, walkY + 0.5, z, rx0, 0.6 + 0.5, z, 0.03, 0.03);
    for (let x = rx0 + 0.4; x <= rx1 + 0.3; x += 1.6) {
      const y = 0.6 + ((x - rx0) / (rx1 - rx0)) * (walkY - 0.6);
      k.ext(M.steel, x - 0.025, x + 0.025, y, y + 0.88, z - 0.025, z + 0.025);
    }
  }
  for (const x of [0.15, 4.85]) k.ext(M.steel, x - 0.025, x + 0.025, 0.6, 1.5, 11.85, 11.9);
  k.member(M.steel, 0.15, 1.46, 11.87, 0.15, 1.46, Z1 + 0.2, 0.05, 0.05);
  k.ext(M.steel, 0.0, 5.0, 3.78, 3.92, Z1 + 0.24, 12.3);
  for (const x of [0.4, 4.6]) k.member(M.steel, x, 3.92, 12.2, x, 6.4, Z1 + 0.02, 0.04, 0.04);
  k.ext(M.lamp, 1.5, 3.5, 3.74, 3.78, 11.0, 11.3);

  // ---------- Street ----------
  // Street lengths are kept finite: boxes thousands of metres long rasterise as stray lines when seen end-on.
  const SX = 700;
  k.ext(M.sidewalk, -SX, SX, 0, walkY, Z1, 16.8);
  k.roadX(17, 26, { x0: -SX, x1: SX, walk: 0 });
  k.ext(M.sidewalk, -SX, SX, 0, walkY, 26.2, 31);
  const parked = [-58, -51.5, -45, -32, -25.5, -12, -5.5, 8, 21, 27.5, 41, 47.5];
  for (const x of parked) k.car(x + k.r(-0.4, 0.4), 18.25, k.r(-0.02, 0.02));
  k.car(-16, 20.9, 0);
  k.car(33, 24.1, Math.PI);
  k.car(-38, 24.1, Math.PI);
  for (const x of [-24, 30]) k.palm(x, 15.6, k.r(1.0, 1.1), 0);
  for (const x of [-46, -36, 40, 50]) k.tree(x, 15.6, k.r(0.85, 1.0));
  for (const x of [-31, -13.5, 7.6, 26.5]) k.lamp(x, 16.25, -Math.PI / 2, 8);
  for (const x of [-9, 11]) {
    k.ext(M.timber, x - 1.0, x + 1.0, walkY + 0.42, walkY + 0.48, 15.7, 16.2);
    k.ext(M.frame, x - 0.95, x + 0.95, walkY, walkY + 0.42, 15.85, 16.05);
  }
  // A cafe in the two west shopfronts: fabric awnings and sidewalk tables.
  for (const xc of [-17.5, -12.5]) {
    k.member(M.awning, xc, 3.95, Z1 + 0.25, xc, 3.25, Z1 + 1.65, 3.7, 0.06);
    k.ext(M.awning, xc - 1.85, xc + 1.85, 3.0, 3.28, Z1 + 1.62, Z1 + 1.68);
  }
  for (const x of [-18.6, -16.2, -13.8, -11.4]) {
    const z = 13.4 + k.r(-0.2, 0.2);
    k.ext(M.frame, x - 0.03, x + 0.03, walkY, walkY + 0.72, z - 0.03, z + 0.03);
    k.ext(M.white, x - 0.38, x + 0.38, walkY + 0.72, walkY + 0.76, z - 0.38, z + 0.38);
    for (const dx of [-0.62, 0.62]) {
      k.ext(M.frame, x + dx - 0.2, x + dx + 0.2, walkY + 0.42, walkY + 0.46, z - 0.2, z + 0.2);
      k.ext(M.frame, x + dx + (dx < 0 ? -0.2 : 0.16), x + dx + (dx < 0 ? -0.16 : 0.2), walkY + 0.46, walkY + 0.86, z - 0.2, z + 0.2);
      for (const sx of [-0.17, 0.17]) for (const sz of [-0.17, 0.17]) k.ext(M.frame, x + dx + sx - 0.015, x + dx + sx + 0.015, walkY, walkY + 0.42, z + sz - 0.015, z + sz + 0.015);
    }
  }
  // Street life: a few people on the sidewalks and the roof terrace.
  person(k, -8.6, 13.2, 1.5, M.white);
  person(k, -7.9, 13.6, 1.4, M.awning, M.frame);
  person(k, 6.2, 14.6, -2.9, M.carTail);
  person(k, 15.5, 12.8, -1.6, M.paint, M.frame);
  person(k, 2.5, 13.2, 3.0, M.dark, M.stuccoGrey);
  person(k, -22, 28.2, -1.5, M.yellow);
  person(k, 12, 28.6, 1.6, M.white, M.awning);
  person(k, 3, 9.2, 0, M.frame, M.dark, roofY + 0.1);
  person(k, -6, 7.4, 2.6, M.white, M.frame, roofY + 0.1);
  // Far side: a small park.
  for (const [x, z, s] of [[-40, 37, 1.1], [-26, 40, 1.0], [-58, 39, 1.05], [70, 40, 1.0]]) k.tree(x, z, s);
  for (const [x, z] of [[-33, 33], [-14, 34], [-52, 34.5]]) k.palm(x, z, k.r(0.9, 1.05), 2 + Math.floor(k.r(0, 2)));

  // ---------- Neighbours, parking behind, the city beyond ----------
  k.ctxBlock(-52, -27, -10, 9, 2, 4.2, M.stuccoCream, { lit: 0.5, ww: 2.0 });
  k.ctxBlock(30, 54, -10, 9, 3, 3.8, M.stuccoGrey);
  k.ctxBlock(-82, -56, -8, 9, 3, 3.6, M.stucco);
  k.ctxBlock(58, 84, -8, 9, 2, 4.2, M.stucco, { ww: 2.4 });
  k.ext(M.asphalt, -46, 50, 0, 0.03, -42, -14);
  k.stalls(-44, 48, -21, -16, 0.6);
  k.stalls(-44, 48, -38, -33, 0.55);
  // The neighbourhood behind: a back street, a row of low blocks, a taller row further off in the haze.
  k.roadX(-52, -45, { x0: -300, x1: 300, walk: 2, center: 'dash' });
  const bg = [];
  const walls = [M.stuccoCream, M.stucco, M.brick, M.stuccoGrey, M.precast, M.stucco];
  let x = -150;
  let i = 0;
  while (x < 150) {
    const w = k.r(20, 30);
    k.ctxBlock(x, x + w, -78, -56 - k.r(0, 3), 2, 3.6 + k.r(0, 0.6), walls[i++ % walls.length], { lit: 0.45, ww: 1.8 });
    bg.push([x - 2, x + w + 2, -80, -53]);
    x += w + k.r(8, 16);
  }
  x = -220;
  while (x < 220) {
    const w = k.r(24, 36);
    const z0 = -k.r(150, 165);
    k.ctxBlock(x, x + w, z0, z0 + k.r(18, 26), 2 + Math.floor(k.r(0, 2)), 3.6, walls[i++ % walls.length], { lit: 0.4 });
    bg.push([x - 2, x + w + 2, z0 - 2, z0 + 28]);
    x += w + k.r(14, 30);
  }
  k.context({
    n: 240,
    rMin: 70,
    rMax: 320,
    palms: 0.35,
    avoid: (px, pz) => (Math.abs(px) < 100 && pz > -56 && pz < 45) || (pz > -55 && pz < -42) || bg.some((r) => px > r[0] && px < r[1] && pz > r[2] && pz < r[3]),
  });
  return { view: { target: [2, 8, 4], dist: 84, theta: 0.36, phi: 0.2 }, R: 64 };
}
