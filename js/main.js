import { PROJECTS, BUILDINGS, RECENT } from './data.js';
import { createHero } from './hero.js';
import { createExplorer } from './explorer.js';
import { createBeamLab } from './beam-lab.js';
import { createBuildingViewer } from './bim-viewer.js';
import { loadTeam } from './team.js';

// Point this at your form backend (Formspree, a serverless function, your CRM webhook) to deliver inquiries.
// Without a backend, show the studio links and tell the visitor the request was not sent.
const FORM_ENDPOINT = '';

const root = document.documentElement;
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const darkQuery = window.matchMedia('(prefers-color-scheme: dark)');
const $ = (id) => document.getElementById(id);

function isDark() {
  const t = root.getAttribute('data-theme');
  if (t === 'dark') return true;
  if (t === 'light') return false;
  return darkQuery.matches;
}

// ---------- Theme ----------
const themeListeners = new Set();
const toggle = $('theme-toggle');
const themeMeta = document.querySelector('meta[name="theme-color"]');
let lastDark = null;
function notifyTheme() {
  const d = isDark();
  if (d === lastDark) return;
  lastDark = d;
  toggle.setAttribute('aria-checked', String(d));
  if (themeMeta) themeMeta.setAttribute('content', d ? '#0B0E13' : '#ECEDEA');
  themeListeners.forEach((fn) => fn(d));
}
toggle.addEventListener('click', () => {
  const next = isDark() ? 'light' : 'dark';
  root.setAttribute('data-theme', next);
  try {
    localStorage.setItem('opjr-theme', next);
  } catch (e) {
    /* storage unavailable: the choice lasts for this visit only */
  }
});
new MutationObserver(notifyTheme).observe(root, { attributes: true, attributeFilter: ['data-theme'] });
darkQuery.addEventListener('change', notifyTheme);
notifyTheme();

// ---------- Navigation ----------
const nav = $('nav');
const menuBtn = $('nav-menu');
const mobileNav = $('mobile-nav');
function syncNav() {
  nav.classList.toggle('is-solid', window.scrollY > 24 || !mobileNav.hidden);
}
function setMenu(open) {
  mobileNav.hidden = !open;
  menuBtn.setAttribute('aria-expanded', String(open));
  syncNav();
}
menuBtn.addEventListener('click', () => setMenu(mobileNav.hidden));
mobileNav.addEventListener('click', (e) => {
  if (e.target.closest('a')) setMenu(false);
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && !mobileNav.hidden) {
    setMenu(false);
    menuBtn.focus();
  }
});
window.addEventListener('scroll', syncNav, { passive: true });
syncNav();

const navLinks = [...document.querySelectorAll('.nav__links a')];
const sectionObserver = new IntersectionObserver((entries) => {
  for (const entry of entries) {
    if (!entry.isIntersecting) continue;
    const id = entry.target.id;
    navLinks.forEach((a) => {
      if (a.getAttribute('href') === `#${id}`) a.setAttribute('aria-current', 'true');
      else a.removeAttribute('aria-current');
    });
  }
}, { rootMargin: '-45% 0px -50% 0px' });
navLinks.forEach((a) => {
  const s = document.querySelector(a.getAttribute('href'));
  if (s) sectionObserver.observe(s);
});

// ---------- Hero ----------
const heroEl = $('top');
const hud = $('hud-status');
let hero = null;
try {
  hero = createHero({
    canvas: $('hero-canvas'),
    container: heroEl,
    splitEl: $('hero-split'),
    knob: $('split-knob'),
    viewButtons: [...heroEl.querySelectorAll('.viewmode button')],
    onStatus: (text) => { hud.textContent = text; },
    night: isDark(),
    reducedMotion,
  });
} catch (err) {
  console.error(err);
}
if (hero) themeListeners.add((d) => hero.setNight(d));
else heroEl.classList.add('no-webgl');

// ---------- Count-up figures ----------
// Years licensed is computed from the licensure year, so it stays right as years pass.
document.querySelectorAll('[data-since]').forEach((el) => {
  const n = String(new Date().getFullYear() - Number(el.dataset.since));
  el.dataset.count = n;
  el.textContent = n;
});
if (!reducedMotion) {
  document.querySelectorAll('[data-count]').forEach((el) => {
    const end = Number(el.dataset.count);
    const dec = Number(el.dataset.decimals || 0);
    const suffix = el.dataset.suffix || '';
    const t0 = performance.now();
    const tick = (now) => {
      const k = Math.min(1, (now - t0) / 1600);
      const e = 1 - Math.pow(1 - k, 3);
      el.textContent = (end * e).toLocaleString('en-US', { minimumFractionDigits: dec, maximumFractionDigits: dec }) + suffix;
      if (k < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
}

// The stills are renders of the same models. Only load one if WebGL could not start.
function showStill(container, key, title) {
  let image = container.querySelector('.model-still');
  if (!image) {
    container.classList.add('no-webgl');
    image = document.createElement('img');
    image.className = 'model-still';
    container.prepend(image);
  }
  const light = isDark() ? 'dusk' : 'day';
  image.alt = `${title} · ${light === 'day' ? 'Daylight' : 'Dusk'} rendering`;
  image.src = `images/models/${key}-${light}.webp`;
}

// ---------- Projects ----------
const list = $('project-list');
const detail = $('project-detail');
const stage = $('explorer-stage');
let current = 0;
let explorer = null;
const pad2 = (n) => String(n).padStart(2, '0');
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const listButtons = PROJECTS.map((p, i) => {
  const li = document.createElement('li');
  li.innerHTML = `<button class="pj" type="button" aria-pressed="false">
    <span class="pj__n">${pad2(i + 1)}</span>
    <span class="pj__sector">${esc(p.sector)}</span>
    <span class="pj__name">${esc(p.name)}</span>
    <span class="pj__meta">${esc(p.meta)}</span>
  </button>`;
  const btn = li.querySelector('button');
  btn.addEventListener('click', () => choose(i, true));
  list.appendChild(li);
  return btn;
});

function renderDetail(p) {
  detail.innerHTML = `
    <div class="pd__head">
      <p class="pd__kicker"><span>${esc(p.sector)}</span><span aria-hidden="true">·</span><span>${esc(p.type)}</span></p>
      <h3>${esc(p.name)}</h3>
      <p>${esc(p.summary)}</p>
      <ul class="pd__scope" aria-label="Disciplines">${p.scope.map((s) => `<li>${esc(s)}</li>`).join('')}</ul>
    </div>
    <div>
      <p class="pd__kicker pd__status"><span class="pill pill--live">Illustrative model</span><span>Representative building type</span></p>
      <dl class="pd__stats">${p.stats.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>
      ${p.building ? `<a class="btn btn--small pd__link" href="#buildings" data-building="${esc(p.building)}">See its architecture, structure and MEP</a>` : ''}
    </div>`;
}
detail.addEventListener('click', (e) => {
  const link = e.target.closest('a[data-building]');
  if (link) showBuilding(link.dataset.building);
});

function choose(i, fly) {
  current = i;
  listButtons.forEach((b, k) => b.setAttribute('aria-pressed', String(k === i)));
  renderDetail(PROJECTS[i]);
  if (explorer) explorer.select(i, fly);
  else if (stage.classList.contains('no-webgl')) projectStill();
}
function projectStill() {
  showStill(stage, `project-${current + 1}`, PROJECTS[current].name);
}
choose(0, false);

const explorerObserver = new IntersectionObserver((entries) => {
  if (!entries.some((e) => e.isIntersecting)) return;
  explorerObserver.disconnect();
  try {
    explorer = createExplorer({
      canvas: $('explorer-canvas'),
      stage,
      dark: isDark(),
      reducedMotion,
    });
  } catch (err) {
    console.error(err);
  }
  if (explorer) {
    explorer.select(current, false);
    themeListeners.add((d) => explorer.setTheme(d));
  } else {
    projectStill();
    themeListeners.add(projectStill);
    document.querySelector('#projects .section__lede').textContent =
      'Select a building type to see its daytime or dusk rendering. These examples illustrate the kinds of projects we design.';
  }
}, { rootMargin: '400px 0px' });
explorerObserver.observe(stage);

$('ex-zoom-in').addEventListener('click', () => explorer && explorer.zoom(0.8));
$('ex-zoom-out').addEventListener('click', () => explorer && explorer.zoom(1.25));
$('ex-reset').addEventListener('click', () => explorer && explorer.overview());

// ---------- Building design viewer ----------
const bimStage = $('bim-stage');
const bimInfo = $('bim-info');
const bimButtons = [...document.querySelectorAll('.bim .seg button')];
const layerButtons = [...document.querySelectorAll('.bim .layers button')];
const explodeBtn = $('bim-explode');
const labelToggle = $('bim-label-toggle');
labelToggle.addEventListener('click', () => {
  const labels = $('bim-labels');
  labels.hidden = !labels.hidden;
  labelToggle.setAttribute('aria-pressed', String(!labels.hidden));
});
const LAYER_NAMES = { arch: 'Architectural', struct: 'Structural', mep: 'MEP' };
let bim = null;
let bimBuilding = 'home';
const layersOn = { arch: true, struct: true, mep: true };

function renderBuildingInfo() {
  const b = BUILDINGS[bimBuilding];
  bimInfo.innerHTML = `
    <div class="bi__intro">
      <div class="bi__head">
        <p class="pd__kicker"><span>Example</span><span aria-hidden="true">·</span><span>${esc(b.type)}</span></p>
        <h3>${esc(b.name)}</h3>
      </div>
      <dl class="bi__facts">${b.facts.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>
    </div>
    ${Object.keys(LAYER_NAMES).map((l) => `
      <section class="bi__card bi__card--${l}${layersOn[l] ? '' : ' is-off'}" data-layer="${l}">
        <h4><i aria-hidden="true"></i>${LAYER_NAMES[l]}</h4>
        <p>${esc(b[l].text)}</p>
        <dl class="bi__specs">${b[l].specs.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join('')}</dl>
      </section>`).join('')}`;
}
function buildingStill() {
  showStill(bimStage, bimBuilding, BUILDINGS[bimBuilding].name);
}
function showBuilding(id) {
  bimBuilding = id;
  bimButtons.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.building === id)));
  renderBuildingInfo();
  if (bim) bim.setBuilding(id);
  else if (bimStage.classList.contains('no-webgl')) buildingStill();
}
bimButtons.forEach((b) => b.addEventListener('click', () => showBuilding(b.dataset.building)));
layerButtons.forEach((b) => {
  b.addEventListener('click', () => {
    const l = b.dataset.layer;
    layersOn[l] = !layersOn[l];
    b.setAttribute('aria-pressed', String(layersOn[l]));
    const card = bimInfo.querySelector(`.bi__card[data-layer="${l}"]`);
    if (card) card.classList.toggle('is-off', !layersOn[l]);
    if (bim) bim.setLayer(l, layersOn[l]);
  });
});
explodeBtn.addEventListener('click', () => {
  const on = explodeBtn.getAttribute('aria-pressed') !== 'true';
  explodeBtn.setAttribute('aria-pressed', String(on));
  if (bim) bim.setExplode(on);
});
$('bim-zoom-in').addEventListener('click', () => bim && bim.zoom(0.8));
$('bim-zoom-out').addEventListener('click', () => bim && bim.zoom(1.25));
renderBuildingInfo();

const bimObserver = new IntersectionObserver((entries) => {
  if (!entries.some((e) => e.isIntersecting)) return;
  bimObserver.disconnect();
  try {
    bim = createBuildingViewer({ canvas: $('bim-canvas'), stage: bimStage, labelsEl: $('bim-labels'), dark: isDark(), reducedMotion });
  } catch (err) {
    console.error(err);
  }
  if (!bim) {
    buildingStill();
    themeListeners.add(buildingStill);
    document.querySelector('.bim .layers').hidden = true;
    explodeBtn.hidden = true;
    document.querySelector('#buildings .section__lede').textContent =
      'Select the home or office to see how we coordinate architecture, structure and MEP in one model. Enable WebGL to rotate the building and separate its floors.';
    return;
  }
  themeListeners.add((d) => bim.setTheme(d));
  for (const l of Object.keys(layersOn)) bim.setLayer(l, layersOn[l]);
  if (explodeBtn.getAttribute('aria-pressed') === 'true') bim.setExplode(true);
  if (bimBuilding !== 'home') bim.setBuilding(bimBuilding);
}, { rootMargin: '400px 0px' });
bimObserver.observe(bimStage);

// ---------- Recent work ----------
const workGrid = $('work-grid');
if (workGrid) {
  workGrid.innerHTML = RECENT.map((p) => {
    const size = `${p.size.toLocaleString('en-US')} sq ft${p.sizeNote ? ` ${p.sizeNote}` : ''}`;
    // Real photos only. A project without one gets no figure at all.
    const fig = p.photo
      ? `<figure class="work__fig">
        <img src="${esc(p.photo)}" alt="${esc(p.alt || p.name)}" loading="lazy" decoding="async">
        ${p.photoCredit ? `<figcaption class="work__credit">${esc(p.photoCredit)}</figcaption>` : ''}
      </figure>`
      : '';
    return `<li class="work${p.wide ? ' work--wide' : ''}${p.photo ? '' : ' work--nophoto'}">
      ${fig}
      <div class="work__body">
        <p class="work__top"><span class="work__year">Permit ${esc(p.year)}</span><span class="pill ${p.done ? 'pill--ok' : 'pill--live'}">${esc(p.status)}</span></p>
        <h3 class="work__name">${esc(p.name)}</h3>
        <p class="work__meta">${esc(p.meta)}</p>
        <p class="work__foot"><span class="work__size">${esc(size)}</span><span class="work__by">${esc(p.by)}</span></p>
      </div>
    </li>`;
  }).join('');
}

// ---------- Team (data/team.json) ----------
const teamGrid = $('team-grid');
if (teamGrid) loadTeam(teamGrid);

// ---------- Load Lab ----------
const lab = createBeamLab($('load-lab'));
themeListeners.add(() => lab.redraw());

// ---------- Inquiry form ----------
const form = $('inquiry');
const formStatus = $('form-status');
const checks = [
  ['f-name', (v) => v.trim().length > 1, 'Enter your name.'],
  ['f-email', (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim()), 'Enter an email address, like name@example.com.'],
  ['f-type', (v) => v !== '', 'Choose the type of project.'],
  ['f-msg', (v) => v.trim().length >= 10, 'Add a sentence or two about the project.'],
];
function validate(id, ok, text) {
  const input = $(id);
  const good = ok(input.value);
  input.closest('.field').classList.toggle('is-invalid', !good);
  input.setAttribute('aria-invalid', String(!good));
  input.setAttribute('aria-describedby', `${id}-err`);
  $(`${id}-err`).textContent = good ? '' : text;
  return good;
}
for (const [id, ok, text] of checks) {
  $(id).addEventListener('input', () => {
    if ($(id).closest('.field').classList.contains('is-invalid')) validate(id, ok, text);
  });
}
form.addEventListener('submit', async (e) => {
  e.preventDefault();
  let firstBad = null;
  for (const [id, ok, text] of checks) {
    if (!validate(id, ok, text) && !firstBad) firstBad = $(id);
  }
  if (firstBad) {
    firstBad.focus();
    return;
  }
  const data = Object.fromEntries(new FormData(form));
  const ref = `OPJR-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;
  formStatus.hidden = false;
  if (!FORM_ENDPOINT) {
    formStatus.innerHTML = `<strong>Request ready, reference ${ref}</strong>
      <p>This form is not connected yet. Your request has not been sent. Email <a href="mailto:contact@opjrarchitectllc.com">contact@opjrarchitectllc.com</a> or call <a href="tel:+19049653343">+1 (904) 965-3343</a>.</p>`;
    return;
  }
  const submit = form.querySelector('button[type="submit"]');
  submit.disabled = true;
  try {
    const res = await fetch(FORM_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ ...data, ref }),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    formStatus.innerHTML = `<strong>Request received, reference ${ref}</strong>
      <p>Orlando Perez Jr. will reply to ${esc(data.email)} as soon as possible.</p>`;
    form.reset();
  } catch (err) {
    formStatus.innerHTML = `<strong>Your request did not go through</strong>
      <p>Try again, email <a href="mailto:contact@opjrarchitectllc.com">contact@opjrarchitectllc.com</a> or call <a href="tel:+19049653343">+1 (904) 965-3343</a>.</p>`;
  } finally {
    submit.disabled = false;
  }
});

// ---------- Copy buttons ----------
document.querySelectorAll('[data-copy]').forEach((btn) => {
  const label = btn.textContent;
  btn.addEventListener('click', () => {
    const text = btn.dataset.copy;
    const done = (msg) => {
      btn.textContent = msg;
      setTimeout(() => { btn.textContent = label; }, 1800);
    };
    const fallback = () => {
      const target = $('contact-email');
      const range = document.createRange();
      range.selectNodeContents(target);
      const sel = window.getSelection();
      sel.removeAllRanges();
      sel.addRange(range);
      done('Selected, press Ctrl+C');
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(() => done('Copied'), fallback);
    } else {
      fallback();
    }
  });
});

$('year').textContent = String(new Date().getFullYear());
