const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');

async function main() {
  const conn = await mysql.createConnection({
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    ssl: process.env.DB_SSL === 'true' ? { minVersion: 'TLSv1.2', rejectUnauthorized: true } : undefined,
    multipleStatements: true,
  });
  await conn.query(`CREATE DATABASE IF NOT EXISTS \`${process.env.DB_NAME}\``);
  await conn.query(`USE \`${process.env.DB_NAME}\``);

  await conn.query(fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8'));
  console.log('Tables created.');

  const dump = fs.readFileSync(path.join(__dirname, 'drcp.sql'), 'utf8');
  const inserts = dump.match(/^INSERT INTO [\s\S]*?\);\s*$/gm) || [];
  for (const stmt of inserts) await conn.query(stmt);
  console.log('Done! Loaded', inserts.length, 'data blocks into', process.env.DB_NAME);

  await conn.end();
}

main().catch((err) => {
  console.error('Import failed:', err.message);
  process.exit(1);
});