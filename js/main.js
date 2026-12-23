import { $, esc, isDark, reducedMotion, themeListeners } from './site.js';
import { designs, imageURL, designURL, card, diagonal } from './designs.js';
import { PROJECTS, BUILDINGS } from './data.js';
import { createBeamLab } from './beam-lab.js';
import { loadTeam } from './team.js';

// The contact form posts here: api/contact.js, a Vercel function that emails the studio through Zoho Mail.
// Set to '' to go back to email drafts that visitors send from their own email app.
const FORM_ENDPOINT = '/api/contact';
const query = new URLSearchParams(location.search);

const featured = designs.slice(0, 3);
$('highlights').innerHTML = ['cypress', 'office-cover', 'lobby'].map(id => designs.find(d => d.id === id)).filter(Boolean).map(card).join('');
let slide = 0;
function showSlide(step) {
  slide = (slide + step + featured.length) % featured.length;
  const design = featured[slide];
  $('cover-photo').src = imageURL(design.id);
  $('cover-photo').alt = design.alt;
  $('cover-link').href = designURL(design);
  $('cover-link').innerHTML = design.title + diagonal;
  $('cover-id').textContent = '0' + (slide + 1) + ' / 03   ·   Concept';
}
document.querySelector('.slides .previous').addEventListener('click', () => showSlide(-1));
document.querySelector('.slides .next').addEventListener('click', () => showSlide(1));

// The studio tools share a panel. The eight-model gallery stays visible independently.
let assemblyStarted = false;
async function startAssembly() {
  if (assemblyStarted) return;
  assemblyStarted = true;
  const heroEl = $('assembly');
  const hud = $('hud-status');
  let hero = null;
  try {
    const { createHero } = await import('./hero.js');
    hero = createHero({
      canvas: $('hero-canvas'), container: heroEl, splitEl: $('hero-split'), knob: $('split-knob'),
      viewButtons: [...document.querySelectorAll('#construction .viewmode button')],
      onStatus: (text) => { hud.textContent = text; },
      night: isDark(), reducedMotion,
    });
  } catch (err) {
    console.warn('Construction view unavailable.', err);
  }
  if (hero) themeListeners.add((d) => hero.setNight(d));
  else {
    heroEl.classList.add('no-webgl');
    showStill(heroEl, 'construction', 'Waterfront office under construction');
    themeListeners.add(() => showStill(heroEl, 'construction', 'Waterfront office under construction'));
    $('construction-title').textContent = 'Waterfront construction study';
    document.querySelector('#construction .section__lede').textContent =
      'This rendering shows the tower crane, steel frame and concrete core. Enable WebGL to explore the construction timeline.';
  }
}
const tools = [...document.querySelectorAll('.tool')];
const toolNav = [...document.querySelectorAll('.model-links a')].filter(link => link.hash !== '#projects');
function switchTool(hash, scroll) {
  if (!tools.some(panel => '#' + panel.id === hash)) return;
  tools.forEach(panel => { panel.hidden = '#' + panel.id !== hash; });
  toolNav.forEach(link => link.setAttribute('aria-current', String(link.hash === hash)));
  if (hash === '#construction') startAssembly();
  if (hash === '#load-lab') lab.redraw();
  if (scroll) $('models').scrollIntoView({ block: 'start', behavior: 'instant' });
}
document.addEventListener('click', e => {
  const link = e.target.closest('a[href^="#"]');
  if (!link || e.defaultPrevented || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey || e.button !== 0) return;
  if (!tools.some(panel => '#' + panel.id === link.hash)) return;
  e.preventDefault();
  if (location.hash !== link.hash) history.pushState(null, '', link.hash);
  switchTool(link.hash, true);
});
window.addEventListener('hashchange', () => switchTool(location.hash, true));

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

const compactNames = ['Office', 'Houses', 'Campus', 'Mixed-use', 'Townhomes', 'Low-rise', 'Residence', 'Renovation'];
const listButtons = PROJECTS.map((p, i) => {
  const li = document.createElement('li');
  li.innerHTML = `<button class="pj" type="button" aria-pressed="false" aria-label="${pad2(i + 1)} · ${esc(p.name)}" aria-controls="explorer-stage project-detail">
    <img class="pj__preview" loading="lazy" src="images/models/project-${i + 1}-day.webp" width="120" height="75" alt="">
    <span class="pj__short">${compactNames[i]}</span>
    <span class="pj__n">${pad2(i + 1)}</span>
    <span class="pj__sector">${esc(p.sector)}</span>
    <span class="pj__name">${esc(p.name)}</span>
    <span class="pj__meta">${esc(p.meta)}</span>
  </button>`;
  const btn = li.querySelector('button');
  btn.addEventListener('click', () => {
    choose(i, true);
    const url = new URL(location.href);
    url.searchParams.set('model', String(i));
    url.hash = 'projects';
    history.replaceState(null, '', url);
    const bounds = stage.getBoundingClientRect();
    if (bounds.top < 0 || bounds.top > innerHeight * .62) {
      stage.scrollIntoView({ block: 'center', behavior: reducedMotion ? 'instant' : 'smooth' });
    }
  });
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
  $('explorer-canvas').setAttribute('aria-label', 'Interactive 3D model · ' + PROJECTS[i].name);
  renderDetail(PROJECTS[i]);
  if (explorer) explorer.select(i, fly);
  else if (stage.classList.contains('no-webgl')) projectStill();
}
function projectStill() {
  showStill(stage, `project-${current + 1}`, PROJECTS[current].name);
}
const requested = Number(query.get('model'));
choose(Number.isInteger(requested) && PROJECTS[requested] ? requested : 0, false);

const explorerObserver = new IntersectionObserver(async (entries) => {
  if (!entries.some((e) => e.isIntersecting)) return;
  explorerObserver.disconnect();
  try {
    const { createExplorer } = await import('./explorer.js');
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

const bimObserver = new IntersectionObserver(async (entries) => {
  if (!entries.some((e) => e.isIntersecting)) return;
  bimObserver.disconnect();
  try {
    const { createBuildingViewer } = await import('./bim-viewer.js');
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

// ---------- Team (data/team.json) ----------
const teamGrid = $('team-grid');
if (teamGrid) loadTeam(teamGrid);

// ---------- Load Lab ----------
const lab = createBeamLab($('load-lab'));
themeListeners.add(() => lab.redraw());

// ---------- Inquiry form ----------
const form = $('inquiry');
const formStatus = $('form-status');

switchTool(location.hash, false);
if (tools.some(panel => '#' + panel.id === location.hash)) {
  window.addEventListener('load', () => switchTool(location.hash, true), { once: true });
}

const prompts = {
  home: 'Helpful details include lot size, room count, a survey and your preferred style.',
  addition: 'Describe what will change and what should stay. Photos and a measured sketch are helpful.',
  multifamily: 'Include unit count, typical unit size, parking needs and any site plan.',
  office: 'Include the intended use, floor area, number of stories and any known site constraints.',
  buildout: 'Share the current use, proposed use and landlord requirements, if available.',
  other: 'Tell us which drawings you need and whether your building department has issued review comments.',
};
const type = $('f-type');
function typeHelp() { $('type-help').textContent = prompts[type.value] || ''; }
type.addEventListener('change', typeHelp);
const study = designs.find(d => d.id === query.get('reference') || (d.style && d.id === query.get('style')));
let reference = '';
if (study) {
  const style = query.get('style') === study.id;
  reference = style ? study.style + ' style' : study.title + ' concept';
  type.value = study.type;
  $('reference').hidden = false;
  $('reference').innerHTML = `<span>Design reference · ${reference}</span><button type="button">Remove</button>`;
  $('reference').querySelector('button').addEventListener('click', () => {
    reference = '';
    $('reference').hidden = true;
    formStatus.hidden = true;
    const url = new URL(location.href);
    for (const name of ['style','reference']) url.searchParams.delete(name);
    history.replaceState(null, '', url);
    type.focus();
  });
}
typeHelp();
if (FORM_ENDPOINT) {
  $('delivery-note').hidden = true;
  $('submit-label').textContent = 'Send request';
}
form.addEventListener('input', () => { formStatus.hidden = true; });

function prepareDraft(data) {
  const destination = $('contact-email').textContent.trim();
  const subject = 'Project inquiry — ' + type.selectedOptions[0].text;
  const body = [
    'Hello OPJR Architect,', '',
    data.message.trim(), '',
    data.projectLocation?.trim() && 'Project location: ' + data.projectLocation.trim(),
    'Project type: ' + type.selectedOptions[0].text,
    'Phase: ' + form.querySelector('input[name=phase]:checked + span').textContent,
    reference && 'Design reference: ' + reference,
    data.organization && 'Company: ' + data.organization,
    'Name: ' + data.name, 'Email: ' + data.email, data.phone && 'Phone: ' + data.phone
  ].filter((line,i) => line || i === 1 || i === 3).join('\r\n');
  const link = 'mailto:' + destination + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body);
  formStatus.innerHTML = `<strong>Your project brief is ready</strong>
    <p>Open your email app to send it, or copy the brief and email it to ${esc(destination)}. Nothing has been sent yet.</p>
    <textarea aria-label="Project brief" readonly rows="6"></textarea>
    <div class="actions"><a class="btn btn--accent">Open email app</a><button type="button" class="btn btn--small">Copy brief</button></div>`;
  const preview = formStatus.querySelector('textarea');
  preview.value = body;
  formStatus.querySelector('a').href = link;
  const copy = formStatus.querySelector('button');
  copy.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(body);
      copy.textContent = 'Copied';
    } catch {
      preview.focus();
      preview.select();
      copy.textContent = 'Selected for copying';
    }
  });
  formStatus.scrollIntoView({ block:'nearest' });
}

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
  input.setAttribute('aria-describedby', `${id}-err` + (id === 'f-type' ? ' type-help' : ''));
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
    prepareDraft(data);
    return;
  }
  if (reference) data.reference = reference;
  data.typeLabel = type.selectedOptions[0].text;
  data.phaseLabel = form.querySelector('input[name=phase]:checked + span')?.textContent || '';
  const submit = form.querySelector('button[type="submit"]');
  submit.disabled = true;
  try {
    const res = await fetch(FORM_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ ...data, ref }),
    });
    // No mail settings on the server yet (503), or no server function at all (404, e.g. local preview):
    // hand the visitor a ready-made email draft instead, so the request is never lost.
    if (res.status === 503 || res.status === 404) {
      prepareDraft(data);
      return;
    }
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    formStatus.innerHTML = `<strong>Request received, reference ${ref}</strong>
      <p>The studio will reply to ${esc(data.email)} as soon as possible.</p>`;
    form.reset();
    $('reference').hidden = true;
    reference = '';
    typeHelp();
  } catch (err) {
    formStatus.innerHTML = `<strong>Your request did not go through</strong>
      <p>Try again, or email <a href="mailto:contact@opjrarchitectllc.com">contact@opjrarchitectllc.com</a>.</p>`;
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
