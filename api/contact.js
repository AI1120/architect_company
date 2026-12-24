// Vercel serverless function: POST /api/contact
// Sends a project request from the website's contact form to the studio inbox through the studio's own
// Zoho Mail account (SMTP). The visitor's address is set as Reply-To, so replying answers them directly.
//
// Settings, in Vercel > Project > Settings > Environment Variables (never in this file):
//   SMTP_USER   the Zoho mailbox that sends, e.g. contact@opjrarchitectllc.com          (required)
//   SMTP_PASS   a Zoho app-specific password for that mailbox                          (required)
//   CONTACT_TO  where requests are delivered          (default: contact@opjrarchitectllc.com)
//   SMTP_HOST   Zoho SMTP server                      (default: smtppro.zoho.com, for domain mailboxes)
//   SMTP_PORT   465 (SSL) or 587 (STARTTLS)           (default: 465)
// Until SMTP_USER and SMTP_PASS are set it answers 503 "not_configured", and the page falls back to
// preparing an email draft for the visitor instead, so the form never dead-ends.
//
// Setup check: open /api/contact?check in a browser. It reports a missing setting, or signs in to Zoho
// (without sending anything) and reports whether the login works.
const nodemailer = require('nodemailer');

const DEFAULT_TO = 'contact@opjrarchitectllc.com';
const EMAIL = /^[^\s@<>()",;:]+@[^\s@<>()",;:]+\.[^\s@<>()",;:]+$/;
// Field: maximum length. Anything else in the request is ignored.
const FIELDS = {
  name: 120, email: 200, organization: 160, phone: 40, projectLocation: 200,
  type: 40, typeLabel: 80, phase: 40, phaseLabel: 60, reference: 160, message: 5000, ref: 24,
};
const SITE_ORIGINS = ['https://www.opjrarchitectllc.com', 'https://opjrarchitectllc.com'];

// One-line fields lose control characters (so nothing can break out into a mail header); the message keeps
// its line breaks.
function clean(v, max, multiline = false) {
  if (typeof v !== 'string') return '';
  let s = v.replace(/\r\n?/g, '\n');
  s = multiline ? s.replace(/[^\S\n]+\n/g, '\n').replace(/[\u0000-\u0009\u000B-\u001F\u007F]/g, '') : s.replace(/[\u0000-\u001F\u007F]+/g, ' ');
  return s.trim().slice(0, max);
}

function originAllowed(origin) {
  if (!origin) return true; // same-origin form posts from some browsers, and server-side tests
  if (SITE_ORIGINS.includes(origin)) return true;
  try {
    const { hostname, protocol } = new URL(origin);
    if (protocol === 'https:' && hostname.endsWith('.vercel.app')) return true; // Vercel preview deployments
    return hostname === 'localhost' || hostname === '127.0.0.1';
  } catch {
    return false;
  }
}

function readBody(req) {
  const b = req.body;
  if (b && typeof b === 'object') return b;
  if (typeof b === 'string' && b) {
    try { return JSON.parse(b); } catch { return null; }
  }
  return {};
}

function messageText(f) {
  return [
    f.message,
    '',
    '— Project details —',
    f.typeLabel || f.type ? `Project type: ${f.typeLabel || f.type}` : '',
    f.phaseLabel || f.phase ? `Stage: ${f.phaseLabel || f.phase}` : '',
    f.projectLocation ? `Project location: ${f.projectLocation}` : '',
    f.reference ? `Design reference: ${f.reference}` : '',
    '',
    '— From —',
    `Name: ${f.name}`,
    f.organization ? `Company: ${f.organization}` : '',
    `Email: ${f.email}`,
    f.phone ? `Phone: ${f.phone}` : '',
    '',
    `Reference ${f.ref}, sent from the contact form on opjrarchitectllc.com. Reply to this email to answer ${f.name}.`,
  ].filter((line, i, all) => line !== '' || (all[i - 1] !== '' && i > 0)).join('\n');
}

function createTransport(user, pass) {
  const port = Number(process.env.SMTP_PORT) || 465;
  return nodemailer.createTransport({
    host: process.env.SMTP_HOST || 'smtppro.zoho.com',
    port,
    secure: port === 465,
    auth: { user, pass },
    connectionTimeout: 8000,
    greetingTimeout: 8000,
    socketTimeout: 12000,
  });
}

// GET /api/contact?check: is email set up? Names missing settings, never shows their values.
async function setupCheck(res) {
  const missing = ['SMTP_USER', 'SMTP_PASS'].filter((k) => !process.env[k]);
  if (missing.length) {
    return res.status(200).json({
      ready: false,
      problem: `${missing.join(' and ')} ${missing.length > 1 ? 'are' : 'is'} not set for this deployment.`,
      fix: `Add ${missing.length > 1 ? 'them' : 'it'} in Vercel > Settings > Environment Variables (Production ticked), then redeploy.`,
    });
  }
  try {
    await createTransport(process.env.SMTP_USER, process.env.SMTP_PASS).verify();
    return res.status(200).json({ ready: true, sendsFrom: process.env.SMTP_USER, sendsTo: process.env.CONTACT_TO || DEFAULT_TO });
  } catch (err) {
    return res.status(200).json({
      ready: false,
      problem: `Could not sign in to Zoho: ${(err && (err.response || err.message)) || 'unknown error'}`,
      fix: 'Check SMTP_USER is the full mailbox address and SMTP_PASS is the app-specific password, then redeploy.',
    });
  }
}

module.exports = async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method === 'GET' && new URL(req.url || '/', 'http://local').searchParams.has('check')) return setupCheck(res);
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ ok: false, error: 'method_not_allowed' });
  }
  if (!originAllowed(req.headers.origin)) return res.status(403).json({ ok: false, error: 'forbidden' });

  const body = readBody(req);
  if (!body || typeof body !== 'object') return res.status(400).json({ ok: false, error: 'invalid_json' });
  // Honeypot: a hidden "website" field that people never see or fill in. Bots that do get a quiet "ok".
  if (typeof body.website === 'string' && body.website.trim()) return res.status(200).json({ ok: true });

  const f = {};
  for (const [key, max] of Object.entries(FIELDS)) f[key] = clean(body[key], max, key === 'message');
  if (!/^OPJR-\d{4}-\d{4}$/.test(f.ref)) f.ref = `OPJR-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;
  const problems = [];
  if (f.name.length < 2) problems.push('name');
  if (!EMAIL.test(f.email)) problems.push('email');
  if (f.message.length < 10) problems.push('message');
  if (problems.length) return res.status(400).json({ ok: false, error: 'invalid', fields: problems });

  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;
  if (!user || !pass) return res.status(503).json({ ok: false, error: 'not_configured' });

  const transport = createTransport(user, pass);
  const what = f.typeLabel || 'New project';
  try {
    await transport.sendMail({
      from: { name: 'OPJR Architect website', address: user },
      to: process.env.CONTACT_TO || DEFAULT_TO,
      replyTo: { name: f.name, address: f.email },
      subject: `Project inquiry ${f.ref}: ${what} from ${f.name}`.slice(0, 200),
      text: messageText(f),
    });
    return res.status(200).json({ ok: true, ref: f.ref });
  } catch (err) {
    // The reason goes to the Vercel function log (Project > Logs); the visitor sees a plain retry message.
    console.error('contact: send failed:', err && (err.code || ''), err && err.message);
    return res.status(502).json({ ok: false, error: 'send_failed' });
  }
};

module.exports.messageText = messageText;
module.exports.clean = clean;
