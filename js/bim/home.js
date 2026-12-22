// Example 1 for the Building design viewer: a two-story family home in Miami with a 13 ft (4 m) steel cantilever,
// on a suburban lot. Units are metres; x runs east, the street is at z < 0 and the back garden at z > 9.
// k is the coordinated-model kit (floor and discipline per element); site is the landscape kit shared with the
// Project types viewer (lawn, street, palms, trees, cars, neighbours).
//
// Floors in the kit: 0 ground floor; 1 level 1 (its I-joist floor, the ground-floor ceiling and the planted roof of
// the one-story wing); 2 roof (roof framing, the level 1 ceiling, the PV array). Each floor carries everything from
// its own floor structure up to the underside of the next, so the floors pull apart cleanly.
import { plant, planter } from '../studio-detail.js';
import * as THREE from '../lib/three.js';
import { SOFA, BED, TABLE, CHAIR, STOOL, WC, LOUNGER } from '../bim.js';

const A = 'arch';
const S = 'struct';
const P = 'mep';
const X = 'site';

export default function buildHome({ k, site, M }) {
  // ---------- Levels (m) ----------
  const G = 0.4; // top of slab = finished ground floor, 16 in. above grade
  const T0 = 3.14; // top of the ground-floor wall plates (9 ft walls)
  const J = 0.302; // 11 7/8 in. I-joists
  const L1 = T0 + J + 0.02; // finished level 1
  const T1 = L1 + 2.74; // top of the level 1 wall plates
  const RJ = 0.406; // 16 in. roof I-joists
  const RD = T1 + RJ + 0.02; // roof deck
  const RF = RD + 0.08; // membrane on tapered insulation
  const PT = 7.2; // top of the parapet
  const SB = T0 - 0.04; // underside of the upper box: the soffit over the terrace
  const TY = 0.3; // pool terrace and deck, one step below the floor
  const GR = L1 + 0.16; // surface of the planted roof on the wing
  const WP = GR + 0.2; // top of the wing parapet
  // ---------- Plan lines ----------
  const XB = 3.165; // bearing wall between the wing and the main house, with the level 1 west wall above it
  const XE = 11.835; // east wall of the ground floor: the main bearing wall, with steel posts under the beams
  const XT = 15.835; // end wall of the cantilever
  const ZB = [1.5, 7.5]; // the two W10x22 beam lines
  const SP = 0.406; // 16 in. on centre

  // ---------- Wall helpers ----------
  // A wall frame: ax is the direction the wall runs, o its outer face, d the outward sign. In local terms u runs
  // along the wall, v is height and w is depth measured in from the outer face.
  const W = (ax, o, d) => ({ ax, o, d });
  const wb = (f, l, m, fr, u0, u1, v0, v1, w0, w1) => {
    if (u1 - u0 < 1e-3 || v1 - v0 < 1e-3) return;
    const p = fr.o - fr.d * w0;
    const q = fr.o - fr.d * w1;
    if (fr.ax === 'x') k.box(f, l, m, u0, v0, p, u1, v1, q);
    else k.box(f, l, m, p, v0, u0, q, v1, u1);
  };

  // Impact-rated aluminium window or door set at the back of the reveal (depth wf). Opening o: a, b along the
  // wall; s, h sill and head heights; kind 'win' (fixed or casement panes), 'slide' (sliding panels) or 'door'
  // (solid pivot door). sur adds a projecting picture-frame surround.
  const FW = 0.065;
  function opening(f, fr, o, wf) {
    const { a, b, s, h, kind = 'win', n = 1 } = o;
    const F = (m, u0, u1, v0, v1, w0, w1) => wb(f, A, m, fr, u0, u1, v0, v1, w0, w1);
    const w0 = wf;
    const w1 = wf + 0.11;
    F('mullion', a, b, h - FW, h, w0, w1);
    F('mullion', a, a + FW, s, h, w0, w1);
    F('mullion', b - FW, b, s, h, w0, w1);
    if (kind === 'door') {
      F('doorWood', a + FW, b - FW, s, h - FW, w0 + 0.02, w0 + 0.08);
      F('metal', b - FW - 0.24, b - FW - 0.2, s + 0.45, s + 1.95, w0 - 0.07, w0 + 0.02);
      return;
    }
    F('mullion', a, b, s, s + FW, w0, w1);
    if (kind === 'slide') {
      const pw = (b - a) / n;
      for (let i = 0; i < n; i++) {
        const p0 = a + i * pw;
        const p1 = p0 + pw;
        const back = i % 2 ? 0.055 : 0;
        F('glass', p0 + 0.04, p1 - 0.04, s + 0.1, h - 0.1, w0 + back + 0.02, w0 + back + 0.032);
        F('mullion', p0, p1, s + FW, s + 0.12, w0 + back, w0 + back + 0.05);
        F('mullion', p0, p1, h - 0.12, h - FW, w0 + back, w0 + back + 0.05);
        if (i > 0) F('mullion', p0 - 0.045, p0 + 0.045, s, h, w0 + back, w0 + back + 0.05);
      }
    } else {
      F('glass', a + FW, b - FW, s + FW, h - FW, w0 + 0.05, w0 + 0.062);
      for (let i = 1; i < n; i++) {
        const m = a + ((b - a) * i) / n;
        F('mullion', m - 0.035, m + 0.035, s, h, w0, w1);
      }
      if (o.tr) F('mullion', a, b, o.tr - 0.03, o.tr + 0.03, w0, w1);
      if (!o.sur && s > G + 0.2 && s !== L1) F('metal', a - 0.04, b + 0.04, s - 0.03, s, -0.05, w0);
    }
    if (o.sur) {
      const { m = 'mullion', d = 0.32, t = 0.09 } = o.sur;
      F(m, a - t, b + t, h, h + t, -d, w0);
      F(m, a - t, b + t, s - t, s, -d, w0);
      F(m, a - t, a, s, h, -d, w0);
      F(m, b, b + t, s, h, -d, w0);
    }
  }

  // Exterior wall: an outer skin ts deep (it forms the window reveals) and an inner lining to depth t. The core
  // can run shorter than the skin (c0, c1) so corners close neatly; yi0, yi1 limit the lining to the room height.
  function aWall(f, fr, a0, a1, y0, y1, ops, skin, ts, t, { c0 = a0, c1 = a1, yi0 = y0, yi1 = y1, inner = 'interior' } = {}) {
    const solid = (u0, u1, v0, v1) => {
      wb(f, A, skin, fr, u0, u1, v0, v1, 0, ts);
      const e0 = Math.max(v0, yi0);
      const e1 = Math.min(v1, yi1);
      if (inner && e1 > e0) wb(f, A, inner, fr, Math.max(u0, c0), Math.min(u1, c1), e0, e1, ts, t);
    };
    let u = a0;
    for (const o of [...ops].sort((p, q) => p.a - q.a)) {
      solid(u, o.a, y0, y1);
      if (o.s > y0) solid(o.a, o.b, y0, o.s);
      if (o.h < y1) solid(o.a, o.b, o.h, y1);
      opening(f, fr, o, ts);
      u = o.b;
    }
    solid(u, a1, y0, y1);
  }

  // Wood stud wall on a framing line wc deep: sill plate, studs at 16 in. o.c., double top plate, king and jack
  // studs, LVL headers and sill framing at openings. sheath lists the shear-wall segments, which get structural
  // sheathing outside and a hold-down at each end; strap adds the uplift straps that tie each wall to the floor
  // below and the floor or roof above (strap = how far the top strap runs past the top plate). posts are steel
  // posts inside the wall line, which the studs step around.
  function sWall(f, fr, wc, a0, a1, y0, y1, ops = [], { sheath = [], strap = 0, posts = [], t = 0.14 } = {}) {
    const B = (m, u0, u1, v0, v1, w0 = wc - t / 2, w1 = wc + t / 2) => wb(f, S, m, fr, u0, u1, v0, v1, w0, w1);
    const pl = 0.038;
    const bot = y0 + pl;
    const top = y1 - 2 * pl;
    B('framing', a0, a1, y0, bot);
    B('framing', a0, a1, top, y1 - pl);
    B('framing', a0, a1, y1 - pl, y1);
    const ro = ops.map((o) => ({ a: o.a - 0.012, b: o.b + 0.012, s: o.s - 0.012, h: o.h + 0.012 }));
    const hdr = (o) => Math.min(top, o.h + 0.29);
    const near = (u) => ro.find((o) => u + 0.038 > o.a - 0.076 && u < o.b + 0.076);
    const atPost = (u) => posts.some((p) => u + 0.038 > p - 0.09 && u < p + 0.09);
    for (let u = a0; u < a1 - 0.04; u += SP) {
      if (atPost(u)) continue;
      const o = near(u);
      if (!o) {
        B('framing', u, u + 0.038, bot, top);
        continue;
      }
      if (o.s > y0 + 0.15) B('framing', u, u + 0.038, bot, o.s - pl);
      if (hdr(o) < top - 0.05) B('framing', u, u + 0.038, hdr(o), top);
    }
    B('framing', a1 - 0.038, a1, bot, top);
    for (const p of posts) {
      B('framing', p - 0.128, p - 0.09, bot, top);
      B('framing', p + 0.09, p + 0.128, bot, top);
    }
    for (const o of ro) {
      B('framing', o.a - 0.076, o.a - 0.038, bot, top);
      B('framing', o.b + 0.038, o.b + 0.076, bot, top);
      B('framing', o.a - 0.038, o.a, bot, o.h);
      B('framing', o.b, o.b + 0.038, bot, o.h);
      B('lvl', o.a - 0.038, o.b + 0.038, o.h, hdr(o));
      if (o.s > y0 + 0.15) B('framing', o.a, o.b, o.s - pl, o.s);
    }
    const ws = wc - t / 2;
    for (const [s0, s1] of sheath) {
      let u = s0;
      for (const o of ro.filter((q) => q.b > s0 && q.a < s1).sort((p, q) => p.a - q.a)) {
        B('osb', u, Math.max(u, o.a), y0, y1, ws - 0.012, ws);
        if (o.s > y0 + 0.15) B('osb', o.a, o.b, y0, o.s, ws - 0.012, ws);
        B('osb', o.a, o.b, o.h, y1, ws - 0.012, ws);
        u = o.b;
      }
      B('osb', u, s1, y0, y1, ws - 0.012, ws);
      for (const e of [s0 + 0.04, s1 - 0.1]) B('steel', e, e + 0.06, bot, bot + 0.34, ws + t, ws + t + 0.05);
    }
    if (strap) {
      for (let u = a0 + SP * 2; u < a1 - 0.3; u += SP * 4) {
        if (near(u) || atPost(u)) continue;
        const sh = sheath.some(([s0, s1]) => u > s0 && u < s1) ? 0.012 : 0;
        B('steel', u - 0.003, u + 0.041, y0 - 0.12, bot + 0.5, ws - sh - 0.004, ws - sh);
        B('steel', u - 0.003, u + 0.041, top - 0.5, y1 + strap, ws - sh - 0.004, ws - sh);
      }
    }
  }

  // Interior partition (arch): a box with door gaps along it. doors: [a, b] with a closed leaf.
  function part(f, ax, c, a0, a1, y0, y1, doors = [], t = 0.12) {
    const put = (m, u0, u1, v0, v1, th) => (ax === 'x' ? k.box(f, A, m, u0, v0, c - th / 2, u1, v1, c + th / 2) : k.box(f, A, m, c - th / 2, v0, u0, c + th / 2, v1, u1));
    let u = a0;
    for (const [a, b] of [...doors].sort((p, q) => p[0] - q[0])) {
      put('interior', u, a, y0, y1, t);
      put('interior', a, b, y0 + 2.13, y1, t);
      put('white', a + 0.02, b - 0.02, y0 + 0.01, y0 + 2.12, 0.04);
      u = b;
    }
    put('interior', u, a1, y0, y1, t);
  }

  // Wood I-joist (flanges and web) running along ax at cross position c.
  function iJoist(f, ax, c, a0, a1, y0, d) {
    const put = (m, hw, v0, v1) => (ax === 'z' ? k.box(f, S, m, c - hw, v0, a0, c + hw, v1, a1) : k.box(f, S, m, a0, v0, c - hw, a1, v1, c + hw));
    put('lvl', 0.032, y0, y0 + 0.038);
    put('lvl', 0.032, y0 + d - 0.038, y0 + d);
    put('osb', 0.0055, y0 + 0.038, y0 + d - 0.038);
  }

  // Seven-segment house numerals on a wall, read from outside. fr is the wall, u the left edge, v the baseline.
  const SEG = { 0: 'abcdef', 1: 'bc', 2: 'abdeg', 3: 'abcdg', 4: 'bcfg', 5: 'acdfg', 6: 'acdefg', 7: 'abc', 8: 'abcdefg', 9: 'abcdfg' };
  function numerals(f, fr, txt, u, v, hgt = 0.2) {
    const dir = fr.ax === 'x' ? fr.d : -fr.d; // reading direction along the wall, seen from outside
    const wd = hgt * 0.55;
    const th = 0.024;
    [...txt].forEach((ch, i) => {
      const x0 = u + dir * i * (wd + 0.07);
      const L = (s0, s1, t0, t1) => {
        const a = x0 + dir * s0;
        const b = x0 + dir * s1;
        wb(f, A, 'metal', fr, Math.min(a, b), Math.max(a, b), v + t0, v + t1, -0.03, 0);
      };
      for (const sg of SEG[ch]) {
        if (sg === 'a') L(0, wd, hgt - th, hgt);
        if (sg === 'g') L(0, wd, hgt / 2 - th / 2, hgt / 2 + th / 2);
        if (sg === 'd') L(0, wd, 0, th);
        if (sg === 'b') L(wd - th, wd, hgt / 2, hgt);
        if (sg === 'c') L(wd - th, wd, 0, hgt / 2);
        if (sg === 'f') L(0, th, hgt / 2, hgt);
        if (sg === 'e') L(0, th, 0, hgt / 2);
      }
    });
  }


  // ======================================================================================================
  // SITE: a 115 x 77 ft lot on a residential street, the drive and carport on the west, the pool terrace on the
  // east under the cantilever, hedges on the lot lines, neighbours across the road and to each side.
  // ======================================================================================================
  site.site();
  site.roadX(-16.6, -9.6, { walk: 2.2, center: 'none', gaps1: [[-6.8, -0.6]] });
  // Concrete drive with saw-cut joints, running under the carport; entry walk of large precast pads.
  k.box(-1, X, 'slab', -6.8, 0, -9.6, -0.6, 0.05, 1.0);
  k.box(-1, X, 'slab', -6.8, 0, 1.0, -0.02, 0.06, 7.6);
  for (let z = -7.15; z < -1.7; z += 0.92) k.box(-1, X, 'precast', 1.1, 0, z, 2.7, 0.05, z + 0.78);
  for (const x of [-0.45, 0.25]) k.box(-1, X, 'precast', x, 0, -2.45, x + 0.58, 0.05, -1.75);
  // Planting beds: foundation planting along the front, a bed at the entry and along the terrace edge.
  k.box(-1, X, 'bark', 3.0, 0, -1.7, 12.0, 0.03, 0);
  k.box(-1, X, 'bark', -0.55, 0, -1.6, 0.7, 0.03, 0);
  k.box(-1, X, 'bark', 12.0, 0, -1.75, 26.0, 0.03, -0.95);
  k.box(-1, X, 'bark', -0.6, 0, 7.6, 0.0, 0.03, 9.6);
  for (const [x, z, s] of [[-0.25, -0.5, 0.6], [0.35, -1.25, 0.45], [-0.3, -1.3, 0.4]]) site.shrub(x, z, s);
  site.palm(0.2, -0.75, 0.4, 3);
  // Clipped hedges on the side and rear lot lines (the pool barrier is the glass fence inside them).
  k.box(-1, X, 'hedge', -8.6, 0, -6.0, -7.7, 1.6, 15.4);
  k.box(-1, X, 'hedge', -8.6, 0, 15.4, 26.9, 1.9, 16.3);
  k.box(-1, X, 'hedge', 26.0, 0, -0.95, 26.9, 1.9, 15.4);
  // Palms frame the house from the street corners and behind the pool; live oaks shade the back garden.
  for (const [x, z, s, v] of [[-1.0, -5.6, 1.0, 0], [-7.2, -7.0, 0.95, 1], [27.8, -2.4, 1.0, 1], [25.0, 11.6, 0.95, 2], [18.4, 12.4, 0.85, 3], [-6.8, 10.6, 0.9, 3]]) site.palm(x, z, s, v);
  for (const [x, z, s] of [[-4.2, 12.6, 1.1], [1.6, 13.6, 0.95]]) site.tree(x, z, s);
  for (const [x, z, s] of [[6.6, 15.0, 0.9], [15.0, 14.9, 0.8], [21.5, 14.9, 1.0], [-2.0, 14.9, 0.8]]) site.shrub(x, z, s);
  // Mailbox and low path lights along the entry walk (they glow at dusk).
  k.box(-1, X, 'dark', 0.26, 0, -6.92, 0.34, 1.0, -6.84);
  k.box(-1, X, 'dark', 0.16, 1.0, -7.12, 0.44, 1.22, -6.62);
  for (const [x, z] of [[0.85, -6.1], [2.95, -4.6], [0.85, -3.1], [-0.75, 1.4], [-0.75, 5.0]]) {
    k.cyl(-1, X, 'dark', x, 0, z, 0.03, 0.55);
    k.cyl(-1, X, 'light', x, 0.47, z, 0.055, 0.07);
    k.cyl(-1, X, 'dark', x, 0.54, z, 0.075, 0.025);
  }
  site.spill(1.9, .085, -1.3, 3.6, 5);
  for (const x of [13, 15]) site.spill(x, TY + .02, 4.5, 3.8, 8.5);
  // Landscape uplights: at the palms and washing the dark ground-floor front from the planting bed.
  for (const [x, z] of [[-0.6, -5.3], [-6.8, -6.7], [27.4, -2.0], [24.6, 11.2], [18.0, 12.0], [0.55, -0.45], [4.6, -0.35], [7.8, -0.35], [11.4, -0.35]]) {
    k.cyl(-1, X, 'dark', x, 0, z, 0.06, 0.1);
    k.cyl(-1, X, 'light', x, 0.1, z, 0.045, 0.012);
  }
  // Cars: one under the carport by the EV charger, one on the drive; one parked down the street.
  site.car(-2.3, 4.0, -Math.PI / 2);
  site.car(-5.0, -2.8, Math.PI / 2);
  site.car(-17, -10.7, 0);
  site.lamp(-12.5, -7.0, Math.PI / 2);
  // Neighbours across the street and to each side.
  site.ctxHouse(-12, -31, 0, 15, 11, 3.4);
  site.ctxHouse(10, -31, 0, 14, 10, 3.4, M.roofTile, M.stuccoCream);
  site.ctxHouse(31, -31, 0, 15, 11, 3.4);
  site.ctxHouse(-25, 3, Math.PI, 13, 11, 3.4, M.roofTile, M.stuccoCream);
  site.ctxHouse(42, 3, Math.PI, 14, 10, 3.4);
  // The rest of the neighbourhood: house rows backing onto each other, on back streets parallel to this one.
  const lotArea = (x, z) => x > -40 && x < 58 && z > -42 && z < 24;
  site.roadX(-87.5, -80.5, { walk: 2.0, center: 'none' });
  site.roadX(52.5, 59.5, { walk: 2.0, center: 'none' });
  site.roadX(122.5, 129.5, { walk: 2.0, center: 'none' });
  const onRow = site.suburb([
    { z: -100, ry: 0 }, { z: -68, ry: Math.PI }, { z: -31, ry: 0 }, { z: 3, ry: Math.PI },
    { z: 40, ry: 0 }, { z: 72, ry: Math.PI }, { z: 110, ry: 0 }, { z: 142, ry: Math.PI },
  ], { avoid: lotArea });
  const streets = (z) => (z > -20 && z < -7) || Math.abs(z + 84) < 6 || Math.abs(z - 56) < 6 || Math.abs(z - 126) < 6;
  site.context({ n: 70, rMin: 48, rMax: 230, palms: 0.35, avoid: (x, z) => streets(z) || lotArea(x, z) || onRow(x, z) });

  // ---- Pool terrace: timber deck under the cantilever, travertine around the pool, one step above the lawn ----
  const px0 = 18.6;
  const px1 = 25.4;
  const pz0 = 1.2;
  const pz1 = 5.4;
  k.box(-1, X, 'timber', 12.0, 0, -0.6, 17.6, TY, 9.6);
  k.box(-1, X, 'paver', 17.6, 0, -0.6, 26.0, TY, pz0);
  k.box(-1, X, 'paver', 17.6, 0, pz1, 26.0, TY, 9.6);
  k.box(-1, X, 'paver', 17.6, 0, pz0, px0, TY, pz1);
  k.box(-1, X, 'paver', px1, 0, pz0, 26.0, TY, pz1);
  for (const [x0, z0, x1, z1] of [[px0 - 0.4, pz0 - 0.4, px1 + 0.4, pz0], [px0 - 0.4, pz1, px1 + 0.4, pz1 + 0.4], [px0 - 0.4, pz0, px0, pz1], [px1, pz0, px1 + 0.4, pz1]]) {
    k.box(-1, X, 'trim', x0, TY, z0, x1, TY + 0.03, z1);
  }
  k.box(-1, X, 'pooltile', px0, 0, pz0, px1, 0.02, pz1);
  for (const [x0, z0, x1, z1] of [[px0, pz0, px1, pz0 + 0.02], [px0, pz1 - 0.02, px1, pz1], [px0, pz0, px0 + 0.02, pz1], [px1 - 0.02, pz0, px1, pz1]]) {
    k.box(-1, X, 'pooltile', x0, 0.02, z0, x1, TY - 0.05, z1);
    k.box(-1, X, 'dark', x0, TY - 0.05, z0, x1, TY, z1);
  }
  for (let i = 0; i < 3; i++) k.box(-1, X, 'pooltile', px0 + 0.02, 0.02, pz0 + 0.02, px0 + 1.2 - i * 0.4, 0.08 + i * 0.05, pz1 - 0.02);
  k.box(-1, X, 'pool', px0, 0.02, pz0, px1, TY - 0.07, pz1);
  // Steps down to the lawn at the front and back of the terrace.
  k.box(-1, X, 'paver', 12.0, 0, -0.95, 26.0, 0.15, -0.6);
  k.box(-1, X, 'paver', 12.0, 0, 9.6, 26.0, 0.15, 9.95);
  // Pool barrier: frameless glass fence on stainless spigots round the terrace.
  const fence = (x0, z0, x1, z1) => {
    const len = Math.hypot(x1 - x0, z1 - z0);
    const n = Math.round(len / 1.5);
    for (let i = 0; i < n; i++) {
      const t0 = (i + 0.02) / n;
      const t1 = (i + 0.98) / n;
      const ax = x0 + (x1 - x0) * t0;
      const az = z0 + (z1 - z0) * t0;
      const bx = x0 + (x1 - x0) * t1;
      const bz = z0 + (z1 - z0) * t1;
      const th = 0.006;
      k.box(-1, X, 'railGlass', Math.min(ax, bx) - th, TY + 0.06, Math.min(az, bz) - th, Math.max(ax, bx) + th, TY + 1.22, Math.max(az, bz) + th);
      for (const t of [0.25, 0.75]) {
        const cx = x0 + (x1 - x0) * ((i + t) / n);
        const cz = z0 + (z1 - z0) * ((i + t) / n);
        k.box(-1, X, 'metal', cx - 0.025, TY, cz - 0.025, cx + 0.025, TY + 0.2, cz + 0.025);
      }
    }
  };
  fence(12.1, -0.45, 25.85, -0.45);
  fence(25.85, -0.45, 25.85, 9.45);
  fence(12.1, 9.45, 25.85, 9.45);
  // Terrace furniture: an outdoor sofa and table under the front of the cantilever, dining behind, loungers and
  // an umbrella on the far side of the pool, a grill counter against the back.
  k.piece(-1, X, SOFA, 13.0, TY, 2.4, 90);
  k.box(-1, X, 'wood', 14.1, TY, 1.8, 14.9, TY + 0.38, 3.0);
  k.piece(-1, X, TABLE(2.0, 0.95), 14.4, TY, 6.2, 0);
  for (const [dx, dz, r] of [[-0.6, -0.72, 180], [0, -0.72, 180], [0.6, -0.72, 180], [-0.6, 0.72, 0], [0, 0.72, 0], [0.6, 0.72, 0]]) k.piece(-1, X, CHAIR, 14.4 + dx, TY, 6.2 + dz, r);
  for (const x of [20.2, 21.3, 23.7, 24.8]) k.piece(-1, X, LOUNGER, x, TY, 7.4, 0);
  k.cyl(-1, X, 'metal', 22.5, TY, 7.4, 0.025, 2.4);
  k.cyl(-1, X, 'linen', 22.5, TY + 2.15, 7.4, 1.4, 0.3, 'cone');
  k.box(-1, X, 'stone', 12.3, TY, 8.7, 15.2, TY + 0.9, 9.35);
  k.box(-1, X, 'metal', 13.2, TY + 0.9, 8.8, 14.2, TY + 1.0, 9.25);
  // Pool equipment pad behind the terrace, screened by the hedge corner (the heat pump condenser is on the roof).
  k.box(-1, X, 'plinth', 23.4, 0, 10.3, 25.8, 0.1, 11.3);
  for (const [x, z, s] of [[-0.3, 7.95, 0.5], [-0.3, 9.25, 0.45]]) site.shrub(x, z, s);

  // ---- Carport against the wing: two steel posts, a steel beam, timber joists off a ledger on the house wall;
  // a thin white roof with aluminium fascia and a slatted timber soffit with downlights ----
  const cy = 2.78; // underside of the carport framing
  for (const z of [1.25, 6.95]) {
    k.box(0, S, 'steel', -6.4, 0.06, z - 0.05, -6.3, cy, z + 0.05);
    k.box(0, S, 'steel', -6.45, 0.06, z - 0.1, -6.25, 0.08, z + 0.1);
    k.box(0, A, 'mullion', -6.41, 0.06, z - 0.06, -6.29, cy - 0.02, z + 0.06);
  }
  k.box(0, S, 'steel', -6.42, cy, 1.0, -6.28, cy + 0.012, 7.2);
  k.box(0, S, 'steel', -6.42, cy + 0.19, 1.0, -6.28, cy + 0.2, 7.2);
  k.box(0, S, 'steel', -6.354, cy + 0.012, 1.0, -6.346, cy + 0.19, 7.2);
  k.box(0, S, 'lvl', -0.05, cy, 1.25, 0, cy + 0.24, 7.2);
  for (let z = 1.3; z < 7.2; z += 0.61) k.box(0, S, 'framing', -6.28, cy + 0.016, z - 0.02, -0.05, cy + 0.2, z + 0.02);
  k.box(0, A, 'timber', -6.55, cy - 0.03, 1.0, -0.02, cy - 0.01, 7.3);
  k.box(0, A, 'white', -6.6, cy + 0.24, 0.95, -0.02, cy + 0.3, 7.35);
  k.box(0, A, 'roof', -6.55, cy + 0.3, 1.0, -0.02, cy + 0.32, 7.3);
  for (const [x0, z0, x1, z1] of [[-6.62, 0.93, -0.02, 0.97], [-6.62, 7.33, -0.02, 7.37], [-6.62, 0.97, -6.58, 7.33]]) k.box(0, A, 'metal', x0, cy - 0.04, z0, x1, cy + 0.36, z1);
  for (const x of [-4.6, -2.0]) for (const z of [2.4, 5.4]) k.cyl(0, A, 'light', x, cy - 0.04, z, 0.07, 0.01);

  // ======================================================================================================
  // STRUCTURE: 2x6 walls at 16 in. o.c. on a slab-on-grade with thickened edges; 11 7/8 in. I-joists at 16 in.
  // spanning front to back between two W10x22 beams, which run the length of level 1 from the bearing wall at
  // XB, over steel posts in the east wall, and out 13 ft to carry the cantilever. 16 in. I-joist roof.
  // ======================================================================================================
  // Slab: 4 in. slab with a thickened edge round the perimeter, and the porch slab at the entry.
  k.box(0, S, 'concrete', 0.35, G - 0.1, 0.35, 11.65, G, 8.65);
  for (const [x0, z0, x1, z1] of [[0, 0, 12, 0.35], [0, 8.65, 12, 9], [0, 0.35, 0.35, 8.65], [11.65, 0.35, 12, 8.65]]) k.box(0, S, 'concrete', x0, -0.3, z0, x1, G, z1);
  k.box(0, S, 'concrete', 0.7, -0.3, -0.4, 3.08, G - 0.02, 0);
  // Steel posts (HSS 4x4) under the beams: in the east wall, and at the back of the beams in the bearing wall,
  // where they also hold the beams down against uplift.
  for (const z of ZB) {
    for (const x of [XB, XE]) {
      k.box(0, S, 'steel', x - 0.051, G + 0.02, z - 0.051, x + 0.051, T0 - 0.012, z + 0.051);
      k.box(0, S, 'steel', x - 0.1, G, z - 0.1, x + 0.1, G + 0.02, z + 0.1);
      k.box(0, S, 'steel', x - 0.07, T0 - 0.012, z - 0.07, x + 0.07, T0, z + 0.07);
    }
  }
  // Ground-floor walls. Sheathed segments are the shear walls; the long glazed walls rely on the solid ends.
  const g0 = { strap: J + 0.45 };
  const gF = W('x', 0, -1);
  const gR = W('x', 9, 1);
  const gW = W('z', 0, -1);
  const gE = W('z', 12, 1);
  const op = (a, b, s, h) => ({ a, b, s, h });
  const gFront = [op(3.6, 7.4, G, G + 2.44), op(8.2, 11.4, G, G + 2.44)];
  const gRear = [op(5.3, 6.9, G + 1.3, G + 2.44)];
  const gWest = [op(4.0, 4.8, G + 1.6, G + 2.2), op(7.1, 7.95, G, G + 2.13)];
  const gEast = [op(1.8, 7.2, G, G + 2.44)];
  const gFoyer = [op(0.95, 2.05, G, G + 2.6), op(2.2, 2.9, G, G + 2.6)];
  sWall(0, gF, 0.165, XB + 0.07, XE + 0.07, G, T0, gFront, { ...g0, sheath: [[XB + 0.07, 3.5], [7.5, 8.1], [11.5, 11.905]] });
  sWall(0, gF, 0.165, 0.095, 0.7, G, T0, [], { sheath: [[0.095, 0.7]] });
  sWall(0, W('x', 1.2, -1), 0.165, 0.235, XB - 0.07, G, T0, gFoyer);
  sWall(0, gR, 0.165, 0.095, 11.905, G, T0, gRear, { ...g0, sheath: [[0.095, 11.905]] });
  sWall(0, gW, 0.165, 0.095, 8.765, G, T0, gWest, { ...g0, sheath: [[0.095, 8.765]] });
  sWall(0, gE, 0.165, 0.235, 8.765, G, T0, gEast, { ...g0, posts: ZB, sheath: [[0.235, 1.6], [7.4, 8.765]] });
  sWall(0, W('z', XB, -1), 0, 0.095, 8.765, G, T0, [op(1.9, 3.2, G, G + 2.44), op(7.9, 8.7, G, G + 2.13)], { posts: ZB });
  // Non-bearing 2x4 partitions in the wing: powder room and coat closet.
  for (const z of [3.3, 5.4]) sWall(0, W('x', z, -1), 0, 0.235, XB - 0.07, G, T0 - 0.03, z === 3.3 ? [op(0.4, 1.2, G, G + 2.13), op(2.0, 2.8, G, G + 2.13)] : [], { t: 0.089 });
  sWall(0, W('z', 1.8, -1), 0, 3.345, 5.355, G, T0 - 0.03, [], { t: 0.089 });

  // ---- Level 1 floor: the two W10x22 beams, rims, I-joists hung between them, the stair opening ----
  const jTop = T0 + J;
  for (const z of ZB) {
    wBeamZ(z);
    k.box(1, S, 'framing', 3.1, jTop - 0.038, z - 0.07, 15.9, jTop, z + 0.07);
    for (const x of [3.1, 15.9]) k.box(1, S, 'steel', x - 0.01, T0 + 0.004, z - 0.075, x + 0.01, jTop - 0.04, z + 0.075);
  }
  function wBeamZ(z) {
    const d = 0.258;
    const bf = 0.146;
    const y0 = jTop - 0.038 - d;
    k.box(1, S, 'steel', 3.1, y0, z - bf / 2, 15.9, y0 + 0.016, z + bf / 2);
    k.box(1, S, 'steel', 3.1, y0 + d - 0.016, z - bf / 2, 15.9, y0 + d, z + bf / 2);
    k.box(1, S, 'steel', 3.1, y0 + 0.016, z - 0.006, 15.9, y0 + d - 0.016, z + 0.006);
    for (let x = 3.6; x < 15.6; x += 1.6) k.box(1, S, 'steel', x - 0.006, y0 + 0.016, z - bf / 2 + 0.01, x + 0.006, y0 + d - 0.016, z + bf / 2 - 0.01);
  }
  for (const [z0, z1] of [[0.095, 0.127], [8.873, 8.905]]) k.box(1, S, 'lvl', 3.095, T0, z0, 15.905, jTop, z1);
  for (const [x0, x1] of [[3.095, 3.127], [15.873, 15.905]]) k.box(1, S, 'lvl', x0, T0, 0.127, x1, jTop, 8.873);
  const stairX = [4.1, 7.45]; // the stair rises west along the back wall and lands at x = 4.1
  const stairZ = 7.85;
  for (let x = 3.35; x < 15.86; x += SP) {
    const segs = [[0.127, ZB[0] - 0.075], [ZB[0] + 0.075, ZB[1] - 0.075], [ZB[1] + 0.075, 8.873]];
    for (const [z0, z1] of segs) {
      const inStair = x > stairX[0] && x < stairX[1] - 0.05 && z0 > ZB[1];
      iJoist(1, 'z', x, z0, inStair ? stairZ : z1, T0, J);
      // Top-flange hangers where the joists frame into the beams
      if (z0 > 1) k.box(1, S, 'steel', x - 0.036, T0 + 0.05, z0 - 0.004, x + 0.036, jTop - 0.03, z0 + 0.05);
      if (z1 < 8 && !inStair) k.box(1, S, 'steel', x - 0.036, T0 + 0.05, z1 - 0.05, x + 0.036, jTop - 0.03, z1 + 0.004);
    }
  }
  for (const x of [stairX[0] - 0.04, stairX[1] + 0.05]) iJoist(1, 'z', x, ZB[1] + 0.075, 8.873, T0, J);
  k.box(1, S, 'lvl', stairX[0] - 0.08, T0, stairZ, stairX[1] + 0.09, jTop, stairZ + 0.09);
  // Wing roof: I-joists spanning west wall to bearing wall, rims round the edge (it carries the planted roof).
  for (let z = 0.3; z < 8.8; z += SP) iJoist(1, 'x', z, 0.127, 3.03, T0, J);
  for (const [z0, z1] of [[0.095, 0.127], [8.873, 8.905]]) k.box(1, S, 'lvl', 0.095, T0, z0, 3.095, jTop, z1);
  k.box(1, S, 'lvl', 0.095, T0, 0.127, 0.127, jTop, 8.873);

  // ---- Level 1 walls: every exterior wall is a plywood shear wall ----
  const u0 = { strap: RJ + 0.02 };
  const uF = W('x', -0.1, -1);
  const uR = W('x', 9.1, 1);
  const uW = W('z', 2.9, -1);
  const uE = W('z', 16.1, 1);
  const uFront = [op(3.9, 6.7, L1 + 0.6, L1 + 2.44), op(8.0, 10.8, L1 + 0.6, L1 + 2.44), op(12.2, 15.3, L1 + 0.6, L1 + 2.44)];
  const uRear = [op(4.6, 7.0, L1 + 0.9, L1 + 2.44), op(9.6, 10.9, L1 + 1.45, L1 + 2.25), op(14.0, 15.3, L1 + 1.45, L1 + 2.25)];
  const uWest = [op(1.3, 2.5, L1 + 0.6, L1 + 2.44), op(7.3, 8.3, L1 + 0.9, L1 + 2.44)];
  const uEast = [op(0.6, 5.3, L1, L1 + 2.44), op(6.5, 8.2, L1 + 1.45, L1 + 2.25)];
  sWall(1, uF, 0.265, XB - 0.07, XT + 0.07, L1, T1, uFront, { ...u0, sheath: [[XB - 0.07, XT + 0.07]] });
  sWall(1, uR, 0.265, XB - 0.07, XT + 0.07, L1, T1, uRear, { ...u0, sheath: [[XB - 0.07, XT + 0.07]] });
  sWall(1, uW, 0.265, 0.235, 8.765, L1, T1, uWest, { ...u0, sheath: [[0.235, 8.765]] });
  sWall(1, uE, 0.265, 0.235, 8.765, L1, T1, uEast, { ...u0, sheath: [[0.235, 8.765]] });
  // Level 1 partitions (2x4): corridor, bedrooms, baths, closets and the services chase.
  const pw = { t: 0.089 };
  sWall(1, W('x', 5.01, -1), 0, 3.25, 11.6, L1, T1 - 0.03, [op(6.2, 7.0, L1, L1 + 2.13), op(7.7, 8.5, L1, L1 + 2.13)], pw);
  sWall(1, W('z', 7.3, -1), 0, 0.25, 4.965, L1, T1 - 0.03, [], pw);
  sWall(1, W('z', 11.6, -1), 0, 0.25, 6.1, L1, T1 - 0.03, [op(5.1, 5.85, L1, L1 + 2.13)], pw);
  sWall(1, W('x', 5.9, -1), 0, 11.645, 15.75, L1, T1 - 0.03, [op(11.85, 12.65, L1, L1 + 2.13), op(14.7, 15.5, L1, L1 + 2.13)], pw);
  sWall(1, W('z', 13.4, -1), 0, 5.945, 8.75, L1, T1 - 0.03, [], pw);
  sWall(1, W('x', 6.1, -1), 0, 7.4, 11.645, L1, T1 - 0.03, [op(7.6, 8.4, L1, L1 + 2.13), op(9.2, 10.0, L1, L1 + 2.13)], pw);
  sWall(1, W('z', 8.9, -1), 0, 6.145, 8.75, L1, T1 - 0.03, [], pw);
  sWall(1, W('z', 7.4, -1), 0, 6.145, 8.75, L1, T1 - 0.03, [], pw);
  sWall(1, W('x', 6.9, -1), 0, 3.25, 3.85, L1, T1 - 0.03, [], pw);
  sWall(1, W('z', 3.85, -1), 0, 5.07, 6.9, L1, T1 - 0.03, [], pw);

  // ---- Roof: 16 in. I-joists at 24 in. o.c. front to back, rims, bridging, hurricane ties, parapet framing ----
  for (const [z0, z1] of [[0.095, 0.127], [8.873, 8.905]]) k.box(2, S, 'lvl', 3.095, T1, z0, 15.905, T1 + RJ, z1);
  for (const [x0, x1] of [[3.095, 3.127], [15.873, 15.905]]) k.box(2, S, 'lvl', x0, T1, 0.127, x1, T1 + RJ, 8.873);
  const rx = [];
  for (let x = 3.4; x < 15.8; x += 0.61) rx.push(x);
  for (const x of rx) {
    iJoist(2, 'z', x, 0.127, 8.873, T1, RJ);
    for (const z of [0.2, 8.8]) k.box(2, S, 'steel', x + 0.032, T1 - 0.12, z - 0.02, x + 0.036, T1 + 0.2, z + 0.02);
  }
  for (let i = 0; i < rx.length - 1; i++) k.box(2, S, 'framing', rx[i] + 0.032, T1 + 0.25, 4.44, rx[i + 1] - 0.032, T1 + RJ - 0.04, 4.48);
  const ppF = (fr, a0, a1) => sWall(2, fr, 0.265, a0, a1, RD, PT - 0.05, [], { t: 0.089 });
  ppF(uF, XB - 0.07, XT + 0.07);
  ppF(uR, XB - 0.07, XT + 0.07);
  ppF(uW, 0.235, 8.765);
  ppF(uE, 0.235, 8.765);
  // Roof sheathing only at the perimeter nailing zone, so the joists still read in the framing model.
  for (const [x0, z0, x1, z1] of [[3.095, 0.095, 15.905, 0.7], [3.095, 8.3, 15.905, 8.905], [3.095, 0.7, 3.7, 8.3], [15.3, 0.7, 15.905, 8.3]]) k.box(2, S, 'osb', x0, T1 + RJ, z0, x1, RD, z1);

  // ======================================================================================================
  // ARCHITECTURE: a dark-clad ground floor (rain-screen boards over the sheathing) and a white stucco upper box
  // that sits 4 in. proud of it and cantilevers 13 ft over the terrace. Impact-rated, low-e glazing in bronze
  // aluminium frames set back in the reveals; a recessed entry under the planted roof of the one-story wing.
  // ======================================================================================================
  const win = (a, b, s, h, n = 1, extra = {}) => ({ a, b, s, h, n, ...extra });
  const dark = { m: 'mullion', d: 0.32, t: 0.09 };
  const gin = { yi0: G, yi1: T0 - 0.03 };
  // Ground-floor exterior walls
  aWall(0, gF, XB - 0.085, 12, G - 0.1, T0, [win(3.6, 7.4, G, G + 2.44, 3), win(8.2, 11.4, G, G + 2.44, 3)], 'cladding', 0.095, 0.25, { ...gin, c0: 3.25, c1: 11.75 });
  aWall(0, gR, 0, 12, G - 0.1, T0, [win(5.3, 6.9, G + 1.3, G + 2.44, 2)], 'cladding', 0.095, 0.25, { ...gin, c0: 0.25, c1: 11.75 });
  aWall(0, gW, 1.2, 8.905, G - 0.1, T0, [win(4.0, 4.8, G + 1.6, G + 2.2), win(7.1, 7.95, G, G + 2.13, 1, { kind: 'door' })], 'cladding', 0.095, 0.25, { ...gin, c0: 1.45, c1: 8.75 });
  aWall(0, gE, 0.095, 8.905, G - 0.1, T0, [win(1.8, 7.2, G, G + 2.44, 4, { kind: 'slide' })], 'cladding', 0.095, 0.25, { ...gin, c0: 0.25, c1: 8.75 });
  // Recessed entry: a solid pier at the corner, a wood-lined porch, a 7 ft pivot door with a glass sidelight.
  k.box(0, A, 'cladding', 0, G - 0.1, 0, 0.7, T0, 1.2);
  aWall(0, W('x', 1.2, -1), 0.7, XB - 0.085, G, T0, [win(0.95, 2.05, G, G + 2.6, 1, { kind: 'door' }), win(2.2, 2.9, G, G + 2.6)], 'fence', 0.095, 0.25, gin);
  k.box(0, A, 'interior', 0.095, G, 1.2, 0.7, T0 - 0.03, 1.45);
  k.box(0, A, 'fence', XB - 0.115, G, 0, XB - 0.085, T0, 1.2);
  k.box(0, A, 'stone', 0.7, G - 0.03, -0.4, XB - 0.115, G, 1.2);
  k.box(0, A, 'stone', 0.8, 0, -1.0, 2.95, G - 0.13, -0.4);
  k.box(0, A, 'stone', 0.8, 0, -1.6, 2.95, G - 0.26, -1.0);
  numerals(0, gF, '1240', 0.64, 1.95, 0.16);
  k.box(0, A, 'dark', XB - 0.16, G + 1.75, 0.45, XB - 0.115, G + 2.15, 0.6);
  k.box(0, A, 'light', XB - 0.165, G + 1.8, 0.47, XB - 0.16, G + 2.1, 0.58);
  // Wall lights each side of the terrace doors
  for (const z of [1.25, 7.75]) {
    k.box(0, A, 'dark', 12, G + 2.05, z - 0.08, 12.07, G + 2.4, z + 0.08);
    k.box(0, A, 'light', 12.07, G + 2.08, z - 0.06, 12.075, G + 2.37, z + 0.06);
  }
  // Ground floor inside: porcelain floor, the bearing wall between wing and house, powder room, coat closet.
  k.box(0, A, 'stone', 3.25, G, 0.25, 11.75, G + 0.012, 8.75);
  k.box(0, A, 'stone', 0.25, G, 1.45, 3.08, G + 0.012, 8.75);
  const xb = (z0, z1, y0, y1) => k.box(0, A, 'interior', XB - 0.085, y0, z0, XB + 0.085, y1, z1);
  xb(0.25, 1.9, G, T0 - 0.03);
  xb(1.9, 3.2, G + 2.44, T0 - 0.03);
  xb(3.2, 7.9, G, T0 - 0.03);
  xb(7.9, 8.7, G + 2.13, T0 - 0.03);
  xb(8.7, 8.75, G, T0 - 0.03);
  k.box(0, A, 'white', XB - 0.02, G + 0.01, 7.92, XB + 0.02, G + 2.12, 8.68);
  part(0, 'x', 3.3, 0.25, 3.08, G, T0 - 0.03, [[0.4, 1.2], [2.0, 2.8]]);
  part(0, 'x', 5.4, 0.25, 3.08, G, T0 - 0.03);
  part(0, 'z', 1.8, 3.36, 5.34, G, T0 - 0.03);
  k.box(0, A, 'interior', 3.25, G, 6.55, 3.75, T0 - 0.03, 7.0); // services chase beside the stair
  k.box(0, A, 'wood', 0.25, G, 1.8, 0.62, G + 0.45, 3.0); // foyer bench
  // Living: media wall, sofa facing it, rug, coffee table, armchair, lamp and a tall plant.
  k.box(0, A, 'fabric', 4.0, G + 0.012, 3.0, 7.0, G + 0.022, 6.0);
  k.box(0, A, 'wood', 3.25, G, 3.5, 3.72, G + 0.45, 5.7);
  k.box(0, A, 'dark', 3.25, G + 0.95, 3.9, 3.3, G + 1.75, 5.3);
  k.piece(0, A, SOFA, 6.45, G, 4.5, 270);
  k.box(0, A, 'wood', 4.7, G, 3.9, 5.5, G + 0.38, 5.1);
  k.piece(0, A, [['fabric', -0.4, 0.1, -0.4, 0.4, 0.45, 0.4], ['fabric', -0.4, 0.45, 0.25, 0.4, 0.85, 0.4], ['fabric', -0.4, 0.45, -0.4, -0.3, 0.62, 0.25], ['fabric', 0.3, 0.45, -0.4, 0.4, 0.62, 0.25]], 4.8, G, 2.1, 180);
  k.cyl(0, A, 'dark', 7.15, G, 2.9, 0.015, 1.45);
  k.cyl(0, A, 'light', 7.15, G + 1.4, 2.9, 0.17, 0.25);
  k.box(0, A, 'wood', 3.9, G, 1.95, 4.3, G + 0.55, 2.35);
  k.cyl(0, A, 'light', 4.1, G + 0.55, 2.15, 0.14, 0.24);
  k.cyl(0, A, 'white', 7.0, G, 0.75, 0.2, 0.45);
  k.ball(0, A, 'leaf', 7.0, G + 1.1, 0.75, 0.38, 0.7, 0.38);
  // Dining: table for six with a linear pendant over it.
  k.piece(0, A, TABLE(2.2, 1.0), 9.8, G, 2.4, 0);
  for (const dx of [-0.7, 0, 0.7]) {
    k.piece(0, A, CHAIR, 9.8 + dx, G, 1.7, 180);
    k.piece(0, A, CHAIR, 9.8 + dx, G, 3.1, 0);
  }
  for (const x of [9.2, 10.4]) k.box(0, A, 'dark', x - 0.004, G + 1.76, 2.396, x + 0.004, T0 - 0.03, 2.404);
  k.box(0, A, 'dark', 9.05, G + 1.7, 2.35, 10.55, G + 1.76, 2.45);
  k.box(0, A, 'light', 9.07, G + 1.695, 2.36, 10.53, G + 1.7, 2.44);
  // Kitchen: island with prep sink and stools, cooktop wall with hood, tall pantry, fridge and oven columns.
  k.box(0, A, 'white', 8.6, G, 5.05, 11.2, G + 0.88, 5.9);
  k.box(0, A, 'stone', 8.55, G + 0.88, 4.8, 11.25, G + 0.92, 5.95);
  for (const x of [9.0, 9.7, 10.4]) k.piece(0, A, STOOL, x, G, 4.45);
  k.box(0, A, 'white', 9.6, G, 8.15, 11.75, G + 0.88, 8.75);
  k.box(0, A, 'stone', 9.6, G + 0.88, 8.12, 11.75, G + 0.92, 8.75);
  k.box(0, A, 'stone', 9.6, G + 0.92, 8.7, 11.75, G + 1.55, 8.75);
  k.box(0, A, 'dark', 10.35, G + 0.92, 8.25, 11.05, G + 0.93, 8.7);
  k.box(0, A, 'metal', 10.3, G + 1.95, 8.2, 11.1, G + 2.05, 8.75);
  k.box(0, A, 'white', 9.6, G + 1.55, 8.45, 10.25, G + 2.4, 8.75);
  k.box(0, A, 'white', 11.15, G + 1.55, 8.45, 11.75, G + 2.4, 8.75);
  k.box(0, A, 'white', 8.4, G, 8.1, 9.6, G + 2.4, 8.75);
  for (const [x0, x1] of [[9.62, 10.23], [11.17, 11.73]]) k.box(0, A, 'light', x0, G + 1.53, 8.47, x1, G + 1.55, 8.73);
  k.box(0, A, 'metal', 8.42, G + 0.05, 8.08, 9.0, G + 2.3, 8.1);
  k.box(0, A, 'white', 11.15, G, 7.3, 11.75, G + 2.4, 8.12);
  k.box(0, A, 'dark', 11.13, G + 0.9, 7.42, 11.15, G + 1.5, 8.0);
  // Stair: oak treads on a steel stringer along the back wall, glass guard with a steel handrail.
  const rise = (L1 - G) / 16;
  for (let i = 1; i <= 15; i++) {
    const x1 = 8.3 - (i - 1) * 0.28;
    const y = G + i * rise;
    k.box(0, A, 'wood', x1 - 0.3, y - 0.045, 7.87, x1, y, 8.74);
  }
  const ang = Math.atan2(15 * rise, 4.2);
  const sq = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), -ang);
  k.push(0, A, 'dark', 'box', new THREE.Vector3(6.2, G + 7.5 * rise - 0.12, 8.3), sq, new THREE.Vector3(4.6, 0.25, 0.1));
  k.push(0, A, 'glass', 'box', new THREE.Vector3(6.2, G + 7.5 * rise + 0.5, 7.88), sq, new THREE.Vector3(4.5, 0.95, 0.015));
  k.pipe(0, A, 'metal', [8.3, G + rise + 0.95, 7.88], [4.1, L1 + 0.95, 7.88], 0.022);
  for (let i = 2; i <= 14; i += 3) k.box(0, A, 'light', 8.3 - (i - 1) * 0.28 - 0.2, G + i * rise + 0.22, 8.735, 8.3 - (i - 1) * 0.28 - 0.08, G + i * rise + 0.28, 8.75);
  // Laundry in the services room
  k.box(0, A, 'white', 1.3, G, 8.15, 1.95, G + 0.88, 8.75);
  k.box(0, A, 'white', 2.0, G, 8.15, 2.65, G + 0.88, 8.75);
  k.box(0, A, 'wood', 1.3, G + 1.6, 8.4, 2.95, G + 1.64, 8.75);

  // ---- Level 1 shell: white stucco over foam, deep reveals, bronze picture-frame surrounds on the street front ----
  const uin = { yi0: L1, yi1: T1 - 0.03 };
  aWall(1, uF, 2.9, 16.1, SB, T1, [win(3.9, 6.7, L1 + 0.6, L1 + 2.44, 2, { sur: dark }), win(8.0, 10.8, L1 + 0.6, L1 + 2.44, 2, { sur: dark }), win(12.2, 15.3, L1 + 0.6, L1 + 2.44, 3, { sur: dark })], 'render', 0.195, 0.35, { ...uin, c0: 3.25, c1: 15.75 });
  // Vertical cedar screens stand clear of the stucco piers between the bedroom windows.
  for (const [a, b] of [[3.0, 3.63], [6.96, 7.73], [11.07, 11.94], [15.55, 16.02]]) {
    for (const y of [L1 + 0.52, L1 + 2.48]) k.box(1, A, 'mullion', a, y, -0.17, b, y + 0.04, -0.1);
    for (let x = a; x < b - 0.04; x += 0.108) k.box(1, A, 'cedar', x, L1 + 0.01, -0.365, x + 0.057, T1 - .088, -0.17);
  }
  k.box(1, A, 'mullion', 2.9, SB, -0.118, 16.1, SB + 0.045, -0.1);
  k.box(1, A, 'mullion', 16.1, SB, -0.1, 16.118, SB + 0.045, 9.1);
  aWall(1, uR, 2.9, 16.1, SB, T1, [win(4.6, 7.0, L1 + 0.9, L1 + 2.44, 2), win(9.6, 10.9, L1 + 1.45, L1 + 2.25), win(14.0, 15.3, L1 + 1.45, L1 + 2.25)], 'render', 0.195, 0.35, { ...uin, c0: 3.25, c1: 15.75 });
  aWall(1, uW, 0.095, 8.905, SB, T1, [win(1.3, 2.5, L1 + 0.6, L1 + 2.44), win(7.3, 8.3, L1 + 0.9, L1 + 2.44)], 'render', 0.195, 0.35, { ...uin, c0: 0.25, c1: 8.75 });
  aWall(1, uE, 0.095, 8.905, SB, T1, [win(0.6, 5.3, L1, L1 + 2.44, 3, { kind: 'slide' }), win(6.5, 8.2, L1 + 1.45, L1 + 2.25)], 'render', 0.195, 0.35, { ...uin, c0: 0.25, c1: 8.75 });
  // Sheer curtains stacked at the sides of the main windows: off-white by day, glowing (backlit) at dusk.
  const sheer = (f, ax, c, stacks, y0, y1) => stacks.forEach(([a0, a1]) => (ax === 'x' ? k.box(f, A, 'light', a0, y0, c, a1, y1, c + 0.05) : k.box(f, A, 'light', c - 0.05, y0, a0, c, y1, a1)));
  sheer(1, 'x', 0.27, [[3.32, 4.2], [6.4, 7.15], [7.45, 8.3], [10.5, 11.5], [11.75, 12.5], [15.0, 15.7]], L1 + 0.02, T1 - 0.06);
  sheer(1, 'z', 15.73, [[0.3, 0.85], [5.05, 5.75]], L1 + 0.02, T1 - 0.06);
  sheer(0, 'x', 0.27, [[3.3, 3.85], [7.2, 7.4], [8.0, 8.45], [11.15, 11.7]], G + 0.02, T0 - 0.06);
  sheer(0, 'z', 11.73, [[0.3, 2.05]], G + 0.02, T0 - 0.06);
  // Juliet guard: a frameless glass panel on stand-offs across the bedroom doors at the end of the cantilever.
  k.box(1, A, 'railGlass', 16.1, L1 + 0.02, 0.5, 16.115, L1 + 1.1, 5.4);
  for (const z of [0.75, 2.95, 5.15]) for (const y of [L1 + 0.15, L1 + 0.85]) k.box(1, A, 'metal', 16.08, y - 0.03, z - 0.03, 16.12, y + 0.03, z + 0.03);
  // Timber soffit under the cantilever with recessed downlights.
  k.box(1, A, 'timber', 12.0, SB, 0.095, 15.905, SB + 0.03, 8.905);

  // Ground-floor ceiling, hung from the level 1 joists, with a soffit along the supply trunk; porch soffit.
  k.box(1, A, 'interior', 3.25, T0 - 0.03, 0.25, 11.75, T0, 7.85);
  k.box(1, A, 'interior', 3.25, T0 - 0.03, 7.85, 4.1, T0, 8.75);
  k.box(1, A, 'interior', 7.45, T0 - 0.03, 7.85, 11.75, T0, 8.75);
  k.box(1, A, 'interior', 0.25, T0 - 0.03, 1.45, 3.08, T0, 8.75);
  k.box(1, A, 'interior', 3.25, 2.74, 6.15, 11.75, T0 - 0.03, 6.67);
  k.box(1, A, 'fence', 0.7, T0 - 0.05, 0.0, XB - 0.085, T0 - 0.02, 1.2);
  k.cyl(1, A, 'light', 1.9, T0 - 0.056, 0.6, 0.07, 0.008);
  // Level 1 floor and rooms: three bedrooms off a corridor, two baths, walk-in closet, linen, services chase.
  k.box(1, A, 'wood', 3.25, L1 - 0.012, 0.25, 15.75, L1, 7.85);
  k.box(1, A, 'wood', 3.25, L1 - 0.012, 7.85, 4.1, L1, 8.75);
  k.box(1, A, 'wood', 7.4, L1 - 0.012, 7.85, 15.75, L1, 8.75);
  const yc = T1 - 0.03;
  part(1, 'x', 5.01, 3.85, 11.6, L1, yc, [[6.38, 7.13], [7.42, 8.15]]);
  part(1, 'z', 7.3, 0.25, 4.95, L1, yc);
  part(1, 'z', 11.6, 0.25, 6.1, L1, yc, [[5.1, 5.85]]);
  part(1, 'x', 5.9, 11.66, 15.75, L1, yc, [[11.85, 12.65], [14.7, 15.5]]);
  part(1, 'z', 13.4, 5.96, 8.75, L1, yc);
  part(1, 'x', 6.1, 7.4, 11.6, L1, yc, [[7.6, 8.4], [9.2, 10.0]]);
  part(1, 'z', 8.9, 6.16, 8.75, L1, yc);
  part(1, 'z', 7.4, 6.16, 8.75, L1, yc);
  part(1, 'x', 6.9, 3.25, 3.85, L1, yc);
  part(1, 'z', 3.85, 4.95, 6.96, L1, yc);
  // Glass guard round the stairwell
  k.box(1, A, 'glass', 4.1, L1, 7.84, 7.4, L1 + 1.05, 7.86);
  k.box(1, A, 'metal', 4.1, L1 + 1.05, 7.83, 7.4, L1 + 1.08, 7.87);
  // Bedrooms
  // Bedrooms: beds with bedside lamps and a backlit headboard (they read as lit rooms at dusk)
  k.piece(1, A, BED, 4.95, L1, 3.83, 180);
  k.piece(1, A, BED, 9.55, L1, 3.83, 180);
  k.piece(1, A, BED, 12.83, L1, 2.9, 270);
  for (const [x, z] of [[3.8, 4.68], [6.1, 4.68], [8.4, 4.68], [10.7, 4.68], [11.98, 1.75], [11.98, 4.05]]) {
    k.cyl(1, A, 'dark', x, L1 + 0.5, z, 0.015, 0.16);
    k.cyl(1, A, 'light', x, L1 + 0.64, z, 0.15, 0.24);
  }
  for (const x of [4.95, 9.55]) k.box(1, A, 'light', x - 0.85, L1 + 1.06, 4.925, x + 0.85, L1 + 1.1, 4.95);
  k.box(1, A, 'light', 11.66, L1 + 1.06, 2.05, 11.685, L1 + 1.1, 3.75);
  k.piece(1, A, TABLE(1.2, 0.55, 'white'), 4.4, L1, 0.75, 0);
  k.piece(1, A, CHAIR, 4.4, L1, 1.3, 0);
  for (const x0 of [6.62, 10.95]) k.box(1, A, 'wood', x0, L1, 2.6, x0 + 0.6, L1 + 2.3, 4.9);
  k.box(1, A, 'fabric', 12.1, L1 + 0.012, 1.2, 15.2, L1 + 0.022, 4.6);
  k.piece(1, A, [['fabric', -0.4, 0.1, -0.4, 0.4, 0.45, 0.4], ['fabric', -0.4, 0.45, 0.25, 0.4, 0.85, 0.4]], 15.0, L1, 4.9, 270);
  // Walk-in closet, linen shelves, bathroom casework and shower glass
  for (const [x0, z0, x1, z1] of [[11.7, 6.0, 13.34, 6.45], [11.7, 8.25, 13.34, 8.75], [7.45, 6.25, 7.85, 8.7]]) k.box(1, A, 'wood', x0, L1, z0, x1, L1 + 2.2, z1);
  k.box(1, A, 'wood', 13.55, L1, 8.25, 14.85, L1 + 0.85, 8.75);
  k.box(1, A, 'stone', 13.5, L1 + 0.85, 8.2, 14.9, L1 + 0.89, 8.75);
  k.box(1, A, 'wood', 11.0, L1, 6.5, 11.54, L1 + 0.85, 7.7);
  k.box(1, A, 'stone', 10.96, L1 + 0.85, 6.45, 11.54, L1 + 0.89, 7.75);
  k.box(1, A, 'glass', 9.02, L1, 7.48, 10.0, L1 + 2.0, 7.5);
  k.box(1, A, 'glass', 15.2, L1, 5.96, 15.22, L1 + 2.0, 6.9);
  for (const [x, z0, z1] of [[11.53, 6.6, 7.6], [13.42, 8.25, 8.75]]) k.box(1, A, 'white', x, L1 + 1.1, z0, x + 0.02, L1 + 1.9, z1);

  // ---- Planted roof on the one-story wing (level 1) ----
  k.box(1, A, 'roof', 0.2, L1 - 0.02, 0.2, 2.9, L1 + 0.02, 8.8);
  k.box(1, A, 'green', 0.45, L1 + 0.02, 0.45, 2.65, GR, 8.55);
  for (let i = 0; i < 26; i++) {
    const x = 0.7 + ((i * 7) % 5) * 0.42 + ((i * 13) % 7) * 0.03;
    const z = 0.8 + i * 0.29;
    k.ball(1, A, i % 3 ? 'green' : 'leaf', x, GR + 0.02, z, 0.17 + (i % 4) * 0.04, 0.09 + (i % 3) * 0.03, 0.17 + (i % 4) * 0.04);
  }
  for (const [x0, z0, x1, z1, y0] of [[0, 0, 0.2, 9, T0], [0.2, 0, 2.9, 0.2, SB], [0.2, 8.8, 2.9, 9, T0]]) k.box(1, A, 'cladding', x0, y0, z0, x1, WP, z1);
  for (const [x0, z0, x1, z1] of [[-0.03, -0.03, 0.23, 9.03], [0.23, -0.03, 2.9, 0.23], [0.23, 8.77, 2.9, 9.03]]) k.box(1, A, 'metal', x0, WP, z0, x1, WP + 0.03, z1);

  // ---- Roof: parapet with aluminium coping, membrane on tapered insulation, hatch, scuppers to downspouts ----
  const rin = { yi0: RF, yi1: PT, inner: 'render' };
  aWall(2, uF, 2.9, 16.1, T1, PT, [], 'render', 0.195, 0.35, { ...rin, c0: 3.25, c1: 15.75 });
  aWall(2, uR, 2.9, 16.1, T1, PT, [], 'render', 0.195, 0.35, { ...rin, c0: 3.25, c1: 15.75 });
  aWall(2, uW, 0.095, 8.905, T1, PT, [], 'render', 0.195, 0.35, { ...rin, c0: 0.25, c1: 8.75 });
  aWall(2, uE, 0.095, 8.905, T1, PT, [], 'render', 0.195, 0.35, { ...rin, c0: 0.25, c1: 8.75 });
  for (const [x0, z0, x1, z1] of [[2.87, -0.13, 16.13, 0.28], [2.87, 8.72, 16.13, 9.13], [2.87, 0.28, 3.28, 8.72], [15.72, 0.28, 16.13, 8.72]]) k.box(2, A, 'metal', x0, PT, z0, x1, PT + 0.04, z1);
  k.box(2, A, 'roof', 3.25, RD, 0.25, 15.75, RF, 8.75);
  k.box(2, A, 'interior', 3.25, T1 - 0.03, 0.25, 15.75, T1, 8.75);
  k.box(2, A, 'interior', 3.85, 5.84, 5.07, 11.6, T1 - 0.03, 5.98);
  k.box(2, A, 'interior', 11.66, 5.84, 5.3, 14.9, T1 - 0.03, 5.84);
  k.box(2, A, 'metal', 3.5, RF, 7.9, 4.3, RF + 0.22, 8.6);
  k.box(2, A, 'dark', 3.55, RF + 0.22, 7.95, 4.25, RF + 0.24, 8.55);
  // Roof drains west through two scuppers to downspouts onto the planted roof, which drains to the ground at
  // its west corners; nothing drains off the cantilever.
  for (const z of [0.8, 8.2]) {
    k.box(2, A, 'metal', 2.8, RF, z - 0.12, 3.25, RF + 0.1, z + 0.12);
    k.box(2, A, 'metal', 2.6, RF - 0.4, z - 0.16, 2.84, RF + 0.04, z + 0.16);
    k.cyl(2, A, 'metal', 2.72, T1, z, 0.05, RF - 0.4 - T1);
    k.cyl(1, A, 'metal', 2.72, GR, z, 0.05, T1 - GR);
    k.box(1, A, 'stone', 2.45, L1 + 0.02, z - 0.25, 2.9, GR + 0.02, z + 0.25);
  }
  for (const z of [0.45, 8.55]) {
    k.box(1, A, 'metal', -0.12, GR - 0.05, z - 0.1, 0.05, GR + 0.05, z + 0.1);
    k.cyl(0, A, 'metal', -0.09, 0.05, z, 0.05, T0 - 0.05);
    k.cyl(1, A, 'metal', -0.09, T0, z, 0.05, GR - T0 - 0.05);
    k.box(0, A, 'stone', -0.4, 0, z - 0.2, 0.0, 0.05, z + 0.2);
  }

  // ======================================================================================================
  // MEP. HVAC: a 3-ton variable-speed heat pump; the air handler, ERV and dehumidifier sit in the services room
  // of the wing. Supply trunks run in soffits under the joists, branches in the joist bays (parallel to the
  // joists, never through them or the beams). Plumbing: under-slab drains, risers in the wall cavities. Electrical:
  // 200 A service, transfer switch, 8.4 kW PV, EV charger under the carport.
  // ======================================================================================================
  const bay1 = (i) => 3.553 + SP * i; // centres of the level 1 joist bays
  const bayR = (i) => 3.705 + 0.61 * i; // centres of the roof joist bays
  const diffuser = (f, x, z, yc, yd) => {
    k.box(f, P, 'mech', x - 0.13, yc, z - 0.13, x + 0.13, yd, z + 0.13);
    k.box(f, P, 'metal', x - 0.24, yc - 0.015, z - 0.24, x + 0.24, yc, z + 0.24);
  };
  // ---- Air handler (vertical, on its return-air platform), dehumidifier and ERV ----
  k.box(0, P, 'mech', 2.3, G, 6.1, 2.95, G + 0.45, 7.0);
  k.box(0, P, 'equip', 2.32, G + 0.45, 6.12, 2.93, G + 1.85, 6.7);
  k.box(0, P, 'mech', 2.35, G + 1.85, 6.15, 2.9, 2.7, 6.67);
  k.duct(0, P, 'mech', [[2.62, 2.7, 6.41], [2.62, 2.9, 6.41]], 0.3, 0);
  k.box(0, P, 'metal', XB + 0.085, G + 0.15, 6.26, XB + 0.095, G + 0.55, 6.56); // return grille in the hall
  k.box(0, P, 'metal', 2.35, G + 0.95, 5.45, 2.95, G + 0.98, 6.05);
  k.box(0, P, 'equip', 2.38, G + 0.98, 5.5, 2.92, G + 1.5, 6.0);
  k.run(0, P, 'mech', [[2.65, G + 1.5, 5.8], [2.65, 2.45, 5.8], [2.65, 2.45, 6.15]], 0.07);
  k.box(0, P, 'equip', 1.0, 2.68, 7.25, 1.8, 3.02, 7.85);
  for (const x of [1.15, 1.65]) {
    k.run(0, P, 'mech', [[x, 2.85, 7.85], [x, 2.85, 9.0]], 0.07);
    k.box(0, P, 'metal', x - 0.11, 2.74, 9.0, x + 0.11, 2.96, 9.14);
  }
  k.run(0, P, 'mech', [[1.8, 2.85, 7.55], [2.55, 2.85, 7.55], [2.55, 2.85, 6.9], [2.55, G + 0.45, 6.9]], 0.07);
  // ---- Condenser on the main roof (above flood level, out of the yard) on a galvanised stand, with its
  // disconnect on the parapet. The line set drops through a pitch pocket into the services chase, between the
  // supply and return risers, through a level 1 joist bay and along the hall soffit beside the trunk to the
  // air handler. Suction line (insulated) and liquid line. ----
  k.box(2, P, 'equip', 3.75, RF + 0.3, 4.9, 4.65, RF + 1.2, 5.8);
  k.cyl(2, P, 'dark', 4.2, RF + 1.2, 5.35, 0.38, 0.02);
  k.cyl(2, P, 'metal', 4.2, RF + 1.22, 5.35, 0.08, 0.03);
  for (const z of [4.98, 5.72]) {
    k.box(2, P, 'metal', 3.65, RF + 0.24, z - 0.04, 4.75, RF + 0.3, z + 0.04);
    for (const x of [3.7, 4.7]) {
      k.box(2, P, 'metal', x - 0.03, RF + 0.02, z - 0.03, x + 0.03, RF + 0.24, z + 0.03);
      k.box(2, P, 'dark', x - 0.07, RF, z - 0.07, x + 0.07, RF + 0.02, z + 0.07);
    }
  }
  k.box(2, P, 'elec', 3.25, RF + 0.38, 5.15, 3.36, RF + 0.72, 5.45);
  k.run(2, P, 'elec', [[3.36, RF + 0.5, 5.35], [3.75, RF + 0.5, 5.35]], 0.012);
  k.pipe(2, P, 'elec', [3.31, RF + 0.38, 5.3], [3.31, T1, 5.3], 0.014);
  k.pipe(1, P, 'elec', [3.31, T1, 5.3], [3.31, 5.95, 5.3], 0.014);
  k.box(2, P, 'metal', 3.42, RF, 6.5, 3.68, RF + 0.22, 6.7);
  const ls = [[3.5, 0.026, RF + 0.42, 5.72, 2.86, 2.82, 6.85, 2.05], [3.6, 0.012, RF + 0.34, 5.6, 2.94, 2.88, 6.88, 1.9]];
  for (const [x, r, yr, zc, yh, xa, za, ya] of ls) {
    k.run(2, P, 'mech', [[3.75, yr, zc], [x, yr, zc], [x, yr, 6.6], [x, T1, 6.6]], r);
    k.pipe(1, P, 'mech', [x, T1, 6.6], [x, T0, 6.6], r);
    k.run(0, P, 'mech', [[x, T0, 6.6], [x, yh, 6.6], [xa, yh, 6.6], [xa, yh, za], [xa, ya, za], [xa, ya, 6.7]], r);
  }
  // ---- Ground-floor supply: trunk in the soffit along the hall, branches in the joist bays, ceiling diffusers ----
  k.duct(0, P, 'mech', [[2.62, 2.9, 6.41], [6.6, 2.9, 6.41]], 0.3, 0.24);
  k.duct(0, P, 'mech', [[6.6, 2.92, 6.41], [11.25, 2.92, 6.41]], 0.24, 0.2);
  for (const i of [2, 7, 14, 18]) {
    const x = bay1(i);
    k.duct(0, P, 'mech', [[x, 3.0, 6.41], [x, 3.28, 6.41]], 0.2, 0);
    k.duct(0, P, 'mech', [[x, 3.28, 6.41], [x, 3.28, 1.95]], 0.2, 0.17);
    for (const z of [2.05, 4.45]) diffuser(0, x, z, T0 - 0.03, 3.195);
  }
  k.box(0, P, 'metal', 9.3, 2.8, 6.67, 11.0, 2.9, 6.69); // linear slot diffuser toward the kitchen
  // Kitchen hood exhaust up into a joist bay and out through the rear rim board.
  k.cyl(0, P, 'mech', bay1(18), G + 2.05, 8.48, 0.1, 3.3 - G - 2.05);
  k.run(0, P, 'mech', [[bay1(18), 3.3, 8.48], [bay1(18), 3.3, 9.1]], 0.1);
  k.box(0, P, 'metal', bay1(18) - 0.14, 3.16, 9.1, bay1(18) + 0.14, 3.44, 9.2);
  // Powder-room exhaust along a wing joist bay to a wall cap.
  k.cyl(0, P, 'equip', 0.9, T0 - 0.05, 4.563, 0.12, 0.06);
  k.run(0, P, 'mech', [[0.9, 3.2, 4.563], [-0.02, 3.2, 4.563]], 0.05);
  // ---- Level 1 supply: riser in the services chase, trunk in the corridor soffit, branches in the roof bays ----
  k.duct(0, P, 'mech', [[bay1(0), 3.0, 6.41], [bay1(0), L1, 6.41]], 0.26, 0);
  k.duct(1, P, 'mech', [[bay1(0), L1, 6.41], [bay1(0), 5.98, 6.41]], 0.26, 0);
  k.duct(1, P, 'mech', [[bay1(0), 5.98, 6.41], [bay1(0), 5.98, 5.5], [8.0, 5.98, 5.5]], 0.3, 0.24);
  k.duct(1, P, 'mech', [[8.0, 5.98, 5.5], [14.7, 5.98, 5.5]], 0.25, 0.22);
  for (const [i, z1] of [[1, 7.3], [3, 1.35], [9, 1.35], [11, 7.6], [15, 1.35], [17, 3.4], [18, 7.6]]) {
    const x = bayR(i);
    k.duct(1, P, 'mech', [[x, 6.08, 5.5], [x, 6.32, 5.5]], 0.2, 0);
    k.duct(1, P, 'mech', [[x, 6.32, 5.5], [x, 6.32, z1]], 0.2, 0.17);
    diffuser(1, x, z1 + (z1 < 5.5 ? 0.1 : -0.1), T1 - 0.03, 6.235);
  }
  // Return: grille in the chase at the landing, riser down the chase into the air-handler platform.
  k.box(1, P, 'metal', 3.91, L1 + 1.9, 6.45, 3.92, L1 + 2.35, 6.88);
  k.duct(1, P, 'mech', [[3.7, L1 + 2.1, 6.78], [bay1(0), L1 + 2.1, 6.78], [bay1(0), L1, 6.78]], 0.24, 0.22);
  k.duct(0, P, 'mech', [[bay1(0), L1, 6.78], [bay1(0), G + 0.3, 6.78], [2.9, G + 0.3, 6.78]], 0.24, 0.22);
  // Bath exhaust fans to wall caps on the rear facade.
  for (const [x, z] of [[bayR(10), 7.9], [bayR(19), 7.4]]) {
    k.cyl(1, P, 'equip', x, T1 - 0.08, z, 0.13, 0.05);
    k.run(1, P, 'mech', [[x, T1 - 0.03, z], [x, 6.3, z], [x, 6.3, 9.12]], 0.05);
    k.box(1, P, 'metal', x - 0.1, 6.2, 9.1, x + 0.1, 6.4, 9.18);
  }

  // ---- Plumbing ----
  // 80 gal heat-pump water heater; cold main up from the slab; hot and cold across the services-room ceiling,
  // up the bearing-wall cavity and along the corridor soffit, then up into roof bays and down the wet walls.
  k.cyl(0, P, 'white', 0.7, G, 8.35, 0.32, 1.65);
  k.cyl(0, P, 'equip', 0.7, G + 1.65, 8.35, 0.3, 0.22);
  k.run(0, P, 'plumb', [[0.45, 0.1, 7.55], [0.45, 2.98, 7.55], [0.45, 2.98, 6.92], [XB + 0.035, 2.98, 6.92], [XB + 0.035, L1, 6.92]], 0.018);
  k.box(0, P, 'metal', 0.4, G + 0.9, 7.5, 0.5, G + 1.05, 7.6);
  k.run(0, P, 'plumb', [[0.62, G + 1.87, 8.35], [0.62, 2.98, 8.35], [0.62, 2.98, 6.7], [XB + 0.035, 2.98, 6.7], [XB + 0.035, L1, 6.7]], 0.018);
  for (const z of [6.7, 6.92]) {
    const zz = z < 6.8 ? 5.82 : 5.9;
    k.run(1, P, 'plumb', [[XB + 0.035, L1, z], [XB + 0.035, 6.3, z], [3.9, 6.3, z], [3.9, 6.3, zz], [3.9, 5.95, zz], [bayR(17) + 0.1, 5.95, zz]], 0.016);
    for (const i of [9, 17]) {
      const x = bayR(i) + (z < 6.8 ? -0.07 : 0.07);
      k.run(1, P, 'plumb', [[x, 5.95, zz], [x, 6.32, zz], [x, 6.32, 8.82], [x, L1 + 0.6, 8.82]], 0.016);
    }
  }
  // Ground-floor fixtures and drains: under-slab PVC to a main that leaves under the entry for the street sewer.
  k.piece(0, P, WC, 0.55, G, 4.0, 90);
  k.box(0, P, 'white', 1.0, G + 0.8, 5.05, 1.6, G + 0.95, 5.34);
  k.box(0, P, 'metal', 9.75, G + 0.92, 5.6, 10.25, G + 0.93, 5.85);
  k.pipe(0, P, 'metal', [10.0, G + 0.92, 5.88], [10.0, G + 1.25, 5.88], 0.015);
  const ud = 0.13;
  k.run(0, P, 'plumb', [[11.62, ud, 8.55], [2.4, ud, 8.55], [2.4, ud, -0.2], [2.4, -0.3, -1.0]], 0.05);
  k.run(0, P, 'plumb', [[9.9, ud, 5.7], [9.9, ud, 8.55]], 0.035);
  k.run(0, P, 'plumb', [[0.55, ud, 4.1], [2.4, ud, 4.1]], 0.045);
  k.run(0, P, 'plumb', [[1.3, ud, 5.2], [1.3, ud, 4.1]], 0.03);
  k.pipe(0, P, 'plumb', [9.9, ud, 5.7], [9.9, G + 0.5, 5.7], 0.025);
  k.pipe(0, P, 'plumb', [0.55, ud, 4.1], [0.55, G, 4.1], 0.045);
  k.pipe(0, P, 'plumb', [2.8, ud, 8.55], [2.8, G + 1.1, 8.55], 0.03);
  k.pipe(0, P, 'plumb', [2.4, -0.2, -0.9], [2.4, 0.12, -0.9], 0.05);
  k.cyl(0, P, 'metal', 2.4, 0.08, -0.9, 0.07, 0.06);
  // Stacks: bath 2 in the back wall behind the pantry; the master bath drains back over the bearing wall.
  for (const [x, z] of [[9.2, 8.8], [11.62, 8.55]]) k.pipe(0, P, 'plumb', [x, ud, z], [x, T0 + 0.15, z], 0.045);
  k.run(0, P, 'plumb', [[9.2, ud, 8.8], [9.2, ud, 8.55]], 0.045);
  k.pipe(1, P, 'plumb', [9.2, T0 + 0.15, 8.8], [9.2, T1 + RJ, 8.8], 0.04);
  k.run(1, P, 'plumb', [[10.2, L1, 8.55], [10.2, T0 + 0.15, 8.55], [9.2, T0 + 0.15, 8.55], [9.2, T0 + 0.15, 8.8]], 0.045);
  k.run(1, P, 'plumb', [[15.3, L1, 7.8], [15.3, T0 + 0.15, 7.8], [15.3, T0 + 0.15, 8.55], [11.62, T0 + 0.15, 8.55]], 0.045);
  k.run(1, P, 'plumb', [[13.7, L1, 7.85], [13.7, T0 + 0.18, 7.85], [13.7, T0 + 0.18, 8.55]], 0.045);
  k.pipe(1, P, 'plumb', [14.2, T0 + 0.15, 8.55], [14.2, L1 + 0.5, 8.55], 0.035);
  k.run(1, P, 'plumb', [[14.2, L1 + 0.5, 8.55], [14.2, L1 + 0.5, 8.82], [14.2, T1 + RJ, 8.82]], 0.035);
  for (const [x, z] of [[9.2, 8.8], [14.2, 8.82]]) k.pipe(2, P, 'plumb', [x, T1 + RJ, z], [x, RF + 0.35, z], 0.04);
  // Level 1 fixtures: bath 2 (WC, vanity, shower) and the master bath (WC, double vanity, freestanding tub).
  k.piece(1, P, WC, 10.2, L1, 8.45, 0);
  k.box(1, P, 'white', 10.75, L1 + 0.85, 8.3, 11.45, L1 + 0.9, 8.7);
  k.box(1, P, 'white', 9.04, L1, 7.52, 9.98, L1 + 0.05, 8.73);
  k.pipe(1, P, 'metal', [9.5, L1 + 1.0, 8.74], [9.5, L1 + 2.0, 8.74], 0.012);
  k.piece(1, P, WC, 13.7, L1, 7.75, 90);
  for (const x of [13.85, 14.55]) k.box(1, P, 'white', x - 0.22, L1 + 0.89, 8.3, x + 0.22, L1 + 0.94, 8.65);
  k.box(1, P, 'white', 14.95, L1, 6.25, 15.7, L1 + 0.58, 7.95);
  k.box(1, P, 'water', 15.03, L1 + 0.35, 6.33, 15.62, L1 + 0.5, 7.87);
  k.box(1, P, 'white', 10.8, L1, 8.25, 11.5, L1 + 0.85, 8.75);

  // ---- Electrical ----
  // Meter, PV disconnect and generator inlet outside the services room; 200 A panel and transfer switch inside.
  k.box(0, P, 'elec', -0.16, 1.25, 5.75, -0.02, 1.7, 6.05);
  k.cyl(0, P, 'metal', -0.09, 1.7, 5.9, 0.08, 0.06);
  k.pipe(0, P, 'elec', [-0.09, 1.25, 5.9], [-0.09, -0.3, 5.9], 0.03);
  k.box(0, P, 'elec', -0.14, 1.3, 5.2, -0.02, 1.62, 5.45);
  k.box(0, P, 'elec', -0.1, 0.75, 6.35, -0.02, 0.95, 6.55);
  k.box(0, P, 'elec', 0.25, 1.2, 5.7, 0.37, 2.05, 6.15);
  k.box(0, P, 'elec', 0.25, 1.35, 6.3, 0.35, 1.85, 6.65);
  k.pipe(0, P, 'elec', [-0.02, 1.5, 5.9], [0.25, 1.5, 5.9], 0.025);
  k.run(0, P, 'elec', [[0.3, 1.6, 6.15], [0.3, 1.6, 6.3]], 0.02);
  k.run(0, P, 'elec', [[0.3, 1.0, 6.55], [-0.02, 1.0, 6.45]], 0.02);
  // Home runs: up from the panel, along the services-room ceiling and the hall soffit; riser to level 1 in the
  // bearing-wall cavity, then along the corridor soffit.
  k.run(0, P, 'elec', [[0.31, 2.05, 6.0], [0.31, 2.95, 6.0], [0.31, 2.95, 6.2], [11.2, 2.95, 6.2]], 0.014);
  k.run(0, P, 'elec', [[0.36, 2.05, 5.85], [0.36, 2.92, 5.85], [XB - 0.03, 2.92, 5.85], [XB - 0.03, L1, 5.85]], 0.014);
  k.run(1, P, 'elec', [[XB - 0.03, L1, 5.85], [XB - 0.03, 5.95, 5.85], [3.32, 5.95, 5.85], [3.32, 5.95, 5.15], [11.5, 5.95, 5.15]], 0.014);
  // EV charger on the carport wall, fed through the wall cavity.
  k.run(0, P, 'elec', [[0.31, 1.2, 5.75], [0.165, 1.0, 5.75], [0.165, 1.0, 3.6], [-0.02, 1.0, 3.6]], 0.014);
  k.box(0, P, 'elec', -0.15, 1.0, 3.45, -0.02, 1.42, 3.75);
  k.box(0, P, 'dark', -0.12, 1.1, 3.82, -0.02, 1.3, 3.95);
  k.run(0, P, 'dark', [[-0.13, 1.05, 3.6], [-0.3, 0.5, 3.6], [-0.3, 0.5, 3.9], [-0.12, 1.15, 3.88]], 0.012);
  // PV: home-run conduit from the array across the roof and down the services chase to the panel.
  k.box(2, P, 'elec', 5.15, RF, 6.5, 5.4, RF + 0.2, 6.8);
  k.run(2, P, 'elec', [[5.15, RF + 0.1, 6.65], [3.82, RF + 0.1, 6.65], [3.82, RF + 0.1, 6.2], [3.82, T1, 6.2]], 0.02);
  k.pipe(1, P, 'elec', [3.82, T1, 6.2], [3.82, L1, 6.2], 0.02);
  k.run(0, P, 'elec', [[3.82, L1, 6.2], [3.82, 3.04, 6.2], [0.42, 3.04, 6.2], [0.42, 2.05, 6.1]], 0.02);
  // Lights and smoke alarms on both floors
  const dl = (f, y, pts) => pts.forEach(([x, z]) => k.cyl(f, P, 'light', x, y - 0.012, z, 0.075, 0.012));
  dl(0, T0 - 0.03, [[4.6, 1.3], [6.2, 1.3], [5.4, 5.5], [8.9, 7.3], [10.5, 7.3], [1.6, 2.4], [1.6, 6.9], [0.9, 4.0], [5.4, 7.4]]);
  dl(1, T1 - 0.03, [[5.2, 1.6], [9.4, 1.6], [13.4, 1.2], [14.9, 3.9], [10.3, 7.0], [14.4, 7.4], [12.5, 7.3], [3.7, 8.0], [5.8, 7.0]]);
  dl(1, 5.84, [[5.2, 5.25], [8.0, 5.25], [10.6, 5.25]]);
  for (const x of [9.2, 9.9, 10.6]) {
    k.pipe(0, P, 'dark', [x, G + 1.75, 5.45], [x, T0 - 0.03, 5.45], 0.005);
    k.cyl(0, P, 'light', x, G + 1.55, 5.45, 0.11, 0.2);
  }
  const smoke = (f, y, pts) => pts.forEach(([x, z]) => k.cyl(f, P, 'fire', x, y - 0.035, z, 0.065, 0.035));
  smoke(0, T0 - 0.03, [[5.4, 3.0], [1.6, 2.9], [4.6, 7.4]]);
  smoke(1, T1 - 0.03, [[6.0, 2.6], [10.0, 2.6], [14.0, 2.8], [5.0, 6.7]]);
  smoke(1, 5.84, [[9.3, 5.25]]);

  // ---- 8.4 kW PV: 21 x 400 W modules in three rows, tilted 10 degrees to the south on ballasted racks ----
  for (let r = 0; r < 3; r++) {
    const z = 1.75 + r * 2.5;
    for (let c = 0; c < 7; c++) k.tilted(2, P, 'pv', 6.05 + c * 1.15, RF + 0.3, z, 1.12, 0.035, 1.7, -0.1745);
    k.box(2, P, 'metal', 5.45, RF, z - 0.84, 13.55, RF + 0.18, z - 0.78);
    k.box(2, P, 'metal', 5.45, RF, z + 0.78, 13.55, RF + 0.46, z + 0.84);
    for (let c = 0; c <= 7; c++) k.box(2, P, 'metal', 5.45 + c * 1.157 - 0.025, RF, z - 0.84, 5.45 + c * 1.157 + 0.025, RF + 0.04, z + 0.84);
  }

  // ---- Pool equipment: pump, cartridge filter and heat-pump pool heater, with their feed and return lines ----
  k.box(-1, P, 'equip', 23.6, 0.1, 10.6, 24.2, 0.45, 11.0);
  k.cyl(-1, P, 'white', 24.65, 0.1, 10.8, 0.24, 0.9);
  k.box(-1, P, 'equip', 25.0, 0.1, 10.45, 25.7, 1.0, 11.15);
  k.cyl(-1, P, 'dark', 25.35, 1.0, 10.8, 0.26, 0.02);
  for (const z of [10.6, 11.0]) k.run(-1, P, 'plumb', [[23.4, -0.2, z], [23.4, 0.3, z], [25.0, 0.3, z]], 0.03);
  k.box(-1, P, 'elec', 23.45, 0.1, 11.15, 23.75, 1.3, 11.25);

  // A deep, light-coloured surround shades the bedrooms. The cedar lining returns
  // around the pool corner, with the sun screen kept clear of the sliding doors.
  const front = (f, m, x0, x1, a, b, depth, edge = -.1) =>
    k.box(f, A, m, x0, a, edge - depth, x1, b, edge);
  const east = (f, m, z0, z1, a, b, depth, edge = 16.1) =>
    k.box(f, A, m, edge, a, z0, edge + depth, b, z1);
  for (const [f, y, h, d] of [[1, SB, .31, .68], [2, T1, .34, .95]]) {
    front(f, 'porcelain', 2.63, 16.1 + d, y, y + h, d);
    east(f, 'porcelain', -.1, 9.34, y, y + h, d);
    const bandY = f === 1 ? y + h : y - .052;
    front(f, 'patina', 2.84, 16.06 + d, bandY, bandY + .051, d - .045);
    east(f, 'patina', -.1, 9.18, bandY, bandY + .051, d - .045);
  }
  front(2, 'cedar', 2.9, 16.92, T1 - .081, T1 - .052, .84);
  east(2, 'cedar', -.1, 8.94, T1 - .081, T1 - .052, .84);
  front(2, 'strip', 3.42, 16.38, T1 - .092, T1 - .081, .031, -.765);
  east(2, 'strip', -.765, 8.54, T1 - .092, T1 - .081, .031, 16.765);
  front(1, 'limestone', 2.63, 3.03, SB + .31, T1, .68);
  east(1, 'limestone', 8.66, 9.34, SB + .31, T1, .68);
  // Vertical screens on a bronze subframe. Densest in front of the bath.
  for (const [z0,z1] of [[-.37,.54],[5.48,6.47],[8.25,8.66]]) {
    for (const y of [L1 + .05,T1 - .18]) east(1, 'patina', z0, z1, y, y + .045, .18);
    for (let z = z0; z < z1 - .04; z += .117)
      east(1, 'cedar', z, z + .055, L1, T1 - .09, .29, 16.28);
  }
  for (const [a, b] of [[3.06, 6.86], [10.96, 15.91]]) {
    front(1, 'basalt', a, b, L1, L1 + .32, .37, -.38);
    front(1, 'bronze', a, b, L1 + .3, L1 + .322, .024, -.75);
    for (let x = a + .18; x < b - .06; x += .225) {
      plant(k, 1, x, L1 + .315, -.59, .29 + .12 * Math.sin(x * 8), x % .6 < .24 ? 'grass' : 'broad');
    }
  }
  // Stone-lined entry, floating canopy with a timber soffit and recessed light.
  front(0, 'limestone', 3.09, 3.57, .26, 3.08, .28, 0);
  front(0, 'limestone', 7.43, 8.15, .26, 3.08, .19, 0);
  front(0, 'limestone', 11.47, 11.98, .26, 3.08, .19, 0);
  front(0, 'patina', .14, 3.48, 2.89, 3.055, 1.84, 0);
  front(0, 'cedar', .21, 3.4, 2.864, 2.89, 1.78, 0);
  front(0, 'strip', .39, 3.23, 2.85, 2.864, .035, -1.57);
  for (const x of [3.34,7.79,11.73]) {
    front(0, 'patina', x - .048, x + .048, 1.55, 2.18, .17, -.19);
    front(0, 'strip', x - .018, x + .018, 1.58, 2.15, .015, -.36);
  }
  // Slatted outdoor ceiling and a stone return at the outdoor kitchen.
  for (let z = .2; z < 8.9; z += .135) k.box(1, A, 'cedar', 12.06, SB - .035, z, 16.69, SB, z + .084);
  for (const x of [12.7,15.56]) k.box(1, A, 'strip', x, SB - .048, .36, x + .038, SB - .035, 8.64);
  for (const x of [13,14.9]) for (const z of [1.5,4.5,7.5]) k.cyl(1, A, 'light', x, SB - .049, z, .078, .025);
  k.box(0, A, 'limestone', 12.06, TY, 8.83, 15.63, SB - .05, 9.21);
  k.box(0, A, 'patina', 12.24, 1.91, 8.55, 15.36, 1.97, 8.83);
  k.box(0, A, 'strip', 12.34, 1.895, 8.63, 15.26, 1.91, 8.67);
  for (let x = 12.4; x < 15; x += .52) k.box(-1, X, 'cedar', x, .39, 8.66, x + .5, 1.12, 8.7);
  for (const [x,z,r] of [[15.75,.15,.34],[16.13,.61,.21],[16.33,8.81,.43],[19.45,8.66,.36]]) planter(k,-1,x,TY,z,r,X);
  // Outdoor cushions, cantilevered chaise backs and umbrella ribs.
  for (const z of [1.68,2.47,3.14]) k.tilted(-1,X,'linen',12.89,1,z,.36,.41,.43,.13);
  for (const x of [20.2,21.3,23.7,24.8]) {
    k.tilted(-1,X,'linen', x,TY + .56,8.05,.62,.095,.75,-.61);
    k.tilted(-1,X,'fabric', x,TY + .73,8.21,.53,.095,.25,-.61);
  }
  for (let i = 0; i < 10; i++) {
    const a = Math.PI * i / 5;
    k.pipe(-1, X, 'bronze', [22.5,TY + 2.42,7.4], [22.5 + 1.37 * Math.sin(a),TY + 2.14,7.4 + 1.37 * Math.cos(a)], .013);
  }
  // Stagger plants rather than repeating a single hedge along the entire street.
  for (let x = 3.1; x < 26; x += .26) {
    const s = .45 + .15 * Math.cos(x * 4.2) + .12 * Math.sin(x * 8);
    plant(k,-1,x,.028,-1.45 + .126 * Math.sin(x * 12),s,'grass',X);
    if (x < 11.98) plant(k,-1,x,.03,-.61 + .22 * Math.cos(x * 7),s * 1.56,'broad',X);
    if (x > 12) plant(k,-1,x,.03,-1.16 + .08 * Math.cos(x * 7),.36 + s * .72,'broad',X);
  }
  for (let x = 16.35; x < 25.9; x += .44) plant(k,-1,x,.015,10.06,.84 + .25 * Math.cos(x * 31),'broad',X);
  for (let z = 0; z < 9.6; z += .4) plant(k,-1,25.94,.32,z,.65 + .36 * Math.sin(z * 4),'broad',X);
  // Low planters frame the street without blocking the terrace view.
  for (const x of [3.8, 17.4]) {
    k.box(-1,X,'limestone',x,0,-5.51,x + 4.5,.46,-4.64);
    k.box(-1,X,'basalt',x + .07,.46,-5.44,x + 4.43,.5,-4.71);
    for (let j = 0; j < 10; j++) plant(k,-1,x + .22 + j * .45,.49,-5.08,.45 + .18 * Math.cos(j * 4),'broad',X);
    k.box(-1,X,'strip',x + .18,.13,-5.52,x + 4.32,.16,-5.51);
  }

  // ---- Callouts ----
  return {
    kit: k,
    center: new THREE.Vector3(9, 3.4, 4.5),
    view: { dist: 25.8, theta: 2.47, phi: .125, y: 3.35, x: 1.15 },
    views: {
      detail: { dist: 14.6, theta: 1.99, phi: .101, x: 5.1, y: 2.96, z: -.4 },
      entry: { dist: 13.3, theta: 2.95, phi: .044, x: -6.88, y: 2.28, z: -4.65 },
      aerial: { dist: 36, theta: 2.83, phi: .9, x: 1.47, y: 2.12, z: -.55 },
    },
    gap: 2.9,
    R: 26,
    labels: [
      { text: 'W10×22 cantilever beams', layer: 'struct', f: 1, pos: [15.9, T0 + 0.15, ZB[0]] },
      { text: '2×6 studs at 16 in. o.c.', layer: 'struct', f: 1, pos: [11.1, L1 + 1.55, -0.1] },
      { text: 'Heat pump, 3 ton', layer: 'mep', f: 2, pos: [4.2, RF + 1.25, 5.35] },
      { text: '8.4 kW solar array', layer: 'mep', f: 2, pos: [12.5, RF + 0.55, 1.75] },
      { text: 'Air handler', layer: 'mep', f: 0, pos: [2.62, 1.0 + G, 6.4] },
      { text: 'EV charger', layer: 'mep', f: 0, pos: [-0.1, 0.9, 3.6] },
      { text: 'Cedar screen', layer: 'arch', f: 1, pos: [11.5, 5.3, -.33] },
      { text: 'Impact-rated glass', layer: 'arch', f: 1, pos: [16.1, L1 + 1.9, 2.95] },
      { text: 'Green roof', layer: 'arch', f: 1, pos: [1.4, GR + 0.15, 1.2] },
    ],
  };
}
