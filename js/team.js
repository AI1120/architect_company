// Team cards for the About section, built from data/team.json (people) and images/team/ (photos).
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

// Desktop columns that give even rows for 2 to 10 people (2 sit in a 4-column row, left-aligned).
const COLS = { 1: 4, 2: 4, 3: 3, 4: 4, 5: 5, 6: 3, 7: 4, 8: 4, 9: 5, 10: 5 };

function avatar(label) {
  return `<span class="person__avatar" aria-hidden="true"><span>${esc(label)}</span></span>`;
}

function card(m) {
  const name = text(m.name);
  const open = !name;
  const role = text(m.role);
  const duty = text(m.responsibility);
  const details = (Array.isArray(m.details) ? m.details : []).map(text).filter(Boolean);
  // Use initials until a portrait has been approved.
  const photo = m._samplePhoto ? '' : safeUrl(m.photo);
  const label = text(m.initials) || (open ? 'Open' : initialsOf(name));
  const pos = text(m.photoPosition).replace(/[^\w\s%.-]/g, '');

  const fig = photo
    ? `<img class="person__photo" src="${esc(photo)}" alt="" width="480" height="480" loading="lazy" decoding="async"${pos ? ` style="object-position:${esc(pos)}"` : ''} data-label="${esc(label)}">`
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
    ${fig}
    <div class="person__body">
      ${role ? `<p class="person__role">${esc(role)}</p>` : ''}
      <h4 class="person__name">${esc(open ? 'Name to come' : name)}</h4>
      ${duty ? `<p class="person__duty">${esc(duty)}</p>` : ''}
      ${details.length ? `<ul class="person__meta">${details.map((d) => `<li>${esc(d)}</li>`).join('')}</ul>` : ''}
      ${links.length ? `<p class="person__links">${links.join('')}</p>` : ''}
    </div>
  </li>`;
}

export async function loadTeam(grid) {
  const block = grid.closest('.team') || grid;
  grid.setAttribute('aria-busy', 'true');
  try {
    const res = await fetch(TEAM_URL, { cache: 'no-cache' });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    const members = (Array.isArray(data) ? data : data.members || []).filter((m) => m && typeof m === 'object' && !m.hidden && !m._sample);
    if (!members.length) throw new Error('no members listed');

    grid.dataset.cols = String(COLS[members.length] || 4);
    grid.innerHTML = members.map(card).join('');

    // A photo path that does not load falls back to the initials monogram instead of a broken image.
    grid.querySelectorAll('img.person__photo').forEach((img) => {
      img.addEventListener('error', () => {
        console.warn(`Team photo not found: ${img.getAttribute('src')} (check the path in data/team.json)`);
        img.outerHTML = avatar(img.dataset.label || '');
      }, { once: true });
    });
  } catch (err) {
    console.error(`Team section hidden: could not read data/team.json (${err.message}). Run \`npm run team:check\` to find the problem.`);
    block.hidden = true;
  } finally {
    grid.removeAttribute('aria-busy');
  }
}
