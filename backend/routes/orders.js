const express = require('express');
const db = require('../db');
const { authRequired, requireRole } = require('../middleware/auth');
const { wrap, positiveInt } = require('../utils');

// ---------- Buyer ----------
const buyerRouter = express.Router();
buyerRouter.use(authRequired, requireRole('buyer'));

// POST /api/orders   body: { listing_id, quantity_kg }
buyerRouter.post('/', wrap(async (req, res) => {
  const listingId = positiveInt(req.body.listing_id);
  const quantity = positiveInt(req.body.quantity_kg);
  if (!listingId) return res.status(400).json({ message: 'listing_id is required' });
  if (!quantity) return res.status(400).json({ message: 'Quantity must be a whole number above 0' });

  const [rows] = await db.query(
    "SELECT * FROM listings WHERE listing_id = ? AND status = 'available'",
    [listingId]
  );
  const listing = rows[0];
  if (!listing) return res.status(404).json({ message: 'This crop is not available' });
  if (quantity > listing.quantity_kg) {
    return res.status(400).json({ message: `Only ${listing.quantity_kg} kg available` });
  }

  // The price is saved with the order, so a later price change does not affect it
  const [result] = await db.query(
    'INSERT INTO orders (buyer_id, listing_id, quantity_kg, price_per_kg) VALUES (?, ?, ?, ?)',
    [req.user.id, listingId, quantity, listing.price_per_kg]
  );
  res.status(201).json({
    order_id: result.insertId,
    total: Number((quantity * listing.price_per_kg).toFixed(2)),
    message: 'Order placed',
  });
}));

// GET /api/orders/mine
buyerRouter.get('/mine', wrap(async (req, res) => {
  const [rows] = await db.query(
    `SELECT o.order_id, o.quantity_kg, o.price_per_kg,
            (o.quantity_kg * o.price_per_kg) AS total,
            o.order_status, o.created_at,
            l.crop_name, u.name AS farmer_name
     FROM orders o
     JOIN listings l ON l.listing_id = o.listing_id
     JOIN users u ON u.user_id = l.farmer_id
     WHERE o.buyer_id = ?
     ORDER BY o.created_at DESC`,
    [req.user.id]
  );
  res.json(rows);
}));

// PATCH /api/orders/:id/cancel   (only my own order, only while pending)
buyerRouter.patch('/:id/cancel', wrap(async (req, res) => {
  const [result] = await db.query(
    "UPDATE orders SET order_status = 'cancelled' WHERE order_id = ? AND buyer_id = ? AND order_status = 'pending'",
    [req.params.id, req.user.id]
  );
  if (result.affectedRows === 0) {
    return res.status(400).json({ message: 'Only your own pending orders can be cancelled' });
  }
  res.json({ message: 'Order cancelled' });
}));

// ---------- Farmer ----------
const farmerRouter = express.Router();
farmerRouter.use(authRequired, requireRole('farmer'));

// GET /api/farmer/orders   orders placed on my crops
farmerRouter.get('/', wrap(async (req, res) => {
  const [rows] = await db.query(
    `SELECT o.order_id, o.quantity_kg, o.price_per_kg,
            (o.quantity_kg * o.price_per_kg) AS total,
            o.order_status, o.created_at,
            l.crop_name, b.name AS buyer_name, b.email AS buyer_email
     FROM orders o
     JOIN listings l ON l.listing_id = o.listing_id
     JOIN users b ON b.user_id = o.buyer_id
     WHERE l.farmer_id = ?
     ORDER BY o.created_at DESC`,
    [req.user.id]
  );
  res.json(rows);
}));

// PATCH /api/farmer/orders/:id   body: { status: 'accepted' | 'rejected' }
farmerRouter.patch('/:id', wrap(async (req, res) => {
  const status = req.body.status;
  if (status !== 'accepted' && status !== 'rejected') {
    return res.status(400).json({ message: "Status must be 'accepted' or 'rejected'" });
  }

  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();

    // Lock the order and its crop so two accepts cannot sell the same stock twice
    const [rows] = await conn.query(
      `SELECT o.order_id, o.quantity_kg AS order_qty, o.order_status,
              l.listing_id, l.quantity_kg AS stock, l.status AS listing_status
       FROM orders o JOIN listings l ON l.listing_id = o.listing_id
       WHERE o.order_id = ? AND l.farmer_id = ?
       FOR UPDATE`,
      [req.params.id, req.user.id]
    );
    const order = rows[0];
    if (!order) {
      await conn.rollback();
      return res.status(404).json({ message: 'Order not found' });
    }
    if (order.order_status !== 'pending') {
      await conn.rollback();
      return res.status(400).json({ message: 'Only pending orders can be changed' });
    }

    if (status === 'accepted') {
      if (order.listing_status === 'removed') {
        await conn.rollback();
        return res.status(400).json({ message: 'This crop was removed' });
      }
      if (order.order_qty > order.stock) {
        await conn.rollback();
        return res.status(400).json({ message: `Only ${order.stock} kg left, you cannot accept this order` });
      }
      const left = order.stock - order.order_qty;
      await conn.query(
        'UPDATE listings SET quantity_kg = ?, status = ? WHERE listing_id = ?',
        [left, left === 0 ? 'sold' : order.listing_status, order.listing_id]
      );
    }

    await conn.query('UPDATE orders SET order_status = ? WHERE order_id = ?', [status, order.order_id]);
    await conn.commit();
    res.json({ message: `Order ${status}` });
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}));

module.exports = { buyerRouter, farmerRouter };
