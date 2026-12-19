// Load Lab: simply supported beam, single point load. Closed-form statics and elastic deflection, in US units.

// Indicative properties. E in ksi, I in in⁴, phiMn (design moment strength) in kip-ft.
// Ordered from least to most capable, which is the order "Find a section" tries them in.
const SECTIONS = [
  { id: 'lvl', name: 'LVL beam, 2-ply 1¾ × 14 in.', E: 2000, I: 800, phiMn: 41, note: 'Home floor beam or header · E 2,000 ksi · I 800 in⁴ · φMn 41 kip-ft' },
  { id: 'glulam', name: 'Glulam 6¾ × 24 in., 24F-V4', E: 1800, I: 7776, phiMn: 214, note: 'Long-span floor or roof beam · E 1,800 ksi · I 7,776 in⁴ · φMn 214 kip-ft' },
  { id: 'w16', name: 'Steel W16×40, A992', E: 29000, I: 518, phiMn: 274, note: 'Office floor beam · E 29,000 ksi · I 518 in⁴ · φMn 274 kip-ft' },
  { id: 'rc', name: 'Concrete beam 16 × 32 in.', E: 4030, I: 16300, phiMn: 480, note: 'Podium transfer beam · 5,000 psi · E 4,030 ksi · cracked I 16,300 in⁴ · φMn 480 kip-ft' },
  { id: 'w24', name: 'Steel W24×68, A992', E: 29000, I: 1830, phiMn: 664, note: 'Office girder · E 29,000 ksi · I 1,830 in⁴ · φMn 664 kip-ft' },
];
const LIMIT = 360;

// L in ft, P in kips. Moments in kip-ft; deflections in inches (x measured in inches).
export function solveBeam(L, P, frac, sec) {
  const a = L * frac;
  const b = L - a;
  const Ra = (P * b) / L;
  const Rb = (P * a) / L;
  const M = (P * a * b) / L;
  const EI = sec.E * sec.I;
  const Li = L * 12;
  const ai = a * 12;
  const bi = b * 12;
  const deflAt = (xi) =>
    xi <= ai
      ? (P * bi * xi * (Li * Li - bi * bi - xi * xi)) / (6 * EI * Li)
      : (P * ai * (Li - xi) * (Li * Li - ai * ai - (Li - xi) ** 2)) / (6 * EI * Li);
  const short = Math.min(ai, bi);
  const dmax = (P * short * Math.pow(Li * Li - short * short, 1.5)) / (9 * Math.sqrt(3) * EI * Li);
  const xMax = ai >= bi ? Math.sqrt((Li * Li - bi * bi) / 3) : Li - Math.sqrt((Li * Li - ai * ai) / 3);
  return { a, b, Ra, Rb, M, dmax, xMax: xMax / 12, deflAt, util: M / sec.phiMn, ratio: Li / dmax, limit: Li / LIMIT };
}

const fmt = (v, d = 1) => v.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });

export function createBeamLab(root) {
  const $ = (id) => root.querySelector('#' + id);
  const span = $('lab-span');
  const load = $('lab-load');
  const pos = $('lab-pos');
  const sel = $('lab-section');
  const canvas = $('lab-canvas');
  const msg = $('lab-msg');
  const info = $('lab-secinfo');
  const out = (k) => root.querySelector(`[data-out="${k}"]`);
  const ctx = canvas.getContext('2d');

  for (const s of SECTIONS) {
    const o = document.createElement('option');
    o.value = s.id;
    o.textContent = s.name;
    sel.appendChild(o);
  }
  sel.value = 'w16';

  const state = () => ({
    L: Number(span.value),
    P: Number(load.value),
    frac: Number(pos.value) / 100,
    sec: SECTIONS.find((s) => s.id === sel.value) || SECTIONS[1],
  });

  function colors() {
    const cs = getComputedStyle(document.documentElement);
    const g = (n) => cs.getPropertyValue(n).trim();
    return { fg: g('--fg'), fg2: g('--fg-2'), fg3: g('--fg-3'), line: g('--line'), line2: g('--line-2'), accent: g('--accent'), accentText: g('--accent-text'), blue: g('--blue'), bad: g('--bad'), ok: g('--ok'), bg: g('--bg-2') };
  }

  let geom = null;

  function draw() {
    const { L, P, frac, sec } = state();
    const r = solveBeam(L, P, frac, sec);
    const c = colors();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const W = canvas.clientWidth;
    const H = canvas.clientHeight;
    if (canvas.width !== Math.round(W * dpr) || canvas.height !== Math.round(H * dpr)) {
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);

    const pad = Math.max(28, W * 0.07);
    const x0 = pad;
    const x1 = W - pad;
    const sx = (m) => x0 + (m / L) * (x1 - x0);
    const beamY = H * 0.34;
    const loadTop = H * 0.1;
    const dimY = H * 0.6;
    const bmdY = H * 0.7;
    const bmdMax = H * 0.21;
    const xa = sx(r.a);
    geom = { x0, x1, L, beamY };
    const mono = (size, weight = 500) => `${weight} ${size}px "IBM Plex Mono", ui-monospace, monospace`;

    // Grid along the span: every foot (every 2 ft on long spans), heavier every 10 ft
    ctx.lineWidth = 1;
    const gridStep = L > 32 ? 2 : 1;
    for (let m = 0; m <= L + 1e-6; m += gridStep) {
      const x = Math.round(sx(m)) + 0.5;
      ctx.strokeStyle = m % 10 === 0 ? c.line2 : c.line;
      ctx.globalAlpha = m % 10 === 0 ? 0.8 : 0.5;
      ctx.beginPath();
      ctx.moveTo(x, loadTop - 10);
      ctx.lineTo(x, H - 12);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;

    // Deflection limit band and deflected shape (exaggerated: the L/360 limit is drawn at a fixed depth).
    const limitPx = H * 0.085;
    const scale = limitPx / r.limit;
    ctx.setLineDash([2, 4]);
    ctx.strokeStyle = c.fg3;
    ctx.beginPath();
    ctx.moveTo(x0, beamY + limitPx);
    ctx.lineTo(x1, beamY + limitPx);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = c.fg3;
    ctx.font = mono(10);
    ctx.textAlign = 'left';
    ctx.fillText('L/360 limit', x0 + 26, beamY + limitPx - 5);

    const over = r.dmax > r.limit;
    ctx.strokeStyle = over ? c.bad : c.blue;
    ctx.lineWidth = 2;
    ctx.setLineDash([7, 5]);
    ctx.beginPath();
    const steps = 120;
    for (let i = 0; i <= steps; i++) {
      const xm = (L * 12 * i) / steps;
      const y = beamY + Math.min(r.deflAt(xm) * scale, H * 0.2);
      const x = x0 + (i / steps) * (x1 - x0);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.setLineDash([]);
    const xdm = sx(r.xMax);
    const ydm = beamY + Math.min(r.dmax * scale, H * 0.2);
    ctx.fillStyle = over ? c.bad : c.blue;
    ctx.beginPath();
    ctx.arc(xdm, ydm, 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.font = mono(11);
    ctx.textAlign = xdm > W * 0.7 ? 'right' : 'left';
    ctx.fillText(`δ ${fmt(r.dmax, 2)} in`, xdm + (xdm > W * 0.7 ? -8 : 8), ydm + 15);

    // Beam
    ctx.fillStyle = c.fg2;
    ctx.fillRect(x0, beamY - 5, x1 - x0, 10);

    // Supports: pin at A, roller at B
    const tri = (x) => {
      ctx.beginPath();
      ctx.moveTo(x, beamY + 5);
      ctx.lineTo(x - 11, beamY + 24);
      ctx.lineTo(x + 11, beamY + 24);
      ctx.closePath();
      ctx.fill();
    };
    ctx.fillStyle = c.fg;
    tri(x0);
    tri(x1);
    ctx.strokeStyle = c.fg;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(x0 - 16, beamY + 25);
    ctx.lineTo(x0 + 16, beamY + 25);
    for (let k = -14; k <= 12; k += 6) {
      ctx.moveTo(x0 + k, beamY + 25);
      ctx.lineTo(x0 + k - 5, beamY + 31);
    }
    ctx.moveTo(x1 - 16, beamY + 33);
    ctx.lineTo(x1 + 16, beamY + 33);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x1 - 6, beamY + 28.5, 3.5, 0, Math.PI * 2);
    ctx.arc(x1 + 6, beamY + 28.5, 3.5, 0, Math.PI * 2);
    ctx.fill();

    // Reactions
    ctx.fillStyle = c.fg2;
    ctx.font = mono(11);
    ctx.textAlign = 'center';
    ctx.fillText(`RA ${fmt(r.Ra)} k`, x0, beamY + 50);
    ctx.fillText(`RB ${fmt(r.Rb)} k`, x1, beamY + 50);

    // Point load arrow with grab handle
    ctx.strokeStyle = c.accent;
    ctx.fillStyle = c.accent;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(xa, loadTop + 14);
    ctx.lineTo(xa, beamY - 16);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(xa, beamY - 6);
    ctx.lineTo(xa - 8, beamY - 19);
    ctx.lineTo(xa + 8, beamY - 19);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.arc(xa, loadTop + 10, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = c.bg;
    ctx.fillRect(xa - 3, loadTop + 9, 6, 2);
    ctx.fillStyle = c.accentText;
    ctx.font = mono(12, 500);
    ctx.textAlign = xa < W * 0.2 ? 'left' : xa > W * 0.8 ? 'right' : 'center';
    const lx = xa < W * 0.2 ? xa + 14 : xa > W * 0.8 ? xa - 14 : xa;
    ctx.fillText(`P ${fmt(P, 0)} kips`, lx, loadTop - 6 < 12 ? loadTop + 30 : loadTop - 6);

    // Dimension strings: L, and a from the left support
    const dim = (xA, xB, y, label) => {
      ctx.strokeStyle = c.fg2;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(xA, y);
      ctx.lineTo(xB, y);
      for (const x of [xA, xB]) {
        ctx.moveTo(x, y - 7);
        ctx.lineTo(x, y + 7);
        ctx.moveTo(x - 4, y + 4);
        ctx.lineTo(x + 4, y - 4);
      }
      ctx.stroke();
      ctx.fillStyle = c.fg;
      ctx.font = mono(11);
      ctx.textAlign = 'center';
      const tw = ctx.measureText(label).width + 10;
      const mid = (xA + xB) / 2;
      if (xB - xA > tw + 8) {
        ctx.fillStyle = c.bg;
        ctx.fillRect(mid - tw / 2, y - 8, tw, 16);
        ctx.fillStyle = c.fg;
        ctx.fillText(label, mid, y + 4);
      } else {
        ctx.fillText(label, mid, y - 10);
      }
    };
    dim(x0, x1, dimY, `L = ${fmt(L, 1)} ft`);
    if (r.a > 0.15) dim(x0, xa, dimY - 26, `a = ${fmt(r.a, 1)} ft`);

    // Bending moment diagram, drawn on the tension side
    const Mref = Math.max(sec.phiMn, r.M) * 1.05;
    const k = bmdMax / Mref;
    const overM = r.M > sec.phiMn;
    ctx.fillStyle = overM ? c.bad : c.accent;
    ctx.globalAlpha = 0.22;
    ctx.beginPath();
    ctx.moveTo(x0, bmdY);
    ctx.lineTo(xa, bmdY + r.M * k);
    ctx.lineTo(x1, bmdY);
    ctx.closePath();
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.strokeStyle = overM ? c.bad : c.accent;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.strokeStyle = c.fg2;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x0, bmdY);
    ctx.lineTo(x1, bmdY);
    ctx.stroke();
    // capacity line
    const yr = bmdY + sec.phiMn * k;
    ctx.setLineDash([5, 4]);
    ctx.strokeStyle = c.fg2;
    ctx.beginPath();
    ctx.moveTo(x0, yr);
    ctx.lineTo(x1, yr);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.font = mono(10);
    ctx.fillStyle = c.fg2;
    ctx.textAlign = 'left';
    ctx.fillText('BENDING MOMENT', x0, bmdY - 8);
    ctx.textAlign = 'right';
    ctx.fillText(`φMn ${fmt(sec.phiMn, 0)} kip-ft`, x1, yr + 14);
    ctx.fillStyle = overM ? c.bad : c.accentText;
    ctx.font = mono(11, 500);
    ctx.textAlign = xa > W * 0.75 ? 'right' : 'left';
    const mlY = Math.min(bmdY + r.M * k + 16, H - 6);
    ctx.fillText(`Mu ${fmt(r.M)} kip-ft`, xa + (xa > W * 0.75 ? -8 : 8), mlY);

    // Results
    out('reactions').textContent = `${fmt(r.Ra)} / ${fmt(r.Rb)} kips`;
    out('moment').textContent = `${fmt(r.M)} kip-ft`;
    out('util').textContent = `${fmt(r.util * 100, 0)}%`;
    pill(out('util-pill'), !overM, overM ? 'Over capacity' : 'OK');
    out('defl').textContent = `${fmt(r.dmax, 2)} in`;
    out('ratio').textContent = `L/${fmt(r.ratio, 0)}`;
    pill(out('defl-pill'), !over, over ? 'Too flexible' : 'OK');

    $('lab-span-out').textContent = `${fmt(L)} ft`;
    $('lab-load-out').textContent = `${fmt(P, 0)} kips`;
    $('lab-pos-out').textContent = `${fmt(r.a)} ft`;
    info.textContent = sec.note;
  }

  function pill(el, ok, text) {
    el.textContent = text;
    el.className = `pill ${ok ? 'pill--ok' : 'pill--bad'}`;
  }

  let queued = false;
  function schedule() {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => {
      queued = false;
      draw();
    });
  }

  for (const el of [span, load, pos, sel]) {
    el.addEventListener('input', () => {
      msg.textContent = '';
      schedule();
    });
  }

  $('lab-suggest').addEventListener('click', () => {
    const { L, P, frac } = state();
    const pick = SECTIONS.find((s) => {
      const r = solveBeam(L, P, frac, s);
      return r.util <= 1 && r.dmax <= r.limit;
    });
    if (pick) {
      sel.value = pick.id;
      msg.textContent = `${pick.name} is the lightest section here that passes both checks.`;
    } else {
      msg.textContent = 'None of these sections pass. Shorten the span or reduce the load.';
    }
    schedule();
  });

  // Drag the load along the beam.
  let dragging = false;
  function moveTo(e) {
    if (!geom) return;
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const f = Math.min(0.95, Math.max(0.05, (x - geom.x0) / (geom.x1 - geom.x0)));
    pos.value = String(Math.round(f * 100));
    msg.textContent = '';
    schedule();
  }
  canvas.addEventListener('pointerdown', (e) => {
    dragging = true;
    canvas.setPointerCapture(e.pointerId);
    moveTo(e);
  });
  canvas.addEventListener('pointermove', (e) => {
    if (dragging) moveTo(e);
  });
  const end = () => { dragging = false; };
  canvas.addEventListener('pointerup', end);
  canvas.addEventListener('pointercancel', end);

  new ResizeObserver(schedule).observe(canvas);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(schedule);
  draw();

  return { redraw: schedule };
}
