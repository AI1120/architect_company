import { $, esc } from './site.js';
import { designs, imageURL, designURL, diagonal, card } from './designs.js';
import { floorPlans, mountPlan, planIcon } from './floor-plans.js';
import { RECENT } from './data.js';

const query = new URLSearchParams(location.search);
function setQuery(name, value) {
  const url = new URL(location.href);
  if (value) url.searchParams.set(name, value);
  else url.searchParams.delete(name);
  history.replaceState(null, '', url);
}

function selector(container, items, initial, onChange) {
  const buttons = items.map(({ label, id }) => {
    const button = document.createElement('button');
    button.textContent = label;
    button.addEventListener('click', () => choose(id));
    container.append(button);
    return { button, id };
  });
  function choose(id) {
    buttons.forEach(item => item.button.setAttribute('aria-pressed', String(item.id === id)));
    onChange(id);
  }
  choose(items.some(item => item.id === initial) ? initial : items[0].id);
}

function portfolioCard(d) {
  if (!floorPlans[d.id]?.length) return card(d);
  return `<div class="design-tile">
    ${card(d)}
    <a class="plan-shortcut" href="${designURL(d)}#floor-plan" aria-label="View floor plan for ${esc(d.title)}">
      ${planIcon} Floor plan
    </a>
  </div>`;
}

function showDesign(d) {
  const sheets = floorPlans[d.id];
  const next = designs[(designs.indexOf(d) + 1) % designs.length];
  document.title = d.title + ' | OPJR Architect';
  $('portfolio-index').hidden = true;
  $('case').hidden = false;
  $('case').innerHTML = `
    <div class="case-links">
      <a class="text-link" href="portfolio.html">← All designs</a>
      ${sheets?.length ? `<a class="text-link" href="#floor-plan">${planIcon} View floor plan</a>` : ''}
    </div>
    <div class="intro-line"><h1>${d.title}</h1><p class="kicker">${d.category} concept</p></div>
    <img class="case-hero" src="${imageURL(d.id)}" alt="${d.alt}" fetchpriority="high">
    <p class="credit">Concept rendering · Illustrative site and dimensions</p>
    <div class="case-columns">
      <div>
        <p class="kicker">The brief</p><h2>${d.brief}</h2>
        <dl class="study-facts">
          <div><dt>Setting</dt><dd>${d.site}</dd></div>
          <div><dt>Target area</dt><dd>${d.area}</dd></div>
          <div><dt>Spaces</dt><dd>${d.program}</dd></div>
          <div><dt>Key drawing</dt><dd>${d.drawing}</dd></div>
          ${d.style ? `<div><dt>Style</dt><dd><a href="styles.html?style=${d.id}">${d.style} ${diagonal}</a></dd></div>` : ''}
        </dl>
      </div>
      <div class="notes"><h3>Layout</h3><p>${d.plan}</p>
      <h3>Coordination detail</h3><p>${d.detail}</p>
      <h3>Material palette</h3><p>${d.materials.join(' · ')}</p>
      <h3>Adapting this idea to your site</h3>
      <p>Share your city, state and the features you’d like to keep. We’ll check how the site, local requirements and budget could change the design.</p>
      <div class="actions"><a class="btn btn--accent" href="index.html?reference=${d.id}#contact">Discuss a similar project ${diagonal}</a>
      ${d.model !== undefined ? `<a class="text-link" href="index.html?model=${d.model}#projects">Related 3D study ${diagonal}</a>` : ''}</div></div>
    </div>
    ${sheets?.length ? '<section id="floor-plan" aria-labelledby="plan-heading"></section>' : ''}
    ${d.second ? `<img class="second-image" loading="lazy" src="${imageURL(d.second)}" alt="Alternate concept for ${d.title}"><p class="credit">Alternative material study</p>` : ''}
    <a class="next-study" href="${designURL(next)}"><span>Next design</span>${next.title} →</a>`;
  if (sheets?.length) mountPlan($('floor-plan'), d, sheets);
}

if ($('portfolio-grid')) {
  const selected = designs.find(d => d.id === query.get('design'));
  if (selected) showDesign(selected);
  else {
    const filters = ['All', ...new Set(designs.map(d => d.category))].map(label => ({label, id:label.toLowerCase()}));
    selector($('gallery-filter'), filters, query.get('type'), type => {
      const matches = designs.filter(d => type === 'all' || d.category.toLowerCase() === type);
      $('gallery-count').textContent = matches.length + ' of ' + designs.length + ' concepts';
      $('portfolio-grid').innerHTML = matches.map(portfolioCard).join('');
      setQuery('type', type === 'all' ? '' : type);
    });
  }
}

const picker = $('style-select');
if (picker) {
  const styles = designs.filter(d => d.style);
  for (const d of styles) picker.add(new Option(d.style, d.id));

  function chooseStyle(index) {
    const i = (index + styles.length) % styles.length;
    const d = styles[i];
    picker.selectedIndex = i;
    setQuery('style', d.id);
    $('style-index').textContent = (i + 1) + ' / ' + styles.length;
    $('style-view').innerHTML = `
      <figure><img src="${imageURL(d.id)}" alt="${d.alt}"><figcaption>Illustrative concept · ${d.title}</figcaption></figure>
      <div class="notes">
        <p class="kicker">${d.focus}</p><h2>${d.style}</h2><p>${d.ideal}</p>
        <h3>Material palette</h3><p>${d.materials.join(' · ')}</p>
        <h3>A question to start with</h3><p>${d.question}</p>
          <p class="style-location">Include the location of your lot with your style choice so we can consider orientation, weather and local design guidelines.</p>
        <div class="actions">
          <a class="btn btn--accent" href="index.html?style=${d.id}#contact">Use this style ${diagonal}</a>
          <a class="text-link" href="${designURL(d)}">Read the study ${diagonal}</a>
        </div>
      </div>`;
  }

  picker.addEventListener('change', () => chooseStyle(picker.selectedIndex));
  $('previous-style').addEventListener('click', () => chooseStyle(picker.selectedIndex - 1));
  $('next-style').addEventListener('click', () => chooseStyle(picker.selectedIndex + 1));
  chooseStyle(Math.max(0, styles.findIndex(d => d.id === query.get('style'))));
  $('style-table').innerHTML = styles.map(d => `
    <a href="styles.html?style=${d.id}#style-picker">
      <img src="${imageURL(d.id)}" alt="" loading="lazy" width="104" height="70">
      <strong>${d.style}</strong><span>${d.feature}</span><span>${d.focus}</span>${diagonal}
    </a>`).join('');
}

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
    return `<li data-status="${p.done ? 'complete' : 'active'}" class="work${p.wide ? ' work--wide' : ''}${p.photo ? '' : ' work--nophoto'}">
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


if ($('record-filter')) {
  const filters = [...$('record-filter').querySelectorAll('button')];
  for (const filter of filters) filter.addEventListener('click', () => {
    filters.forEach(b => b.setAttribute('aria-pressed', String(b === filter)));
    for (const item of workGrid.children) {
      item.hidden = filter.dataset.status !== 'all' && item.dataset.status !== filter.dataset.status;
    }
  });
}
