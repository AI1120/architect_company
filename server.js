// Zero-dependency static server for local preview: `npm start`, then open http://localhost:5173
// ES modules do not load from file://, so the site needs to be served over http.
const http = require('http');
const fs = require('fs');
const path = require('path');

const root = __dirname;
const port = Number(process.env.PORT) || 5173;
const types = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.avif': 'image/avif',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
};

http
  .createServer((req, res) => {
    const urlPath = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
    // The contact form's Vercel function, run locally so the form can be tested with `npm start`.
    // Set SMTP_USER and SMTP_PASS in the environment to send for real; without them it answers 503 and the
    // page falls back to an email draft, just as the live site does before its settings are added.
    if (urlPath === '/api/contact') {
      let raw = '';
      req.on('data', (c) => { raw += c; if (raw.length > 100000) req.destroy(); });
      req.on('end', () => {
        const reply = { statusCode: 200, setHeader: (k, v) => res.setHeader(k, v), status(c) { this.statusCode = c; return this; },
          json(o) { res.writeHead(this.statusCode, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(o)); } };
        let handler;
        try { handler = require('./api/contact.js'); } catch { reply.status(503).json({ ok: false, error: 'not_configured' }); return; }
        Promise.resolve(handler({ method: req.method, url: req.url, headers: req.headers, body: raw }, reply)).catch(() => reply.status(500).json({ ok: false }));
      });
      return;
    }
    let file = path.normalize(path.join(root, urlPath));
    if (!file.startsWith(root)) {
      res.writeHead(403).end('Forbidden');
      return;
    }
    if (fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file, 'index.html');
    fs.readFile(file, (err, data) => {
      if (err) {
        res.writeHead(404, { 'Content-Type': 'text/plain' }).end('Not found');
        return;
      }
      res.writeHead(200, { 'Content-Type': types[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
      res.end(data);
    });
  })
  .listen(port, () => console.log(`OPJR Architect site running at http://localhost:${port}`));
