// Zenvanta Sustainable Energy Solutions Pvt Ltd — local web server
// Zero dependencies: run with `node server.js`, then open http://localhost:3000
// On Netlify this file is not used: Netlify serves /public and Netlify Forms collects enquiries.

const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = process.env.PORT || 3000;
const PUBLIC_DIR = path.join(__dirname, 'public');
const DATA_DIR = path.join(__dirname, 'data');
const DATA_FILE = path.join(DATA_DIR, 'contacts.json');
const ADMIN_KEY = process.env.ADMIN_KEY || '';

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.ico': 'image/x-icon',
};

function readContacts() {
  try {
    return JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
  } catch {
    return [];
  }
}

function saveContact(entry) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const all = readContacts();
  all.push(entry);
  fs.writeFileSync(DATA_FILE, JSON.stringify(all, null, 2));
}

function sendJson(res, status, body) {
  res.writeHead(status, { 'Content-Type': MIME['.json'] });
  res.end(JSON.stringify(body));
}

function validate({ name, email, phone, service, message }) {
  const errors = {};
  name = String(name || '').trim();
  email = String(email || '').trim();
  phone = String(phone || '').trim();
  service = String(service || '').trim();
  message = String(message || '').trim();

  if (name.length < 2 || name.length > 100) errors.name = 'Please enter your full name.';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) || email.length > 150) errors.email = 'Please enter a valid email address.';
  const digits = phone.replace(/[\s\-()+]/g, '');
  if (!/^\d{10,13}$/.test(digits)) errors.phone = 'Please enter a valid phone number (10–13 digits).';
  if (message.length > 1000) errors.message = 'Message is too long (max 1000 characters).';

  return { errors, clean: { name, email, phone, service: service.slice(0, 50), message } };
}

function isLocal(req) {
  const ip = req.socket.remoteAddress || '';
  return ip === '127.0.0.1' || ip === '::1' || ip === '::ffff:127.0.0.1';
}

// Contact form submission. The form posts URL-encoded data to "/", the same way
// Netlify Forms receives it in production, so one front-end works in both places.
function handleContact(req, res) {
  let body = '';
  req.on('data', (chunk) => {
    body += chunk;
    if (body.length > 20_000) req.destroy();
  });
  req.on('end', () => {
    const data = Object.fromEntries(new URLSearchParams(body));
    if (data['bot-field']) return sendJson(res, 200, { ok: true }); // honeypot: silently drop spam
    const { errors, clean } = validate(data);
    if (Object.keys(errors).length) return sendJson(res, 422, { ok: false, errors });
    saveContact({ id: Date.now(), ...clean, submittedAt: new Date().toISOString() });
    sendJson(res, 200, { ok: true, message: 'Thank you! Our team will contact you shortly.' });
  });
}

function handleApi(req, res) {

  if (req.method === 'GET' && req.url === '/api/contacts') {
    // Admin view of submissions: allowed from this machine, or with the ADMIN_KEY header.
    const keyOk = ADMIN_KEY && req.headers['x-admin-key'] === ADMIN_KEY;
    if (!keyOk && !isLocal(req)) sendJson(res, 403, { ok: false, error: 'Forbidden' });
    else sendJson(res, 200, { ok: true, contacts: readContacts().reverse() });
    return true;
  }
  return false;
}

function serveStatic(req, res) {
  const urlPath = decodeURIComponent(req.url.split('?')[0]);
  let filePath = path.normalize(path.join(PUBLIC_DIR, urlPath === '/' ? 'index.html' : urlPath));
  if (!filePath.startsWith(PUBLIC_DIR)) {
    res.writeHead(403);
    return res.end('Forbidden');
  }
  if (fs.existsSync(filePath) && fs.statSync(filePath).isDirectory()) filePath = path.join(filePath, 'index.html');
  fs.readFile(filePath, (err, content) => {
    if (err) {
      res.writeHead(404, { 'Content-Type': MIME['.html'] });
      return res.end('<h1>404 — Page not found</h1><a href="/">Back to home</a>');
    }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(filePath)] || 'application/octet-stream' });
    res.end(content);
  });
}

http
  .createServer((req, res) => {
    if (req.method === 'POST' && req.url === '/') return handleContact(req, res);
    if (req.url.startsWith('/api/')) {
      if (!handleApi(req, res)) sendJson(res, 404, { ok: false, error: 'Not found' });
      return;
    }
    serveStatic(req, res);
  })
  .listen(PORT, () => console.log(`Zenvanta site running at http://localhost:${PORT}`));
