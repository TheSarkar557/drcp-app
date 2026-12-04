require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const db = require('./config/db');

const app = express();

app.use(cors());
app.use(express.json());

// ---- Staff guard: only logged-in staff may change statuses or publish alerts ----
app.use((req, res, next) => {
  const staffOnly =
    (req.method === 'PATCH' && /^\/api\/(reports|help-requests)\/[^/]+\/status$/.test(req.path)) ||
    (req.method === 'POST' && req.path === '/api/alerts') ||
    (req.method === 'PATCH' && /^\/api\/users\/\d+\/active$/.test(req.path));
  if (!staffOnly) return next();

  const token = (req.headers.authorization || '').replace('Bearer ', '');
  try {
    const user = require('jsonwebtoken').verify(token, process.env.JWT_SECRET);
    if (!/admin|coordinator/i.test(user.role)) {
      return res.status(403).json({ error: 'Staff only.' });
    }
    req.user = user;
    next();
  } catch (err) {
    res.status(401).json({ error: 'Please log in.' });
  }
});
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));
app.use(express.static(path.join(__dirname, 'public')));

app.get('/api/health', async (req, res) => {
  try {
    const [rows] = await db.query('SELECT 1 AS ok');
    res.json({ server: 'running', database: rows[0].ok === 1 ? 'connected' : 'error' });
  } catch (err) {
    res.status(500).json({ server: 'running', database: 'failed', error: err.message });
  }
});

// ---- Data routes: read from the database ----
const list = (url, sql, fix = (r) => r) =>
  app.get(url, async (req, res) => {
    try {
      const [rows] = await db.query(sql);
      res.json(rows.map(fix));
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

list('/api/users', 'SELECT id, name, role, active FROM users ORDER BY id',
  (r) => ({ ...r, active: r.active === 1 }));
list('/api/reports', 'SELECT id, type, loc, sev, st FROM reports ORDER BY id');
list('/api/help-requests', 'SELECT id, needs, loc, urg, st FROM help_requests ORDER BY id');
list('/api/campaigns', 'SELECT id, name, goal, raised, description AS `desc` FROM campaigns ORDER BY id');
list('/api/donations', 'SELECT ref, campaign, amount, method FROM donations ORDER BY ref');
list('/api/alerts', 'SELECT text, area, time_label AS `time`, urgent FROM alerts ORDER BY id',
  (r) => ({ ...r, urgent: r.urgent === 1 }));
list('/api/activities', 'SELECT id, name, loc, when_text AS `when`, skill FROM activities ORDER BY id');
// ---- Save routes: write to the database ----
const nextNumber = async (table, col, base) => {
  const [[row]] = await db.query(
    `SELECT MAX(CAST(SUBSTRING(${col}, 4) AS UNSIGNED)) AS n FROM ${table}`);
  return Math.max(base, row.n || 0) + 1;
};
const fail = (res, err) => res.status(500).json({ error: err.message });

app.post('/api/reports', async (req, res) => {
  try {
    const { type, loc, sev } = req.body;
    const description = String(req.body.description || '').trim().slice(0, 2000);
    if (!type || !loc || !sev) return res.status(400).json({ error: 'Missing fields' });
    const id = 'DR-' + (await nextNumber('reports', 'id', 1000));
    await db.query('INSERT INTO reports (id, type, loc, sev, description, st) VALUES (?,?,?,?,?,0)', [id, type, loc, sev, description]);    res.json({ id, type, loc, sev, st: 0 });
  } catch (err) { fail(res, err); }
});

app.post('/api/help-requests', async (req, res) => {
  try {
    const { needs, loc, urg } = req.body;
    if (!needs || !loc || !urg) return res.status(400).json({ error: 'Missing fields' });
    const id = 'HR-' + (await nextNumber('help_requests', 'id', 2000));
    await db.query('INSERT INTO help_requests (id, needs, loc, urg, st) VALUES (?,?,?,?,0)', [id, needs, loc, urg]);
    res.json({ id, needs, loc, urg, st: 0 });
  } catch (err) { fail(res, err); }
});

app.post('/api/donations', async (req, res) => {
  const conn = await db.getConnection();
  try {
    const { campaignId, method } = req.body;
    const amount = Number(req.body.amount);
    if (!campaignId || !method || !Number.isInteger(amount) || amount < 100) {
      return res.status(400).json({ error: 'Invalid donation' });
    }
    await conn.beginTransaction();
    const [[camp]] = await conn.query('SELECT name FROM campaigns WHERE id = ?', [campaignId]);
    if (!camp) { await conn.rollback(); return res.status(404).json({ error: 'Campaign not found' }); }
    const [[row]] = await conn.query('SELECT MAX(CAST(SUBSTRING(ref, 4) AS UNSIGNED)) AS n FROM donations');
    const ref = 'TX-' + (Math.max(7000, row.n || 0) + 1);
    await conn.query('UPDATE campaigns SET raised = raised + ? WHERE id = ?', [amount, campaignId]);
    await conn.query('INSERT INTO donations (ref, campaign, amount, method) VALUES (?,?,?,?)',
      [ref, camp.name, amount, method]);
    await conn.commit();
    res.json({ ref, campaign: camp.name, amount, method });
  } catch (err) {
    await conn.rollback();
    fail(res, err);
  } finally {
    conn.release();
  }
});

const setStatus = (url, table) =>
  app.patch(url, async (req, res) => {
    try {
      const st = Number(req.body.st);
      if (![0, 1, 2, 3].includes(st)) return res.status(400).json({ error: 'Invalid status' });
      await db.query(`UPDATE ${table} SET st = ? WHERE id = ?`, [st, req.params.id]);
      res.json({ id: req.params.id, st });
    } catch (err) { fail(res, err); }
  });
setStatus('/api/reports/:id/status', 'reports');
setStatus('/api/help-requests/:id/status', 'help_requests');

app.post('/api/alerts', async (req, res) => {
  try {
    const { text, area } = req.body;
    if (!text || !area) return res.status(400).json({ error: 'Missing fields' });
    await db.query('INSERT INTO alerts (text, area, time_label, urgent) VALUES (?,?,?,1)', [text, area, 'Just now']);
    res.json({ text, area, time: 'Just now', urgent: true });
  } catch (err) { fail(res, err); }
});
// ---- Account routes: register and login ----
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const makeToken = (u) =>
  jwt.sign({ id: u.id, name: u.name, role: u.role }, process.env.JWT_SECRET, { expiresIn: '2h' });

const emailOk = (e) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e);

app.post('/api/register', async (req, res) => {
  try {
    const name = (req.body.name || '').trim();
    const email = (req.body.email || '').trim().toLowerCase();
    const password = req.body.password || '';
    const role = (req.body.role || '').trim();

    if (name.length < 2) return res.status(400).json({ error: 'Enter your full name.' });
    if (!emailOk(email)) return res.status(400).json({ error: 'Enter a valid email address.' });
    if (password.length < 8) return res.status(400).json({ error: 'Password must be at least 8 characters.' });
    if (!role) return res.status(400).json({ error: 'Choose a role.' });
    if (/admin|coordinator/i.test(role)) {
      return res.status(403).json({ error: 'Staff accounts are created by an administrator.' });
    }

    const [exists] = await db.query('SELECT id FROM users WHERE email = ?', [email]);
    if (exists.length) return res.status(409).json({ error: 'This email is already registered.' });

    const hash = await bcrypt.hash(password, 10);
    const [result] = await db.query(
      'INSERT INTO users (name, email, password_hash, role, active) VALUES (?,?,?,?,1)',
      [name, email, hash, role]);
    const user = { id: result.insertId, name, role };
    res.json({ token: makeToken(user), user });
  } catch (err) { fail(res, err); }
});

app.post('/api/login', async (req, res) => {
  try {
    const email = (req.body.email || '').trim().toLowerCase();
    const password = req.body.password || '';
    if (!emailOk(email) || !password) {
      return res.status(400).json({ error: 'Enter your email and password.' });
    }

    const [rows] = await db.query('SELECT * FROM users WHERE email = ?', [email]);
    const u = rows[0];
    const good = u && u.password_hash && (await bcrypt.compare(password, u.password_hash));
    if (!good) return res.status(401).json({ error: 'Wrong email or password.' });
    if (!u.active) return res.status(403).json({ error: 'This account is suspended.' });

    const user = { id: u.id, name: u.name, role: u.role };
    res.json({ token: makeToken(user), user });
  } catch (err) { fail(res, err); }
});
app.patch('/api/users/:id/active', async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (id === req.user.id) return res.status(400).json({ error: 'You cannot suspend your own account.' });
    const active = req.body.active ? 1 : 0;
    const [r] = await db.query('UPDATE users SET active = ? WHERE id = ?', [active, id]);
    if (!r.affectedRows) return res.status(404).json({ error: 'User not found' });
    res.json({ id, active: !!active });
  } catch (err) { fail(res, err); }
});
// ---- Volunteer routes: need a logged-in user ----
const requireLogin = (req, res, next) => {
  const token = (req.headers.authorization || '').replace('Bearer ', '');
  try {
    req.user = require('jsonwebtoken').verify(token, process.env.JWT_SECRET);
    next();
  } catch (err) {
    res.status(401).json({ error: 'Please log in.' });
  }
};

app.get('/api/my-joins', requireLogin, async (req, res) => {
  try {
    const [rows] = await db.query('SELECT activity_id FROM user_activities WHERE user_id = ?', [req.user.id]);
    res.json(rows.map((r) => r.activity_id));
  } catch (err) { fail(res, err); }
});

app.post('/api/activities/:id/join', requireLogin, async (req, res) => {
  try {
    const [[act]] = await db.query('SELECT id FROM activities WHERE id = ?', [req.params.id]);
    if (!act) return res.status(404).json({ error: 'Activity not found' });
    if (req.body.join) {
      await db.query('INSERT IGNORE INTO user_activities (user_id, activity_id) VALUES (?,?)', [req.user.id, act.id]);
    } else {
      await db.query('DELETE FROM user_activities WHERE user_id = ? AND activity_id = ?', [req.user.id, act.id]);
    }
    res.json({ id: act.id, joined: !!req.body.join });
  } catch (err) { fail(res, err); }
});

app.post('/api/my-skills', requireLogin, async (req, res) => {
  try {
    const skills = Array.isArray(req.body.skills) ? req.body.skills.map(String).join(', ').slice(0, 250) : '';
    if (!skills) return res.status(400).json({ error: 'Choose at least one skill.' });
    await db.query('UPDATE users SET skills = ? WHERE id = ?', [skills, req.user.id]);
    res.json({ skills });
  } catch (err) { fail(res, err); }
});
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`DRCP running at http://localhost:${PORT}`));