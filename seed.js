const fs = require('fs');
const path = require('path');
const db = require('./config/db');

const read = (file) =>
  JSON.parse(
    fs.readFileSync(path.join(__dirname, 'public', 'data', file), 'utf8').replace(/^\uFEFF/, '')
  );

async function seed() {
  const tables = ['users', 'reports', 'help_requests', 'campaigns', 'donations', 'alerts', 'activities'];
  for (const t of tables) await db.query(`TRUNCATE TABLE ${t}`);

  for (const u of read('users.json')) {
    await db.query('INSERT INTO users (name, role, active) VALUES (?,?,?)',
      [u.name, u.role, u.active ? 1 : 0]);
  }
  for (const r of read('reports.json')) {
    await db.query('INSERT INTO reports (id, type, loc, sev, st) VALUES (?,?,?,?,?)',
      [r.id, r.type, r.loc, r.sev, r.st]);
  }
  for (const h of read('help-requests.json')) {
    await db.query('INSERT INTO help_requests (id, needs, loc, urg, st) VALUES (?,?,?,?,?)',
      [h.id, h.needs, h.loc, h.urg, h.st]);
  }
  for (const c of read('campaigns.json')) {
    await db.query('INSERT INTO campaigns (id, name, goal, raised, description) VALUES (?,?,?,?,?)',
      [c.id, c.name, c.goal, c.raised, c.desc]);
  }
  for (const d of read('donations.json')) {
    await db.query('INSERT INTO donations (ref, campaign, amount, method) VALUES (?,?,?,?)',
      [d.ref, d.campaign, d.amount, d.method]);
  }
  for (const a of read('alerts.json')) {
    await db.query('INSERT INTO alerts (text, area, time_label, urgent) VALUES (?,?,?,?)',
      [a.text, a.area, a.time, a.urgent ? 1 : 0]);
  }
  for (const a of read('activities.json')) {
    await db.query('INSERT INTO activities (id, name, loc, when_text, skill) VALUES (?,?,?,?,?)',
      [a.id, a.name, a.loc, a.when, a.skill]);
  }

  console.log('Done! Sample data loaded into the database.');
  process.exit(0);
}

seed().catch((err) => {
  console.error('Seed failed:', err.message);
  process.exit(1);
});