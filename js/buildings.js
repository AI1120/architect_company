// Procedural modern building archetypes, shared by the hero skyline and the project site model.
// Each archetype appends "parts" (boxes, cylinders, tapered prisms, spires) to `out` and returns the roof height.
// k scales absolute dimensions (podium, plant room, spire heights): 1 for the hero in metres, ~0.085 for the site model.
//
// Facade types, read by the hero's city shader:
//   0 unitised glass curtain wall   1 residential balcony bands   2 punched windows in a solid wall
//   3 vertical fins over glass      4 podium with shopfronts       5 plant screen / metal crown
//   6 ribbon windows

export const CROWN = 1;  // light band around the top at night
export const GREEN = 2;  // planted roof

export const GLASS = ['#5c8ba6', '#4d8a86', '#7a776f', '#a3b4c2', '#3b4858', '#6f9fb8'];
export const HOMES = ['#ebe8e1', '#ddd8cd', '#c9b49a', '#b47a5e', '#9aa0a6', '#454c56'];
const PODIUM = ['#d9d6cf', '#bfc3c6', '#8d8a84'];
const METAL = '#9aa1a9';

const pick = (rnd, arr) => arr[Math.floor(rnd() * arr.length)];
const part = (kind, x, y, z, w, h, d, type, color, lit = 0, flags = 0, yaw = 0) => ({ kind, x, y, z, w, h, d, type, color, lit, flags, yaw });

export const isGlass = (p) => p.type === 0 || p.type === 3 || p.type === 6;

// Office tower: retail podium, glass shaft with up to two setbacks, plant-room crown, optional spire.
export function officeTower(rnd, out, x, y, z, W, D, H, k = 1) {
  const podH = Math.min(H * 0.2, (12 + rnd() * 10) * k);
  out.push(part('box', x, y, z, W, podH, D, 4, pick(rnd, PODIUM), 0.85));
  const glass = pick(rnd, GLASS);
  const type = rnd() < 0.62 ? 0 : 3;
  const lit = 0.3 + rnd() * 0.3;
  const mechH = (5 + rnd() * 4) * k;
  const rest = H - podH - mechH;
  let w = W * (0.58 + rnd() * 0.14);
  let d = D * (0.58 + rnd() * 0.14);
  let base = y + podH;
  const tiers = rest > 110 * k && rnd() < 0.7 ? (rest > 190 * k && rnd() < 0.5 ? 3 : 2) : 1;
  const shares = tiers === 1 ? [1] : tiers === 2 ? [0.64, 0.36] : [0.5, 0.3, 0.2];
  shares.forEach((s, i) => {
    out.push(part('box', x, base, z, w, rest * s, d, type, glass, lit));
    base += rest * s;
    if (i < tiers - 1) {
      w *= 0.8;
      d *= 0.8;
    }
  });
  out.push(part('box', x, base, z, w * 0.72, mechH, d * 0.72, 5, METAL, 0, rnd() < 0.6 ? CROWN : 0));
  base += mechH;
  if (H > 170 * k && rnd() < 0.55) {
    const sh = (18 + rnd() * 34) * k;
    out.push(part('spire', x, base, z, 2.4 * k, sh, 2.4 * k, 5, METAL));
    base += sh;
  }
  return base;
}

// Round glass tower on a podium, with a lit crown ring.
export function roundTower(rnd, out, x, y, z, W, D, H, k = 1) {
  const podH = (10 + rnd() * 8) * k;
  out.push(part('box', x, y, z, W, podH, D, 4, pick(rnd, PODIUM), 0.85));
  const dia = Math.min(W, D) * (0.62 + rnd() * 0.12);
  const crownH = 6 * k;
  const bodyH = H - podH - crownH;
  out.push(part('round', x, y + podH, z, dia, bodyH, dia, rnd() < 0.5 ? 6 : 0, pick(rnd, GLASS), 0.3 + rnd() * 0.3));
  out.push(part('round', x, y + podH + bodyH, z, dia * 0.86, crownH, dia * 0.86, 5, METAL, 0, CROWN));
  return y + H;
}

// Tapered square tower, sometimes turned 45° to the street grid, usually with a spire.
export function taperTower(rnd, out, x, y, z, W, D, H, k = 1) {
  const s = Math.min(W, D) * 0.78;
  const yaw = rnd() < 0.4 ? Math.PI / 4 : 0;
  out.push(part('taper', x, y, z, s, H, s, rnd() < 0.5 ? 3 : 0, pick(rnd, GLASS), 0.3 + rnd() * 0.3, CROWN, yaw));
  let top = y + H;
  if (rnd() < 0.7) {
    const sh = (24 + rnd() * 40) * k;
    out.push(part('spire', x, top, z, 2.6 * k, sh, 2.6 * k, 5, METAL));
    top += sh;
  }
  return top;
}

// Slender residential tower with continuous balconies, on an optional amenity podium.
export function residentialTower(rnd, out, x, y, z, W, D, H, k = 1) {
  let base = y;
  if (rnd() < 0.55) {
    const ph = (8 + rnd() * 5) * k;
    out.push(part('box', x, y, z, W, ph, D, 4, pick(rnd, PODIUM), 0.8));
    base += ph;
  }
  const w = Math.min(W * 0.62, 26 * k);
  const d = Math.min(D * 0.5, 20 * k);
  const yaw = rnd() < 0.5 ? 0 : Math.PI / 2;
  const roofH = 4 * k;
  const hh = H - (base - y) - roofH;
  out.push(part('box', x, base, z, w, hh, d, 1, pick(rnd, HOMES), 0.35 + rnd() * 0.35, rnd() < 0.2 ? CROWN : 0, yaw));
  out.push(part('box', x, base + hh, z, w * 0.55, roofH, d * 0.55, 5, METAL, 0, 0, yaw));
  return y + H;
}

// Two residential towers of different heights sharing a podium.
export function twinTowers(rnd, out, x, y, z, W, D, H, k = 1) {
  const ph = (9 + rnd() * 4) * k;
  out.push(part('box', x, y, z, W, ph, D, 4, pick(rnd, PODIUM), 0.8));
  const color = pick(rnd, HOMES);
  const lit = 0.35 + rnd() * 0.3;
  for (const s of [-1, 1]) {
    const hh = (s < 0 ? H : H * (0.72 + rnd() * 0.15)) - ph;
    out.push(part('box', x + s * W * 0.25, y + ph, z, W * 0.34, hh, D * 0.55, 1, color, lit, s < 0 ? CROWN : 0));
  }
  return y + H;
}

// L- or U-shaped perimeter block of mid-rise housing around a courtyard, planted roofs.
export function midriseBlock(rnd, out, x, y, z, W, D, H) {
  const color = pick(rnd, HOMES);
  const type = rnd() < 0.55 ? 2 : 1;
  const lit = 0.35 + rnd() * 0.3;
  const t = Math.min(W, D) * 0.34;
  out.push(part('box', x, y, z - D / 2 + t / 2, W, H, t, type, color, lit, GREEN));
  out.push(part('box', x - W / 2 + t / 2, y, z + t / 2, t, H * (0.8 + rnd() * 0.4), D - t, type, color, lit, GREEN));
  if (rnd() < 0.45) out.push(part('box', x + W / 2 - t / 2, y, z + t / 2, t, H * 0.75, D - t, type, color, lit, GREEN));
  return y + H * 1.2;
}

// Terraced housing that steps back as it rises, each terrace planted.
export function terraced(rnd, out, x, y, z, W, D, H) {
  const color = pick(rnd, ['#ebe8e1', '#ddd8cd', '#e5e1d6']);
  const lit = 0.4 + rnd() * 0.3;
  const h = H / 3;
  [[1, 0], [0.68, 0.16], [0.38, 0.31]].forEach(([sd, off], i) => {
    out.push(part('box', x, y + h * i, z + D * off, W, h, D * sd, 1, color, lit, GREEN));
  });
  return y + H;
}

export const ARCHETYPES = {
  office: officeTower,
  round: roundTower,
  taper: taperTower,
  residential: residentialTower,
  twin: twinTowers,
  block: midriseBlock,
  terrace: terraced,
};

export function pickWeighted(rnd, table) {
  let r = rnd();
  for (const [key, w] of table) {
    if ((r -= w) <= 0) return key;
  }
  return table[table.length - 1][0];
}
