// Checks data/team.json and the photos in images/team/ before you publish: `npm run team:check`.
// Errors (exit code 1) are things that break or hide a card; warnings are worth a look but still work.
import fs from 'node:fs';
import { createInterface } from 'node:readline';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
// An optional argument checks another file, e.g. a draft: `node scripts/check-team.mjs draft.json`.
const adding = process.argv[2] === '--add';
const jsonPath = !adding && process.argv[2] ? path.resolve(process.argv[2]) : path.join(root, 'data', 'team.json');
const photoDir = path.join(root, 'images', 'team');

const KEYS = ['name', 'role', 'responsibility', 'photo', 'photoPosition', 'initials', 'details', 'email', 'phone', 'linkedin', 'hidden'];
const PHOTO_TYPES = ['.jpg', '.jpeg', '.png', '.webp', '.avif'];
const MIN_PEOPLE = 2;
const MAX_PEOPLE = 10;

const errors = [];
const warnings = [];
const err = (where, msg) => errors.push(`${where}: ${msg}`);
const warn = (where, msg) => warnings.push(`${where}: ${msg}`);
let samples = 0; // sample (made-up) people still listed
const str = (v) => (typeof v === 'string' ? v.trim() : '');

function finish(summary) {
  for (const e of errors) console.log(`  ERROR    ${e}`);
  if (adding && errors.length) console.log('No changes saved.');
  if (!adding) {
    for (const w of warnings) console.log(`  warning  ${w}`);
    if (summary) console.log(summary);
  }
  if (adding) {
    if (warnings.length) console.log('Run npm run team:check to review photo and profile warnings.');
    process.exit(errors.length ? 1 : 0);
  }
  const samplesLeft = samples > 0;
  console.log(errors.length
    ? `\n${errors.length} error(s): fix these before publishing.`
    : `\nNo errors${warnings.length ? `, ${warnings.length} warning(s)` : ''}. ${samplesLeft ? `${samples} visible sample profile(s) labeled on the page.` : 'The team section is ready.'}`);
  process.exit(errors.length ? 1 : 0);
}

function closest(key) {
  // Levenshtein distance, to suggest the key a typo meant ("responsibilty" -> "responsibility").
  const d = (a, b) => {
    const m = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
    for (let j = 1; j <= b.length; j++) m[0][j] = j;
    for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) {
      m[i][j] = Math.min(m[i - 1][j] + 1, m[i][j - 1] + 1, m[i - 1][j - 1] + (a[i - 1].toLowerCase() === b[j - 1].toLowerCase() ? 0 : 1));
    }
    return m[a.length][b.length];
  };
  const best = KEYS.map((k) => [k, d(key, k)]).sort((a, b) => a[1] - b[1])[0];
  return best[1] <= 3 ? best[0] : '';
}

// Pixel size of a JPEG or PNG, read from its header; null for other formats.
function imageSize(file) {
  const b = fs.readFileSync(file);
  if (b.length > 24 && b.readUInt32BE(0) === 0x89504e47) return { w: b.readUInt32BE(16), h: b.readUInt32BE(20) };
  if (b[0] === 0xff && b[1] === 0xd8) {
    let i = 2;
    while (i + 9 < b.length) {
      if (b[i] !== 0xff) { i++; continue; }
      const marker = b[i + 1];
      const len = b.readUInt16BE(i + 2);
      if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)) return { w: b.readUInt16BE(i + 7), h: b.readUInt16BE(i + 5) };
      i += 2 + len;
    }
  }
  return null;
}

// ---------- read and parse ----------
if (!fs.existsSync(jsonPath)) {
  err('data/team.json', 'file not found');
  finish();
}
const FILE = path.relative(root, jsonPath).replace(/\\/g, '/') || jsonPath;
const original = fs.readFileSync(jsonPath, 'utf8');
const raw = original.replace(/^\uFEFF/, '');
let data;
try {
  data = JSON.parse(raw);
} catch (e) {
  const pos = Number((e.message.match(/position (\d+)/) || [])[1]);
  let where = '';
  if (Number.isFinite(pos) && !/line \d+/.test(e.message)) {
    const before = raw.slice(0, pos).split('\n');
    where = ` (line ${before.length}, column ${before[before.length - 1].length + 1})`;
  }
  err(FILE, `not valid JSON${where}: ${e.message}. Common causes: a missing comma between entries, a comma after the last entry, or a quote mark inside text (write \\" instead).`);
  finish();
}

const members = Array.isArray(data) ? data : data && data.members;
if (!Array.isArray(members)) {
  err(FILE, 'needs a "members" list: { "members": [ { ... }, { ... } ] }');
  finish();
}

// The optional local command collects new records in memory. The same checks
// below run against the complete roster before anything is written.
async function promptForMembers() {
  const count = members.filter(m => m && typeof m === 'object' && !Array.isArray(m) && m.hidden !== true && (str(m.name) || str(m.role))).length;
  if (count >= MAX_PEOPLE) throw new Error(`The limit is ${MAX_PEOPLE} visible members. Hide or remove someone before adding a member.`);

  const input = createInterface({ input: process.stdin, output: process.stdout, crlfDelay: Infinity });
  const lines = input[Symbol.asyncIterator]();
  async function ask(label, required = false) {
    while (true) {
      process.stdout.write(label + ' ');
      const { value, done } = await lines.next();
      if (done) throw new Error('Input ended before the entry was complete.');
      if (!required || value.trim()) return value.trim();
      console.log('Please enter a value.');
    }
  }

  try {
    console.log(`${count} visible profiles. Press Enter to skip optional fields or Ctrl+C to cancel.`);
    const needed = Math.max(1, MIN_PEOPLE - count);
    for (let i = 1; i <= needed; i++) {
      console.log(`\nMember ${count + i} of ${MAX_PEOPLE}`);
      const name = await ask('Full name', true);
      const role = await ask('Role', true);
      const responsibility = await ask('Responsibility', true);
      const person = { name, role, responsibility };
      const file = (await ask('Photo filename in images/team/ (optional)')).replaceAll('\\', '/');
      if (file) person.photo = file.includes('/') ? file : 'images/team/' + file;
      const details = (await ask('Specialties separated by | (optional)')).split('|').map(s => s.trim()).filter(Boolean);
      if (details.length) person.details = details;
      for (const [key, label] of [['email', 'Email'], ['phone', 'Phone'], ['linkedin', 'LinkedIn URL']]) {
        const value = await ask(label + ' (optional)');
        if (value) person[key] = value;
      }
      members.push(person);
    }
  } finally {
    input.close();
  }
}

if (adding) {
  try {
    await promptForMembers();
  } catch (e) {
    err(FILE, e.message);
    finish();
  }
}

// ---------- each person ----------
const usedPhotos = new Set();
const names = new Map();
let shown = 0;
let named = 0;

members.forEach((m, i) => {
  const label = `#${i + 1}${m && str(m.name) ? ` ${str(m.name)}` : m && str(m.role) ? ` (${str(m.role)})` : ''}`;
  if (!m || typeof m !== 'object' || Array.isArray(m)) {
    err(label, 'each person must be an object in curly braces { }');
    return;
  }
  for (const k of Object.keys(m)) {
    if (k.startsWith('_') || KEYS.includes(k)) continue;
    const s = closest(k);
    err(label, `unknown field "${k}"${s ? `: did you mean "${s}"?` : ''} (it would be ignored)`);
  }
  if ('hidden' in m && typeof m.hidden !== 'boolean') err(label, '"hidden" must be true or false, without quotes');
  if (m.hidden === true) return;
  shown++;
  if (m._sample) {
    samples++;
    warn(label, 'shown with a Sample profile label. Verify details before replacing the sample.');
  }
  if (m._samplePhoto) warn(label, `photo is a sample illustration: save a real photo over ${str(m.photo) || 'the photo file'}, then delete "_samplePhoto"`);

  const name = str(m.name);
  if (name) {
    named++;
    if (names.has(name.toLowerCase())) warn(label, `same name as #${names.get(name.toLowerCase())}`);
    names.set(name.toLowerCase(), i + 1);
  }
  if ('name' in m && typeof m.name !== 'string') err(label, '"name" must be text in quotes');

  if (!str(m.role)) err(label, '"role" is required, e.g. "Project architect"');
  if (!str(m.responsibility)) err(label, '"responsibility" is required: one sentence on what this person is responsible for');
  else if (str(m.responsibility).length > 220) warn(label, `"responsibility" is ${str(m.responsibility).length} characters; under 220 reads best on a card`);

  if ('details' in m) {
    if (!Array.isArray(m.details) || m.details.some((d) => typeof d !== 'string')) err(label, '"details" must be a list of text, e.g. ["Florida architect", "15 years in practice"]');
    else if (m.details.length > 4) warn(label, `${m.details.length} details; 4 or fewer keeps the cards even`);
  }

  const email = str(m.email);
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) err(label, `"email" does not look like an address: ${email}`);
  const phone = str(m.phone);
  if (phone && phone.replace(/\D/g, '').length < 7) err(label, `"phone" needs at least 7 digits: ${phone}`);
  const linkedin = str(m.linkedin);
  if (linkedin && !/^https:\/\//i.test(linkedin)) err(label, `"linkedin" must be a full link starting with https://`);
  if (str(m.photoPosition) && /[^\w\s%.-]/.test(m.photoPosition)) err(label, '"photoPosition" takes values like "center 30%" or "50% 20%"');

  const photo = str(m.photo);
  if (!photo) return;
  if (/^https?:\/\//i.test(photo)) {
    warn(label, 'photo is a web link, so it is not checked here; a copy in images/team/ is more reliable');
    return;
  }
  if (/^[a-z]+:/i.test(photo) || photo.startsWith('/') || photo.includes('\\')) {
    err(label, `photo must be a path like "images/team/first-last.jpg", not ${photo}`);
    return;
  }
  const file = path.join(root, photo);
  const ext = path.extname(photo).toLowerCase();
  if (!PHOTO_TYPES.includes(ext)) err(label, `photo must be ${PHOTO_TYPES.join(', ')}: ${photo}`);
  // Exact-case check: Windows finds "Photo.JPG" for "photo.jpg", most web hosts do not.
  const dir = path.dirname(file);
  const base = path.basename(file);
  if (!fs.existsSync(dir) || !fs.readdirSync(dir).includes(base)) {
    const near = fs.existsSync(dir) ? fs.readdirSync(dir).find((f) => f.toLowerCase() === base.toLowerCase()) : '';
    err(label, near ? `photo name differs in upper/lower case: file is "${near}", JSON says "${base}"` : `photo not found: ${photo}`);
    if (near) usedPhotos.add(path.resolve(dir, near));
    return;
  }
  usedPhotos.add(path.resolve(file));
  const kb = fs.statSync(file).size / 1024;
  if (kb > 600) warn(label, `photo is ${Math.round(kb)} KB; resize to about 960 x 960 px and under 300 KB so the page loads fast`);
  const size = imageSize(file);
  if (size) {
    if (Math.min(size.w, size.h) < 480) warn(label, `photo is ${size.w} x ${size.h} px; at least 480 x 480 looks sharp`);
    const r = size.w / size.h;
    if (r < 0.8 || r > 1.25) warn(label, `photo is ${size.w} x ${size.h} px, not square; it will be cropped (move the face with "photoPosition")`);
  }
});

if (shown < MIN_PEOPLE || shown > MAX_PEOPLE) err(FILE, `${shown} ${shown === 1 ? 'person' : 'people'} shown; keep between ${MIN_PEOPLE} and ${MAX_PEOPLE}`);

if (fs.existsSync(photoDir)) {
  for (const f of fs.readdirSync(photoDir)) {
    if (!PHOTO_TYPES.includes(path.extname(f).toLowerCase())) continue;
    if (!usedPhotos.has(path.resolve(photoDir, f))) warn(`images/team/${f}`, 'not used by anyone in ' + FILE);
  }
}

if (adding && !errors.length) {
  // Write beside the original for an atomic rename, and guard against edits made during the prompts.
  const draft = jsonPath + '.' + process.pid + '.tmp';
  let created = false;
  try {
    if (fs.readFileSync(jsonPath, 'utf8') !== original) throw new Error('The team file changed while you were typing. Run team:add again.');
    const fd = fs.openSync(draft, 'wx');
    created = true;
    try {
      fs.writeFileSync(fd, JSON.stringify(data, null, 2) + '\n');
    } finally {
      fs.closeSync(fd);
    }
    fs.renameSync(draft, jsonPath);
    console.log(`\nSaved ${FILE} with ${shown} visible members. Refresh the site to see the change.`);
  } catch (e) {
    if (created) fs.rmSync(draft, { force: true });
    err(FILE, e.message);
  }
}

finish(`Team: ${shown} shown (${named} named, ${shown - named} open)${members.length > shown ? `, ${members.length - shown} hidden` : ''}.`);
