const express = require('express');
const db = require('../db');
const { wrap, text } = require('../utils');

const router = express.Router();

// GET /api/prices/crops   crops that have price data (used by the analysis graph)
router.get('/prices/crops', wrap(async (req, res) => {
  const [rows] = await db.query('SELECT DISTINCT crop_name FROM price_history ORDER BY crop_name');
  res.json(rows.map((r) => r.crop_name));
}));

// GET /api/prices/latest   newest price of every crop, from price_history (real data after import)
router.get('/prices/latest', wrap(async (req, res) => {
  const [rows] = await db.query(
    `SELECT h.crop_name, h.price_per_kg, DATE_FORMAT(h.price_date, '%Y-%m-%d') AS price_date
     FROM price_history h
     JOIN (SELECT crop_name, MAX(price_date) AS d FROM price_history GROUP BY crop_name) m
       ON m.crop_name = h.crop_name AND m.d = h.price_date
     ORDER BY h.crop_name`
  );
  res.json(rows);
}));

// GET /api/prices/analysis?crop=Wheat
// Monthly averages for 24 months plus summary numbers. Everything is measured back from the
// newest price we hold for that crop, so imported older data (for example a 2021 CSV) works too.
router.get('/prices/analysis', wrap(async (req, res) => {
  const crop = String(req.query.crop || '').trim();
  if (!crop) return res.status(400).json({ message: 'crop is required' });

  const [[anchorRow]] = await db.query(
    `SELECT DATE_FORMAT(MAX(price_date), '%Y-%m-%d') AS d FROM price_history WHERE crop_name = ?`, [crop]);
  const asOf = anchorRow && anchorRow.d;
  if (!asOf) return res.json({ crop, monthly: [], latest: null });

  const [monthly] = await db.query(
    `SELECT DATE_FORMAT(price_date, '%Y-%m') AS month, ROUND(AVG(price_per_kg), 2) AS price
     FROM price_history
     WHERE crop_name = ? AND price_date > DATE_SUB(?, INTERVAL 24 MONTH)
     GROUP BY month ORDER BY month`,
    [crop, asOf]
  );
  const [[latest]] = await db.query(
    `SELECT price_per_kg AS price, DATE_FORMAT(price_date, '%Y-%m-%d') AS date
     FROM price_history WHERE crop_name = ? AND price_date = ?`,
    [crop, asOf]
  );
  const [[recent]] = await db.query(
    `SELECT ROUND(AVG(price_per_kg), 2) AS avg30 FROM price_history
     WHERE crop_name = ? AND price_date > DATE_SUB(?, INTERVAL 30 DAY)`,
    [crop, asOf]
  );
  const [[before]] = await db.query(
    `SELECT ROUND(AVG(price_per_kg), 2) AS avg30_last_year FROM price_history
     WHERE crop_name = ? AND price_date > DATE_SUB(?, INTERVAL 395 DAY) AND price_date <= DATE_SUB(?, INTERVAL 365 DAY)`,
    [crop, asOf, asOf]
  );
  const [[range]] = await db.query(
    `SELECT MAX(price_per_kg) AS high12, MIN(price_per_kg) AS low12,
            SUM(source = 'sample') AS sample_rows
     FROM price_history WHERE crop_name = ? AND price_date > DATE_SUB(?, INTERVAL 365 DAY)`,
    [crop, asOf]
  );
  res.json({
    crop,
    as_of: asOf,
    monthly,
    latest: latest || null,
    avg30: recent.avg30,
    avg30_last_year: before.avg30_last_year,
    high12: range.high12,
    low12: range.low12,
    is_sample: Number(range.sample_rows) > 0,
  });
}));

// POST /api/contact   body: { name, email, message }
router.post('/contact', wrap(async (req, res) => {
  const name = text(req.body.name);
  const email = text(req.body.email);
  const message = text(req.body.message);

  if (!name || !email || !message) {
    return res.status(400).json({ message: 'Name, email and message are required' });
  }
  if (!/^\S+@\S+\.\S+$/.test(email)) {
    return res.status(400).json({ message: 'Enter a valid email' });
  }
  await db.query('INSERT INTO contact_messages (name, email, message) VALUES (?, ?, ?)', [name, email, message]);
  res.status(201).json({ message: 'Message sent' });
}));

module.exports = router;
