const fs = require('fs');
const mysql = require('mysql2/promise');

(async () => {
  const conn = await mysql.createConnection({
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    ssl: process.env.DB_SSL === 'true' ? { minVersion: 'TLSv1.2', rejectUnauthorized: true } : undefined,
    multipleStatements: true,
  });
  await conn.query(fs.readFileSync(__dirname + '/../schema.sql', 'utf8'));
  const [tables] = await conn.query('SHOW TABLES FROM farmlink');
  console.log('Done. Tables:', tables.map((t) => Object.values(t)[0]).join(', '));
  await conn.end();
})().catch((e) => { console.error('FAILED:', e.message); process.exit(1); });