const mysql = require('mysql2/promise');
require('dotenv').config();

// Local MySQL needs only host, user, password and database.
// Online databases (like TiDB Cloud) also need a port and a secure (SSL) connection:
// set DB_PORT and DB_SSL=true in the environment settings.
const pool = mysql.createPool({
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT) || 3306,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  ssl: process.env.DB_SSL === 'true' ? { minVersion: 'TLSv1.2', rejectUnauthorized: true } : undefined,
  waitForConnections: true,
  connectionLimit: 10,
});

module.exports = pool;
