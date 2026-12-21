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
  nav.classList.toggle('is-solid', window.scrollY > 24 || !mobileNav.hidden || !document.body.classList.contains('page-index'));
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
window.matchMedia('(min-width: 1101px)').addEventListener('change', (e) => {
  if (e.matches) setMenu(false);
});
document.querySelector('.brand').addEventListener('click', () => setMenu(false));

// Track the whole studio while different 3D panels are visible.
if (document.body.classList.contains('page-index')) {
  const navLinks = [...document.querySelectorAll('.nav__links a')];
  const sectionObserver = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      const section = entry.target;
      const href = section.dataset.nav || '#' + section.id;
      navLinks.forEach((a) => {
        if (a.getAttribute('href') === href) a.setAttribute('aria-current', 'location');
        else a.removeAttribute('aria-current');
      });
    }
  }, { rootMargin: '-36% 0px -63% 0px' });
  document.querySelectorAll('main > section').forEach(section => sectionObserver.observe(section));
}

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
$('year').textContent = String(new Date().getFullYear());
export { $, esc, isDark, reducedMotion, themeListeners };
