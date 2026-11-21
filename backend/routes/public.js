const express = require('express');
const db = require('../db');
const { wrap, text } = require('../utils');

const router = express.Router();

// GET /api/prices   market prices, visible to everyone
router.get('/prices', wrap(async (req, res) => {
  const [rows] = await db.query(
    'SELECT crop_name, price_per_kg, price_date FROM market_prices ORDER BY crop_name'
  );
  res.json(rows);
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
