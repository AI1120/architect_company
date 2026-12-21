// Team cards for the Team section, built from data/team.json (people) and images/team/ (photos).
// Edit the JSON, not this file: see README.md, "Updating the team", and run `npm run team:check`.

const TEAM_URL = new URL('../data/team.json', import.meta.url);
const SUFFIXES = new Set(['jr', 'sr', 'ii', 'iii', 'iv', 'pe', 'ra', 'aia', 'leed', 'ap']);

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const text = (v) => (typeof v === 'string' ? v.trim() : '');

// Only relative paths and http(s) links are used; anything else (javascript:, data:) is dropped.
function safeUrl(v) {
  const s = text(v);
  if (!s) return '';
  try {
    const u = new URL(s, document.baseURI);
    return u.protocol === 'http:' || u.protocol === 'https:' ? s : '';
  } catch {
    return '';
  }
}

// "Orlando Perez Jr." -> "OP", "Mirtha U. Perez" -> "MP": first and last name, skipping suffixes and initials.
function initialsOf(name) {
  const words = name.split(/\s+/).map((w) => w.replace(/[^\p{L}'-]/gu, '')).filter((w) => w.length > 1 && !SUFFIXES.has(w.toLowerCase()));
  if (!words.length) return name.slice(0, 1).toUpperCase();
  const first = words[0][0];
  const last = words.length > 1 ? words[words.length - 1][0] : '';
  return (first + last).toUpperCase();
}

// Use one row for up to five people, then balance the remaining cards across rows.
const COLUMNS = { 2: 2, 3: 3, 4: 4, 5: 5, 6: 3, 7: 4, 8: 4, 9: 3, 10: 5 };
const MIN_MEMBERS = 2;
const MAX_MEMBERS = 10;

function publicMembers(data) {
  const entries = Array.isArray(data) ? data : data?.members;
  if (!Array.isArray(entries)) throw new Error('Expected a members array in data/team.json');
  const visible = entries.filter(m => m && typeof m === 'object' && !Array.isArray(m)
    && m.hidden !== true && (text(m.name) || text(m.role)));
  if (!visible.length) throw new Error('No visible team profiles');
  // A bad manual edit must not take the other profiles offline.
  if (visible.length < MIN_MEMBERS || visible.length > MAX_MEMBERS) {
    console.warn(`Expected 2–10 visible members in data/team.json, found ${visible.length}. Run npm run team:check.`);
  }
  return visible.slice(0, MAX_MEMBERS);
}

function avatar(label) {
  return `<span class="person__avatar" aria-hidden="true"><span>${esc(label)}</span></span>`;
}

function card(m) {
  const name = text(m.name);
  const open = !name;
  const role = text(m.role);
  const duty = text(m.responsibility);
  const details = (Array.isArray(m.details) ? m.details : []).map(text).filter(Boolean);
  const photo = safeUrl(m.photo);
  // Sample flags label a card or portrait. Only hidden: true hides a profile.
  const badge = m._sample ? 'Sample profile' : photo && m._samplePhoto ? 'Sample photo' : '';
  const caption = [name || role, badge].filter(Boolean).join(' · ');
  const label = text(m.initials) || (open ? 'Open' : initialsOf(name));
  const pos = text(m.photoPosition).replace(/[^\w\s%.-]/g, '');

  const fig = photo
    ? `<a class="person__portrait" href="${esc(photo)}" aria-label="Enlarge photo of ${esc(caption)}" aria-haspopup="dialog">
        <img class="person__photo" src="${esc(photo)}" alt="${esc(caption)}" width="480" height="480" loading="lazy" decoding="async"${pos ? ` style="object-position:${esc(pos)}"` : ''} data-label="${esc(label)}">
        ${!m._sample && m._samplePhoto ? '<span class="person__sample">Sample photo</span>' : ''}
        <span class="person__expand" aria-hidden="true">
          <svg viewBox="0 0 24 24" width="18" height="18"><path d="M14 4h6v6M20 4l-6 6M10 20H4v-6m0 6 6-6"/></svg>
        </span>
      </a>`
    : avatar(label);

  const links = [];
  const email = text(m.email);
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) links.push(`<a href="mailto:${esc(email)}">${esc(email)}</a>`);
  const phone = text(m.phone);
  const tel = phone.replace(/[^\d+]/g, '');
  if (tel.replace(/\D/g, '').length >= 7) links.push(`<a href="tel:${esc(tel)}">${esc(phone)}</a>`);
  const linkedin = safeUrl(m.linkedin);
  if (/^https?:\/\//i.test(linkedin)) links.push(`<a href="${esc(linkedin)}" target="_blank" rel="noopener noreferrer">LinkedIn</a>`);

  return `<li class="person${open ? ' is-open' : ''}">
    <div class="person__media">
      ${fig}
      ${m._sample ? '<span class="person__sample">Sample profile</span>' : ''}
    </div>
    <div class="person__body">
      ${role ? `<p class="person__role">${esc(role)}</p>` : ''}
      <h3 class="person__name">${esc(open ? 'Name to come' : name)}</h3>
      ${duty ? `<p class="person__duty">${esc(duty)}</p>` : ''}
      ${details.length ? `<ul class="person__meta">${details.map((d) => `<li>${esc(d)}</li>`).join('')}</ul>` : ''}
      ${links.length ? `<p class="person__links">${links.join('')}</p>` : ''}
    </div>
  </li>`;
}

function enablePortraits(grid) {
  // Handle a failed request even if the browser has cached the failure.
  grid.addEventListener('error', (event) => {
    const img = event.target;
    if (!img.matches('img.person__photo')) return;
    console.warn(`Team photo unavailable: ${img.getAttribute('src')}`);
    img.closest('.person__portrait').outerHTML = avatar(img.dataset.label || '');
  }, true);

  const viewer = document.getElementById('portrait-viewer');
  if (!viewer?.showModal) return; // The image links also work without native dialog support.
  const figure = viewer.querySelector('figure');
  const large = new Image();
  large.alt = '';
  grid.addEventListener('click', (event) => {
    const link = event.target.closest('.person__portrait');
    if (!link || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    const img = link.querySelector('img');
    large.src = img.currentSrc || img.src;
    figure.querySelector('figcaption').textContent = img.alt;
    figure.prepend(large);
    viewer.showModal();
  });
  viewer.addEventListener('click', (event) => {
    if (event.target === viewer) viewer.close();
  });
  viewer.addEventListener('close', () => {
    if (!viewer.open) large.remove();
  });
}

export async function loadTeam(grid) {
  grid.setAttribute('aria-busy', 'true');
  try {
    const res = await fetch(TEAM_URL, { cache: 'no-cache' });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const members = publicMembers(await res.json());
    grid.dataset.size = String(members.length);
    grid.dataset.cols = String(COLUMNS[members.length] ?? 2);
    enablePortraits(grid);
    grid.innerHTML = members.map(card).join('');
  } catch (err) {
    console.error(`Could not display the team: ${err.message}`);
    grid.innerHTML = '<li>Team profiles are unavailable. <a href="#contact">Contact the studio</a></li>';
  } finally {
    grid.removeAttribute('aria-busy');
  }
}
