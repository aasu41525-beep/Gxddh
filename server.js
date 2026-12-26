// guirec license server
// Har route ka kaam neeche comment mein hindi mein likha hai.
// Database: ek simple JSON file (data/licenses.json) - koi native/compile wali library nahi,
// isliye Render jaisi free services pe build fail nahi hota.

const express = require('express');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const app = express();
app.use(express.json());

// ---------------------------------------------------------------- setup
const DATA_DIR = path.join(__dirname, 'data');
if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });

const DB_FILE = path.join(DATA_DIR, 'licenses.json');

function loadDb() {
  try { return JSON.parse(fs.readFileSync(DB_FILE, 'utf8')); }
  catch (e) { return { keys: {} }; }
}
function saveDb(db) {
  fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2));
}

// Admin wale kaam (key banana, block karna) sirf tumhare paas wale secret token se honge.
// Yeh token tum khud set karoge server pe (environment variable ADMIN_TOKEN).
const ADMIN_TOKEN = process.env.ADMIN_TOKEN || 'change-me-now';

function requireAdmin(req, res, next) {
  if (req.get('x-admin-token') !== ADMIN_TOKEN) return res.status(401).json({ ok: false, error: 'bad admin token' });
  next();
}

// Encrypted payload (asli mod ka content) yahan se serve hoga. Ek simple file: data/payload.enc
const PAYLOAD_PATH = path.join(DATA_DIR, 'payload.enc');

// ---------------------------------------------------------------- helpers
function randomKey() {
  // jaise GRC-9F2K-11QZ-PX3M
  const part = () => crypto.randomBytes(2).toString('hex').toUpperCase();
  return `GRC-${part()}-${part()}-${part()}`;
}

// ---------------------------------------------------------------- buyer-facing routes

// Mod yahan key + device fingerprint bhejta hai. Pehli baar: key us device se bandh jaati hai.
// Agli baar usi device se: dubara ok milta hai (file bhi mil sakti hai).
// Kisi aur device se agar pehle se bandhi hui key try hui: reject.
app.post('/activate', (req, res) => {
  const { key, fingerprint } = req.body || {};
  if (!key || !fingerprint) return res.status(400).json({ ok: false, error: 'key and fingerprint required' });

  const db = loadDb();
  const row = db.keys[key];
  if (!row) return res.status(404).json({ ok: false, error: 'invalid key' });
  if (row.blocked) return res.status(403).json({ ok: false, error: 'blocked' });

  if (row.status === 'unused') {
    row.status = 'used';
    row.device_fp = fingerprint;
    row.activated_at = Date.now();
    saveDb(db);
  } else if (row.device_fp !== fingerprint) {
    // yehi wo jagah hai jo copy-paste resale rokti hai: key already kisi aur device ki hai
    return res.status(403).json({ ok: false, error: 'key already used on another device' });
  }
  // yahan tak pahunche = valid + is device ka hi hai

  let payload = null;
  if (fs.existsSync(PAYLOAD_PATH)) payload = fs.readFileSync(PAYLOAD_PATH).toString('base64');
  res.json({ ok: true, payload });
});

// Mod kabhi kabhar (periodic) yeh call karke check kar sakta hai "main abhi bhi valid hoon?"
// Block karne ka asar yahan se dikhta hai.
app.post('/check', (req, res) => {
  const { key, fingerprint } = req.body || {};
  if (!key || !fingerprint) return res.status(400).json({ ok: false, error: 'key and fingerprint required' });
  const db = loadDb();
  const row = db.keys[key];
  if (!row) return res.status(404).json({ ok: false, error: 'invalid key' });
  if (row.blocked) return res.status(403).json({ ok: false, error: 'blocked' });
  if (row.device_fp !== fingerprint) return res.status(403).json({ ok: false, error: 'wrong device' });
  res.json({ ok: true });
});

// ---------------------------------------------------------------- admin routes (sirf tumhare liye)

// Naya buyer: ek nayi key banao. note mein buyer ka naam/order likh sakte ho (optional).
app.post('/admin/generate', requireAdmin, (req, res) => {
  const { note } = req.body || {};
  const db = loadDb();
  const key = randomKey();
  db.keys[key] = { status: 'unused', device_fp: null, blocked: false, created_at: Date.now(), activated_at: null, note: note || null };
  saveDb(db);
  res.json({ ok: true, key });
});

// Kisi key ko block karna (resale/suspicious lagne par)
app.post('/admin/block', requireAdmin, (req, res) => {
  const { key } = req.body || {};
  const db = loadDb();
  if (!db.keys[key]) return res.json({ ok: false });
  db.keys[key].blocked = true;
  saveDb(db);
  res.json({ ok: true });
});

app.post('/admin/unblock', requireAdmin, (req, res) => {
  const { key } = req.body || {};
  const db = loadDb();
  if (!db.keys[key]) return res.json({ ok: false });
  db.keys[key].blocked = false;
  saveDb(db);
  res.json({ ok: true });
});

// Saari keys dekhna (kaun active hai, kaun blocked, kis device pe)
app.get('/admin/list', requireAdmin, (req, res) => {
  const db = loadDb();
  const rows = Object.entries(db.keys)
    .map(([key, v]) => ({ key, ...v }))
    .sort((a, b) => b.created_at - a.created_at);
  res.json({ ok: true, rows });
});

app.get('/', (req, res) => res.send('guirec license server running'));

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`listening on ${PORT}`));
