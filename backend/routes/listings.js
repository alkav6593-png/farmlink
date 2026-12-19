const express = require('express');
const db = require('../db');
const { authRequired, requireRole } = require('../middleware/auth');
const { wrap, positiveInt, positiveNumber, text, CATEGORIES } = require('../utils');

const publicRouter = express.Router();

publicRouter.get('/', wrap(async (req, res) => {
  const where = ["l.status = 'available'", 'l.quantity_kg > 0', "u.status = 'active'"];
  const params = [];

  if (req.query.category && req.query.category !== 'All') {
    where.push('l.category = ?');
    params.push(req.query.category);
  }
  if (req.query.search) {
    where.push('l.crop_name LIKE ?');
    params.push(`%${req.query.search}%`);
  }

  const [rows] = await db.query(
    `SELECT l.listing_id, l.crop_name, l.category, l.quantity_kg, l.price_per_kg,
            l.location, u.name AS farmer_name
     FROM listings l JOIN users u ON u.user_id = l.farmer_id
     WHERE ${where.join(' AND ')}
     ORDER BY l.created_at DESC`,
    params
  );
  res.json(rows);
}));

const farmerRouter = express.Router();
farmerRouter.use(authRequired, requireRole('farmer'));

function readCrop(body) {
  const crop_name = text(body.crop_name);
  const category = body.category;
  const quantity_kg = positiveInt(body.quantity_kg);
  const price_per_kg = positiveNumber(body.price_per_kg);
  const location = text(body.location) || null;

  if (!crop_name) return { error: 'Crop name is required' };
  if (!CATEGORIES.includes(category)) return { error: 'Category must be one of: ' + CATEGORIES.join(', ') };
  if (!quantity_kg) return { error: 'Quantity must be a whole number above 0' };
  if (!price_per_kg) return { error: 'Price must be a number above 0' };
  return { data: { crop_name, category, quantity_kg, price_per_kg, location } };
}

farmerRouter.get('/', wrap(async (req, res) => {
  const [rows] = await db.query(
    `SELECT listing_id, crop_name, category, quantity_kg, price_per_kg, location, status, created_at
     FROM listings WHERE farmer_id = ? AND status <> 'removed'
     ORDER BY created_at DESC`,
    [req.user.id]
  );
  res.json(rows);
}));

farmerRouter.post('/', wrap(async (req, res) => {
  const { error, data } = readCrop(req.body);
  if (error) return res.status(400).json({ message: error });

  let location = data.location;
  if (!location) {
    const [u] = await db.query('SELECT location FROM users WHERE user_id = ?', [req.user.id]);
    location = u[0] ? u[0].location : null;
  }

  const [result] = await db.query(
    `INSERT INTO listings (farmer_id, crop_name, category, quantity_kg, price_per_kg, location)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [req.user.id, data.crop_name, data.category, data.quantity_kg, data.price_per_kg, location]
  );
  res.status(201).json({ listing_id: result.insertId, message: 'Crop added' });
}));

farmerRouter.put('/:id', wrap(async (req, res) => {
  const { error, data } = readCrop(req.body);
  if (error) return res.status(400).json({ message: error });

  const [result] = await db.query(
    `UPDATE listings
     SET crop_name = ?, category = ?, quantity_kg = ?, price_per_kg = ?,
         location = COALESCE(?, location),
         status = IF(? > 0, 'available', status)
     WHERE listing_id = ? AND farmer_id = ? AND status <> 'removed'`,
    [data.crop_name, data.category, data.quantity_kg, data.price_per_kg, data.location,
     data.quantity_kg, req.params.id, req.user.id]
  );
  if (result.affectedRows === 0) return res.status(404).json({ message: 'Crop not found' });
  res.json({ message: 'Crop updated' });
}));

farmerRouter.delete('/:id', wrap(async (req, res) => {
  const [result] = await db.query(
    "UPDATE listings SET status = 'removed' WHERE listing_id = ? AND farmer_id = ? AND status <> 'removed'",
    [req.params.id, req.user.id]
  );
  if (result.affectedRows === 0) return res.status(404).json({ message: 'Crop not found' });
  res.json({ message: 'Crop removed' });
}));

module.exports = { publicRouter, farmerRouter };
