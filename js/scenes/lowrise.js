// 6. Low-rise office: four stories of mass timber (glulam columns and beams, CLT floors). On the south face the
// frame stands outside full-height glass, carrying deep floor overhangs and aluminium sunshades; east and west get
// vertical fins. A timber canopy marks the entry off a drop-off drive; solar panels on the roof; parking to the side.
import * as THREE from '../lib/three.js';

export default function build(k) {
  const { M } = k;
  k.site();
  const X0 = -24;
  const X1 = 24;
  const Z0 = -11;
  const Z1 = 11;
  const lv = [0.15, 4.65, 8.85, 13.05, 17.25]; // ground, floors 2 to 4, roof
  const top = lv[4];
  const ZC = 12.7; // centre line of the exterior glulam frame
  const s = k.sides(X0, X1, Z0, Z1);

  // ---------- Building pad and plaza ----------
  k.ext(M.sidewalk, X0 - 6, X1 + 5.5, 0, 0.15, Z0 - 4, 21);

  // ---------- Envelope ----------
  k.ext(M.dark, X0 + 0.25, X1 - 0.25, lv[0], top - 0.05, Z0 + 0.25, Z1 - 0.25);
  k.curtain(s.front.F, X0, X1, lv[0], lv[1], { fh: 4.5, slab: 0, ms: 1.5, lit: 0.85 });
  k.curtain(s.front.F, X0, X1, lv[1], top, { fh: 4.2, slab: 0, ms: 1.5, lit: 0.6 });
  const side = { fh: 4.2, slab: 0.55, slabMat: M.timber, ms: 1.5, lit: 0.55 };
  k.curtain(s.back.F, X0, X1, lv[0], lv[1], { ...side, fh: 4.5, slab: 0 });
  k.curtain(s.back.F, X0, X1, lv[1], top, side);
  for (const f of [s.left, s.right]) {
    k.curtain(f.F, Z0, Z1, lv[0], lv[1], { ...side, fh: 4.5, slab: 0, fin: 0.55, finEvery: 1 });
    k.curtain(f.F, Z0, Z1, lv[1], top, { ...side, fin: 0.55, finEvery: 1 });
  }

  // ---------- Exposed glulam frame on the south face ----------
  // CLT floor plates run out past the glass as 2 m overhangs: concrete topping and white fascia over the timber.
  for (let f = 1; f <= 4; f++) {
    const y = lv[f];
    k.ext(M.precast, X0 - 0.6, X1 + 0.6, y - 0.14, y, Z1 - 0.3, 13.05);
    k.ext(M.timber, X0 - 0.55, X1 + 0.55, y - 0.36, y - 0.14, Z1 - 0.3, 13.0);
    k.ext(M.timber, X0 - 0.25, X1 + 0.25, y - 0.92, y - 0.36, ZC - 0.22, ZC + 0.22); // edge beam
  }
  for (let i = 0; i <= 8; i++) {
    const x = X0 + 6 * i;
    k.ext(M.timber, x - 0.26, x + 0.26, lv[0], top - 0.36, ZC - 0.26, ZC + 0.26);
    k.ext(M.steel, x - 0.34, x + 0.34, lv[0], lv[0] + 0.3, ZC - 0.34, ZC + 0.34); // steel shoe
    for (let f = 1; f <= 4; f++) k.ext(M.timber, x - 0.15, x + 0.15, lv[f] - 0.8, lv[f] - 0.36, Z1 - 0.3, ZC - 0.2); // tie beam
  }
  // Aluminium sunshades: a band of horizontal blades hung under each edge beam, between the columns.
  for (let f = 2; f <= 4; f++) {
    const yb = lv[f] - 0.92;
    for (let i = 0; i < 8; i++) {
      const x0 = X0 + 6 * i + 0.26;
      const x1 = x0 + 6 - 0.52;
      for (let b = 0; b < 6; b++) k.ext(M.alum, x0, x1, yb - 0.2 - b * 0.21, yb - 0.15 - b * 0.21, ZC - 0.3, ZC + 0.12);
    }
  }
  // Roof edge over the frame.
  k.ext(M.precast, X0 - 0.6, X1 + 0.6, top, top + 0.85, 12.85, 13.1);
  for (const x of [X0 - 0.6, X1 + 0.35]) k.ext(M.precast, x, x + 0.25, top, top + 0.85, Z1 - 0.3, 12.85);

  // ---------- Stair core on the east end, precast with a glazed slot ----------
  k.ext(M.precast, X1, X1 + 3.6, 0.15, top + 3.1, -4.5, 3.5);
  k.ext(M.trim, X1 - 0.1, X1 + 3.7, top + 3.1, top + 3.25, -4.6, 3.6);
  const coreF = k.face(X1 + 1.8, 3.5, 0);
  k.box(M.cwLit, 0.9, top - 1.2, 0.06, 0, (top + 2.4) / 2 - 0.15, 0.01, coreF);
  for (const y of lv.slice(1)) k.ext(M.precast, X1 + 1.3, X1 + 2.3, y - 0.1, y + 0.05, 3.5, 3.56);

  // ---------- Roof: parapet, solar arrays, screened rooftop units ----------
  k.flatRoof(X0, X1, Z0, Z1, top, { parapet: 0.85, wall: M.precast });
  for (let z = -8.4; z <= 6.5; z += 3.7) {
    for (let x = -21; x < (z > 0 ? 17 : 10); x += 6.2) {
      const PF = new THREE.Matrix4().makeRotationX(0.17).setPosition(x + 2.9, top + 0.62, z);
      k.box(M.pv, 5.8, 0.05, 2.1, 0, 0, 0, PF);
      for (const dx of [0.4, 5.4]) {
        k.ext(M.steel, x + dx - 0.04, x + dx + 0.04, top + 0.06, top + 0.48, z + 0.85, z + 0.93);
        k.ext(M.steel, x + dx - 0.04, x + dx + 0.04, top + 0.06, top + 0.78, z - 0.93, z - 0.85);
      }
    }
  }
  for (const [x, z] of [[14, -7], [18.2, -7], [14, -2.6]]) {
    k.ext(M.alum, x - 1.6, x + 1.6, top + 0.06, top + 1.55, z - 1.0, z + 1.0);
    k.ext(M.steel, x - 0.6, x + 0.6, top + 1.55, top + 1.7, z - 0.6, z + 0.6);
  }
  k.ext(M.louvre, 11.6, 20.8, top + 0.06, top + 2.2, -0.9, -0.8);
  k.ext(M.louvre, 11.5, 11.6, top + 0.06, top + 2.2, -9.0, -0.8);
  k.ext(M.louvre, 20.8, 20.9, top + 0.06, top + 2.2, -9.0, -0.8);

  // ---------- Entry: glass doors under a timber canopy ----------
  for (const x of [2.05, 3.95]) k.door(s.front.F, x, lv[0], 1.8, 2.9, M.glassLit);
  k.ext(M.precast, -0.6, 6.6, 3.36, 3.62, 12.45, 18.6);
  k.ext(M.timber, -0.5, 6.5, 3.2, 3.36, 12.45, 18.5);
  k.ext(M.dark, 0.6, 5.4, 3.62, 3.95, 18.35, 18.5); // name sign, backlit at night
  k.ext(M.lamp, 1.1, 4.9, 3.72, 3.85, 18.5, 18.53);
  for (const x of [0, 6]) {
    k.ext(M.timber, x - 0.18, x + 0.18, lv[0], 3.2, 18.0, 18.36);
    k.ext(M.steel, x - 0.24, x + 0.24, lv[0], lv[0] + 0.25, 17.94, 18.42);
  }
  for (let i = 0; i < 5; i++) {
    const x = -6.2 + i * 0.9; // bike rack
    k.ext(M.steel, x - 0.03, x + 0.03, 0.15, 0.95, 16.4, 16.46);
    k.ext(M.steel, x - 0.03, x + 0.03, 0.15, 0.95, 17.14, 17.2);
    k.ext(M.steel, x - 0.03, x + 0.03, 0.95, 1.01, 16.4, 17.2);
  }

  // End plates and bolts at the beam-column intersections.
  for (let i = 0; i <= 8; i++) for (const level of lv.slice(1)) {
    const x = X0 + 6 * i;
    k.box(M.steel, .42, .47, .034, x, level - .64, ZC + .276);
    for (const dx of [-.135,.135]) for (const dy of [-.15,.15]) k.box(M.alum, .046, .046, .052, x + dx, level - .64 + dy, ZC + .308);
  }
  k.spill(3, .17, 15.4, 8, 8);
  k.person(2.3, 16, .2, .15, M.white);
  k.person(4, 19.2, 2.6, .15, M.awning);
  // ---------- Plaza planters, benches, trees ----------
  const planter = (x0, x1, z0, z1, trees) => {
    k.ext(M.precast, x0, x1, 0.15, 0.6, z0, z1);
    k.ext(M.grass, x0 + 0.15, x1 - 0.15, 0.57, 0.62, z0 + 0.15, z1 - 0.15);
    for (let x = x0 + 0.7; x < x1 - 0.5; x += k.r(0.9, 1.5)) k.shrub(x, k.r(z0 + 0.7, z1 - 0.7), k.r(0.6, 0.95), 0.6);
    for (const [x, z, sc] of trees) k.tree(x, z, sc, 0.6);
  };
  planter(-21, -9, 15.2, 18.6, [[-17.5, 16.9, 0.72], [-11.8, 17.2, 0.66]]);
  planter(10, 20, 15.2, 18.6, [[15.6, 16.8, 0.7]]);
  k.ext(M.timber, -8.4, -2.4, 0.5, 0.6, 17.6, 18.2);
  for (const x of [-8, -2.8]) k.ext(M.precast, x - 0.2, x + 0.2, 0.15, 0.5, 17.7, 18.1);
  for (let x = -20; x <= 24; x += 4.4) if (x < -1 || x > 8) k.bollard(x, 20.3);
  k.shrubRow(X1 + 6.6, -13, X1 + 6.6, 19.5, 1.15, 0.8);
  k.tree(X1 + 10, -12.5, 0.9);

  // ---------- Drop-off drive, road, parking lot ----------
  k.ext(M.asphalt, -78, 40, 0, 0.03, 21, 28);
  for (const [a, b] of [[-78, 30], [38, 40]]) k.ext(M.curb, a, b, 0, 0.15, 28, 28.25);
  k.ext(M.asphalt, 30, 38, 0, 0.03, 28.25, 36);
  k.car(3.2, 22.6, Math.PI, 0.03);
  k.car(-14.5, 26.2, 0.02, 0.03);
  k.car(34, 31, Math.PI / 2 + 0.05, 0.03);
  k.roadX(36, 44, { walk: 2.2, gaps: [[30, 38]] });
  for (const x of [-34, -6]) k.car(x, 38.1, 0, 0.03);
  k.car(52, 41.8, Math.PI, 0.03);
  for (const [x, z] of [[-60, 31.6], [-41, 32.2], [-24, 31.4], [-8.5, 32], [47.5, 31.8], [61, 32.3]]) k.tree(x, z, k.r(0.78, 0.92));
  for (const x of [-50, -16, 26, 56]) k.lamp(x, 33.2, -Math.PI / 2, 8);
  k.ext(M.precast, 40.2, 44.2, 0, 0.9, 30.2, 30.8); // monument sign
  k.ext(M.dark, 40.5, 43.9, 0.35, 0.8, 30.8, 30.84);
  k.ext(M.stuccoGrey, 33.5, 35.3, 0, 1.6, -10, -8.6); // transformer
  k.shrubRow(32.8, -7.7, 36.2, -7.7, 0.8, 0.8);

  // Parking lot to the west, rows of stalls with tree islands.
  const LX0 = -80;
  const LX1 = -34;
  k.ext(M.asphalt, LX0, LX1, 0, 0.03, -28, 21);
  for (const [z0, z1, fill] of [[15.3, 20.8, 0.75], [-2.5, 3, 0.7], [3, 8.5, 0.6], [-20.5, -15, 0.5], [-15, -9.5, 0.65]]) {
    for (const [a, b] of [[LX0 + 2, -57.6], [-55, LX1 - 3]]) k.stalls(a, b, z0, z1, fill);
  }
  for (const x of [LX0 + 0.8, -56.3, LX1 - 1.6]) {
    for (const [z0, z1] of [[-20.5, -9.5], [-2.5, 8.5]]) {
      k.ext(M.curb, x - 1.1, x + 1.1, 0, 0.15, z0, z1);
      k.ext(M.grass, x - 0.95, x + 0.95, 0.15, 0.16, z0 + 0.15, z1 - 0.15);
      k.tree(x, (z0 + z1) / 2 + k.r(-1.5, 1.5), k.r(0.82, 1.0));
    }
  }
  for (const z of [-10.3, 7.6]) k.lamp(-56.3, z, 0, 8);
  // Lawn between the lot and the building, with a walk to the plaza.
  k.ext(M.sidewalk, -34, X0 - 6, 0, 0.12, 12.5, 14.5);
  for (const [x, z] of [[-31.5, -8], [-31, 5.5], [-32, 19]]) k.tree(x, z, k.r(0.85, 1.0));
  // East lawn: a few shade trees and palms, not in line.
  for (const [x, z, t] of [[38, -6, 0], [44, 7, 1], [36.5, 15.5, 1], [50, -14, 0], [56, 12, 0]]) {
    if (t) k.palm(x, z, k.r(0.85, 1.0), Math.floor(k.r(0, 2)));
    else k.tree(x, z, k.r(0.9, 1.15));
  }
  // Service drive behind, with a service door and a screened dumpster enclosure.
  k.ext(M.asphalt, LX1, X1 + 8, 0, 0.03, -22, -15);
  k.door(s.back.F, 9, lv[0], 1.8, 2.8, M.alum);
  k.ext(M.slab, 0, 7, 0, 0.1, -25.6, -22);
  k.ext(M.precast, 0, 7, 0.1, 2.0, -25.6, -25.3);
  for (const x of [0, 6.7]) k.ext(M.precast, x, x + 0.3, 0.1, 2.0, -25.3, -22.4);
  k.ext(M.stuccoDark, 0.7, 3.1, 0.1, 1.45, -25.0, -23.3);
  k.ext(M.awning, 3.6, 6.0, 0.1, 1.45, -25.0, -23.3);

  // ---------- Neighbours and the wider landscape ----------
  k.ctxBlock(-150, -116, -52, -24, 2, 4.2, M.stuccoCream, { lit: 0.3 });
  for (let x = -148; x <= -116; x += k.r(5, 8)) k.tree(x, -19 + k.r(-1.5, 1.5), k.r(0.85, 1.1));
  k.ctxBlock(96, 128, -78, -50, 4, 4.0, M.stuccoGrey, { lit: 0.3 });
  k.ctxBlock(80, 104, 60, 80, 2, 4.0, M.stucco, { lit: 0.3 });
  for (let x = -40; x <= 40; x += k.r(5, 9)) k.tree(x, -34 + k.r(-3, 3), k.r(0.9, 1.25));
  // Office park beyond: tree belts and a few more low buildings with their lots.
  for (let x = -108; x <= 70; x += k.r(4, 8)) k.tree(x, -47 + k.r(-4, 4), k.r(0.9, 1.3));
  for (const [x0, x1, z0, z1, fl, mat] of [[70, 104, -124, -102, 2, M.precast], [-230, -196, -70, -44, 3, M.stuccoGrey]]) {
    k.ctxBlock(x0, x1, z0, z1, fl, 4.0, mat, { lit: 0.3 });
    k.ext(M.asphalt, x0 - 4, x1 + 4, 0, 0.03, z1 + 2, z1 + 22);
    k.stalls(x0, x1, z1 + 4, z1 + 9.5, 0.6);
    for (let x = x0; x <= x1; x += k.r(7, 11)) k.tree(x, z1 + 24 + k.r(-1, 1), k.r(0.85, 1.1));
  }
  for (let x = -320; x <= 160; x += k.r(3.5, 7)) k.tree(x, -165 + k.r(-14, 14), k.r(1.0, 1.5), 0, true);
  k.context({ n: 220, rMin: 75, rMax: 320, palms: 0.3, avoid: (x, z) => (x > -86 && x < 66 && z > -60 && z < 50) || (x > -240 && x < 60 && z > -140 && z < -20) || (z < -148 && z > -182) || (x < -110 && x > -156 && z > -58 && z < -18) || (x > 90 && x < 134 && z > -84 && z < -44) || (x > 74 && x < 110 && z > 54 && z < 86) || Math.abs(z - 40) < 7 });
  return { view: { target: [2, 8, 3], dist: 77, theta: 0.59, phi: 0.135 }, R: 58 };
}
