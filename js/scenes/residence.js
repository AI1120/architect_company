// 7. Custom residence: a long upper floor carried 15 m out on storey-deep steel trusses, 6 m of it over the water;
// green roofs on both levels; a raised pool terrace with an infinity edge to the bay; a dock and a boat.

// A simple standing figure for scale, facing local +z.
function person(k, x, z, ry, y, shirt, legs = k.M.dark) {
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

// Pool lounger, feet toward +z.
function lounger(k, x, z, y) {
  const { M } = k;
  k.ext(M.white, x - 0.36, x + 0.36, y + 0.27, y + 0.37, z - 0.35, z + 0.95);
  k.member(M.white, x, y + 0.37, z - 0.32, x, y + 0.88, z - 0.98, 0.72, 0.1);
  for (const sx of [-0.3, 0.3]) for (const sz of [-0.3, 0.88]) k.ext(M.frame, x + sx - 0.025, x + sx + 0.025, y, y + 0.28, z + sz - 0.025, z + sz + 0.025);
}

function umbrella(k, x, z, y, mat) {
  const { M } = k;
  k.ext(M.frame, x - 0.03, x + 0.03, y, y + 2.45, z - 0.03, z + 0.03);
  k.ext(M.frame, x - 0.3, x + 0.3, y, y + 0.06, z - 0.3, z + 0.3);
  k.ext(mat, x - 1.35, x + 1.35, y + 2.25, y + 2.33, z - 1.35, z + 1.35);
  k.ext(mat, x - 0.9, x + 0.9, y + 2.33, y + 2.45, z - 0.9, z + 0.9);
  k.ext(mat, x - 0.4, x + 0.4, y + 2.45, y + 2.55, z - 0.4, z + 0.4);
}

export default function build(k) {
  const { M } = k;
  const shore = 8;
  const fy = 0.9; // finished floor and terrace level, raised above flood level
  k.site({ shore, far: 320 });

  // ---------- Raised terrace with an infinity pool spilling toward the bay ----------
  const tz1 = shore - 0.6; // the terrace front sits on the seawall line
  const px0 = -19;
  const px1 = -7;
  const pz0 = 3.2;
  k.ext(M.precast, -22, 6, 0, 0.6, -15, tz1);
  k.ext(M.paver, -22, 6, 0.6, fy, -15, pz0);
  k.ext(M.paver, -22, px0, 0.6, fy, pz0, tz1);
  k.ext(M.paver, px1, 6, 0.6, fy, pz0, tz1);
  k.ext(M.pool, px0, px1, 0.25, fy - 0.05, pz0, tz1 - 0.04);
  k.ext(M.pool, px0, px1, 0.32, fy - 0.05, tz1 - 0.04, tz1 + 0.05); // water sheeting over the vanishing edge
  // Coping: round the pool, along the terrace edge and down the sides.
  k.ext(M.trim, px0 - 0.4, px1 + 0.4, fy - 0.03, fy + 0.04, pz0 - 0.4, pz0);
  k.ext(M.trim, px0 - 0.4, px0, fy - 0.03, fy + 0.04, pz0, tz1 + 0.05);
  k.ext(M.trim, px1, px1 + 0.4, fy - 0.03, fy + 0.04, pz0, tz1 + 0.05);
  k.ext(M.trim, -22.06, px0 - 0.4, fy - 0.03, fy + 0.04, tz1 - 0.35, tz1 + 0.05);
  k.ext(M.trim, px1 + 0.4, 6.06, fy - 0.03, fy + 0.04, tz1 - 0.35, tz1 + 0.05);
  k.ext(M.trim, -22.06, -21.7, fy - 0.03, fy + 0.04, -15.05, tz1 - 0.35);
  k.ext(M.trim, 5.7, 6.06, fy - 0.03, fy + 0.04, -15.05, 3.0);
  k.ext(M.trim, 5.7, 6.06, fy - 0.03, fy + 0.04, 6.4, tz1 - 0.35);
  // Steps down to the side lawn and the dock.
  k.ext(M.precast, 6, 6.36, 0, 0.6, 3.0, 6.4);
  k.ext(M.precast, 6.36, 6.72, 0, 0.3, 3.0, 6.4);
  // Glass guard along the terrace edge, open at the vanishing edge.
  k.railGlass(px1 + 0.5, 5.6, tz1 - 0.22, tz1 - 0.18, fy + 0.04, 1.0);
  k.railGlass(-21.6, px0 - 0.5, tz1 - 0.22, tz1 - 0.18, fy + 0.04, 1.0);
  // Loungers and umbrellas behind the pool.
  for (const x of [-17.6, -16.3, -13.2, -11.9]) lounger(k, x + k.r(-0.05, 0.05), 1.5, fy);
  umbrella(k, -14.75, 1.7, fy, M.white);
  umbrella(k, -9.6, 1.9, fy, M.white);

  // ---------- Ground floor: white stucco volume, glazed to the terrace under a deep overhang ----------
  const gz0 = -14;
  const gz1 = -2;
  const gy1 = 4.7;
  k.ext(M.stucco, -21, 5, fy, gy1, gz0, gz1 - 0.3);
  k.ext(M.stucco, -21, -20.3, fy, gy1, gz1 - 0.3, gz1 + 0.25);
  k.ext(M.stucco, -5.5, -4.6, fy, gy1, gz1 - 0.3, gz1 + 0.25); // pier under the west truss
  k.ext(M.stucco, 4.3, 5, fy, gy1, gz1 - 0.3, gz1 + 0.25);
  const Gf = k.face(0, gz1, 0);
  k.curtain(Gf, -20.3, -5.5, fy, gy1, { fh: 3.8, slab: 0, ms: 2.5, glass: 'glass', lit: 0.75 });
  k.curtain(Gf, -4.6, 4.3, fy, gy1, { fh: 3.8, slab: 0, ms: 2.2, glass: 'glass', lit: 0.85 });
  // West end: a tall slot window and timber screen.
  const W = k.face(-21, -8, -Math.PI / 2);
  k.win(W, -3.2, fy + 0.4, 1.1, 3.0, { surround: null, cols: 1 });
  k.win(W, 3.5, fy + 0.9, 3.6, 2.0, { surround: null, cols: 3 });
  // Roof slab over the ground floor, overhanging the terrace by 2.6 m, planted as a green roof.
  const ry0 = gy1;
  const ry1 = gy1 + 0.45;
  k.ext(M.trim, -21.5, -5.06, ry0, ry1, gz0 - 0.5, gz1 + 2);
  k.ext(M.trim, -21.5, -5.06, ry1, ry1 + 0.16, gz1 + 1.84, gz1 + 2);
  k.ext(M.trim, -21.5, -21.34, ry1, ry1 + 0.16, gz0 - 0.5, gz1 + 1.84);
  k.ext(M.trim, -21.34, -5.06, ry1, ry1 + 0.16, gz0 - 0.5, gz0 - 0.34);
  k.ext(M.roofFlat, -21.34, -5.07, ry1, ry1 + 0.05, gz0 - 0.34, gz1 + 1.84);
  k.ext(M.grass, -20.8, -5.6, ry1, ry1 + 0.12, gz0 + 0.2, gz1 + 1.3);
  for (let i = 0; i < 22; i++) k.shrub(k.r(-20.4, -6), k.r(gz0 + 0.6, gz1 + 1), k.r(0.25, 0.55), ry1 + 0.06);

  // ---------- Upper floor: a 30 m bar on storey-deep steel trusses, 18 m of it cantilevered, 8 m over the water ----------
  const bx0 = -5;
  const bx1 = 5;
  const bz0 = gz0;
  const bz1 = 16;
  const by0 = gy1;
  const yb = by0 + 0.65; // top of the bottom chord
  const yt = 8.35; // underside of the top chord
  const by1 = 9.05;
  k.ext(M.dark, bx0 + 0.65, bx1 - 0.65, yb, yt, bz0 + 0.4, bz1 - 0.65);
  k.ext(M.wood, bx0 + 0.25, bx1 - 0.25, by0 + 0.05, yb, bz0 + 0.25, bz1 - 0.25); // timber soffit
  k.ext(M.trim, bx0 + 0.25, bx1 - 0.25, yt, by1 - 0.15, bz0 + 0.25, bz1 - 0.25);
  // Chords: deep steel fascia beams round the floor and the roof.
  const S = M.alum; // painted steel, light grey
  for (const [y0, y1] of [[by0, yb], [yt, by1]]) {
    k.ext(S, bx0, bx0 + 0.25, y0, y1, bz0, bz1);
    k.ext(S, bx1 - 0.25, bx1, y0, y1, bz0, bz1);
    k.ext(S, bx0 + 0.25, bx1 - 0.25, y0, y1, bz1 - 0.25, bz1);
    k.ext(S, bx0 + 0.25, bx1 - 0.25, y0, y1, bz0, bz0 + 0.25);
  }
  // Truss verticals and diagonals on both long sides, symmetric about the support line at z = -1.
  const sup = gz1;
  for (const x of [bx0 + 0.125, bx1 - 0.125]) {
    for (let i = 0; i <= 10; i++) {
      const z = Math.min(bz1 - 0.16, Math.max(bz0 + 0.16, bz0 + i * 3));
      k.ext(S, x - 0.125, x + 0.125, yb, yt, z - 0.16, z + 0.16);
      if (i === 10) continue;
      const za = bz0 + i * 3;
      const zb = za + 3;
      if (za >= sup) k.member(S, x, yt, za, x, yb, zb, 0.25, 0.22);
      else k.member(S, x, yb, za, x, yt, zb, 0.25, 0.22);
    }
  }
  // Behind the truss: floor-to-ceiling glass over the cantilever, timber over the backspan.
  const Ww = k.face(bx0 + 0.45, 0, -Math.PI / 2);
  const We = k.face(bx1 - 0.45, 0, Math.PI / 2);
  k.curtain(Ww, sup + 0.2, bz1 - 0.3, yb, yt, { fh: 3, slab: 0, ms: 1.5, glass: 'glass', lit: 0.85 });
  k.curtain(We, -(bz1 - 0.3), -(sup + 0.2), yb, yt, { fh: 3, slab: 0, ms: 1.5, glass: 'glass', lit: 0.85 });
  k.ext(M.wood, bx0 + 0.4, bx0 + 0.55, yb, yt, bz0 + 0.25, sup + 0.2);
  k.ext(M.wood, bx1 - 0.55, bx1 - 0.4, yb, yt, bz0 + 0.25, sup + 0.2);
  for (const z of [-12.5, -6.5]) {
    k.win(k.face(bx0 + 0.4, z, -Math.PI / 2), 0, yb + 0.35, 2.4, 2.1, { surround: null, cols: 2, lit: 0.6 });
    k.win(k.face(bx1 - 0.4, z, Math.PI / 2), 0, yb + 0.35, 2.4, 2.1, { surround: null, cols: 2, lit: 0.6 });
  }
  // Glazed end over the water, framed by the chords and end posts.
  k.curtain(k.face(0, bz1 - 0.45, 0), bx0 + 0.4, bx1 - 0.4, yb, yt, { fh: 3, slab: 0, ms: 2.3, glass: 'glass', lit: 0.9 });
  k.ext(S, bx0 + 0.25, bx0 + 0.5, yb, yt, bz1 - 0.3, bz1);
  k.ext(S, bx1 - 0.5, bx1 - 0.25, yb, yt, bz1 - 0.3, bz1);
  k.ext(M.wood, bx0 + 0.25, bx1 - 0.25, yb, yt, bz0 + 0.1, bz0 + 0.4);
  // Recessed downlights in the soffit.
  for (let z = gz1 + 1.6; z < bz1 - 0.8; z += 2.4) for (const x of [-2.6, 2.6]) k.ext(M.lamp, x - 0.12, x + 0.12, by0 + 0.01, by0 + 0.07, z - 0.12, z + 0.12);
  // Green roof on the bar: gravel margin, sedum, clumps of grasses.
  k.ext(M.roofFlat, bx0 + 0.25, bx1 - 0.25, by1 - 0.15, by1 - 0.1, bz0 + 0.25, bz1 - 0.25);
  k.ext(M.grass, bx0 + 0.7, bx1 - 0.7, by1 - 0.15, by1 - 0.02, bz0 + 0.7, bz1 - 0.7);
  for (let i = 0; i < 24; i++) k.shrub(k.r(bx0 + 1, bx1 - 1), k.r(bz0 + 1, bz1 - 1), k.r(0.25, 0.5), by1 - 0.08);

  // Outdoor living room under the cantilever.
  const sofa = (x0, x1, z0, z1) => {
    k.ext(M.white, x0, x1, fy, fy + 0.42, z0, z1);
    k.ext(M.paint, x0 + 0.05, x1 - 0.05, fy + 0.42, fy + 0.5, z0 + 0.05, z1 - 0.05);
  };
  k.ext(M.awning, -3.6, 2.4, fy, fy + 0.02, 0.6, 5.0);
  sofa(-3.4, 2.2, 0.7, 1.55);
  sofa(-3.4, -2.55, 1.55, 4.4);
  k.ext(M.wood, -1.6, 0.6, fy, fy + 0.4, 2.3, 3.5);
  // Dining table and chairs.
  k.ext(M.wood, 1.2, 3.6, fy + 0.72, fy + 0.78, 4.4, 5.4);
  for (const [x, z] of [[1.4, 4.5], [3.4, 4.5], [1.4, 5.3], [3.4, 5.3]]) k.ext(M.frame, x - 0.04, x + 0.04, fy, fy + 0.72, z - 0.04, z + 0.04);
  for (const x of [1.7, 2.4, 3.1]) {
    for (const z of [4.0, 5.8]) {
      k.ext(M.frame, x - 0.24, x + 0.24, fy + 0.42, fy + 0.47, z - 0.24, z + 0.24);
      k.ext(M.frame, x - 0.24, x + 0.24, fy + 0.47, fy + 0.95, z + (z < 5 ? -0.24 : 0.2), z + (z < 5 ? -0.2 : 0.24));
      k.ext(M.frame, x - 0.03, x + 0.03, fy, fy + 0.42, z - 0.03, z + 0.03);
    }
  }
  person(k, -10.6, 2.4, 0.6, fy, M.white, M.frame);
  person(k, 3.9, 6.4, -2.4, fy, M.awning);

  // ---------- Dock along the seawall, the boat moored under the tip of the cantilever ----------
  k.ext(M.deck, -7, 11, 0.12, 0.32, shore, shore + 2.4);
  for (let x = -6.7; x < 11; x += 3.0) for (const z of [shore + 0.3, shore + 2.1]) k.ext(M.pile, x - 0.15, x + 0.15, -2.4, 0.8, z - 0.15, z + 0.15);
  k.boat(1.5, shore + 4.1, 0);
  // Stepping stones from the terrace steps to the dock.
  for (let i = 0; i < 9; i++) {
    const x = 7.4 + i * 1.05;
    const z = 4.6 + Math.min(i, 3) * 0.7;
    k.ext(M.paver, x - 0.42, x + 0.42, 0, 0.05, z - 0.3, z + 0.3);
  }

  // ---------- Planting ----------
  k.palm(8.6, 1.4, 0.95, 3);
  k.palm(11.4, 3.4, 1.05, 2);
  k.palm(14.2, 1.2, 0.9, 3);
  k.palm(-28, -19, 1.0, 0);
  k.palm(-24.6, -16.5, 1.08, 1);
  k.palm(9.4, -8, 1.0, 1);
  k.palm(9.0, -14.5, 0.92, 0);
  k.palm(-12, -19.5, 1.05, 1);
  k.palm(-4, -20.5, 0.95, 0);
  // Foundation planting along the terrace walls, irregular like a real bed.
  k.ext(M.bark, -24.6, -22, 0, 0.04, -15.5, 7.4);
  let z = -14.8;
  while (z < 6.8) {
    k.shrub(-22.8 + k.r(-0.3, 0.3), z, k.r(0.55, 1.25));
    if (k.rng() < 0.45) k.shrub(-23.9 + k.r(-0.2, 0.2), z + k.r(-0.4, 0.4), k.r(0.4, 0.7));
    z += k.r(0.7, 2.1);
  }
  z = -14.5;
  while (z < 2.4) {
    k.shrub(6.7 + k.r(-0.2, 0.25), z, k.r(0.6, 1.1));
    z += k.r(0.8, 1.7);
  }
  for (const [x, zz, s] of [[-24, 4, 0.9], [-25.4, 2.6, 1.1], [-27.2, 1.6, 0.8], [10.2, 2.0, 1.0], [8.2, 3.0, 0.7], [12.4, 4.4, 0.85]]) k.shrub(x, zz, s);
  // Motor court and garden behind the house.
  k.ext(M.paver, -6, 12, 0, 0.05, -31, -15);
  k.car(3.5, -22, Math.PI / 2 + 0.1);
  k.car(-1.2, -23.5, Math.PI / 2 - 0.05);
  k.tree(-30, -20, 1.25);
  k.tree(17, -22, 1.1);
  k.tree(-14, -30, 1.05);
  k.ext(M.hedge, -34, 22, 0, 2.0, -35, -34);
  k.ext(M.hedge, -34, -33, 0, 1.8, -34, 6);
  k.ext(M.hedge, 27, 28, 0, 1.8, -34, 6);

  // ---------- Neighbours and the island beyond ----------
  k.ctxHouse(-60, -8, 0, 22, 14, 6.8, M.roofTile);
  k.ext(M.deck, -64, -56, 0.12, 0.32, shore, shore + 2.4);
  k.ctxHouse(54, -9, 0, 18, 13, 6.6, M.roofMetal);
  k.ext(M.deck, 50, 58, 0.12, 0.32, shore, shore + 2.4);
  k.boat(54, shore + 4.1, Math.PI);
  for (const [x, zz, r, m] of [[-75, -62, 0, M.roofTile], [-42, -64, 0.05, M.roofMetal], [-8, -66, -0.03, M.roofTile], [26, -63, 0, M.roofTile], [60, -65, 0.04, M.roofMetal]]) {
    k.ctxHouse(x, zz, Math.PI + r, 18, 12, 6.4, m, x % 3 ? M.stucco : M.stuccoCream);
  }
  // Trees and palms on the lot lines, half screening the neighbours.
  for (const [x, zz, s] of [[34, -2, 1.15], [37.5, -9, 1.3], [33, -15, 1.0], [-38, -6, 1.2], [-41, -13, 1.05]]) k.tree(x, zz, s);
  for (const [x, zz, s, v] of [[36, 3, 1.0, 2], [31.5, -6, 0.9, 1], [-37, 2, 1.0, 3], [-43, -2, 1.1, 0]]) k.palm(x, zz, s, v);
  k.roadX(-54, -47, { x0: -300, x1: 600, walk: 1.6, center: 'none' });
  k.context({
    n: 170,
    rMin: 38,
    rMax: 260,
    palms: 0.42,
    avoid: (x, zz) => zz > shore - 4 || (x > -36 && x < 30 && zz > -36) || (zz > -57 && zz < -44) || (Math.abs(x + 60) < 14 && zz > -18) || (Math.abs(x - 54) < 12 && zz > -18) || (zz < -55 && zz > -74),
  });
  return { view: { target: [-3, 4.5, 3], dist: 63, theta: -0.8, phi: 0.17 }, R: 48 };
}
