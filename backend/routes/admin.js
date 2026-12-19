const express = require('express');
const db = require('../db');
const { authRequired, requireRole } = require('../middleware/auth');
const { wrap, positiveNumber, text } = require('../utils');

const router = express.Router();
router.use(authRequired, requireRole('admin'));

// GET /api/admin/users   all farmers and buyers
router.get('/users', wrap(async (req, res) => {
  const [rows] = await db.query(
    `SELECT user_id, name, email, role, location, status, created_at
     FROM users WHERE role <> 'admin' ORDER BY created_at DESC`
  );
  res.json(rows);
}));

// PATCH /api/admin/users/:id/block   body (optional): { status: 'blocked' | 'active' }
// With no body it switches between active and blocked.
router.patch('/users/:id/block', wrap(async (req, res) => {
  const wanted = req.body && req.body.status;
  if (wanted !== undefined && wanted !== 'blocked' && wanted !== 'active') {
    return res.status(400).json({ message: "Status must be 'blocked' or 'active'" });
  }

  // "role <> 'admin'" protects admin accounts from being blocked
  const [result] = wanted
    ? await db.query("UPDATE users SET status = ? WHERE user_id = ? AND role <> 'admin'", [wanted, req.params.id])
    : await db.query(
        "UPDATE users SET status = IF(status = 'active', 'blocked', 'active') WHERE user_id = ? AND role <> 'admin'",
        [req.params.id]
      );
  if (result.affectedRows === 0) return res.status(404).json({ message: 'User not found' });

  const [rows] = await db.query('SELECT user_id, status FROM users WHERE user_id = ?', [req.params.id]);
  res.json({ user_id: rows[0].user_id, status: rows[0].status });
}));

// GET /api/admin/listings   every listing with the farmer name
router.get('/listings', wrap(async (req, res) => {
  const [rows] = await db.query(
    `SELECT l.listing_id, l.crop_name, l.category, l.quantity_kg, l.price_per_kg,
            l.location, l.status, u.name AS farmer_name
     FROM listings l JOIN users u ON u.user_id = l.farmer_id
     ORDER BY l.created_at DESC`
  );
  res.json(rows);
}));

// PATCH /api/admin/listings/:id/remove
router.patch('/listings/:id/remove', wrap(async (req, res) => {
  const [result] = await db.query(
    "UPDATE listings SET status = 'removed' WHERE listing_id = ? AND status <> 'removed'",
    [req.params.id]
  );
  if (result.affectedRows === 0) return res.status(404).json({ message: 'Listing not found' });
  res.json({ message: 'Listing removed' });
}));

// PUT /api/admin/prices/:crop   body: { price_per_kg }   adds or updates a market price
router.put('/prices/:crop', wrap(async (req, res) => {
  const crop = text(req.params.crop);
  const price = positiveNumber(req.body.price_per_kg);
  if (!crop) return res.status(400).json({ message: 'Crop name is required' });
  if (!price) return res.status(400).json({ message: 'Price must be a number above 0' });

  await db.query(
    `INSERT INTO market_prices (crop_name, price_per_kg, price_date, updated_by)
     VALUES (?, ?, CURDATE(), ?)
     ON DUPLICATE KEY UPDATE price_per_kg = VALUES(price_per_kg),
                             price_date = VALUES(price_date),
                             updated_by = VALUES(updated_by)`,
    [crop, price, req.user.id]
  );
  // Keep a record for the price chart (one row per crop per day)
  await db.query(
    `INSERT INTO price_history (crop_name, price_per_kg, price_date, changed_by, source)
     VALUES (?, ?, CURDATE(), ?, 'admin')
     ON DUPLICATE KEY UPDATE price_per_kg = VALUES(price_per_kg), changed_by = VALUES(changed_by), source = 'admin'`,
    [crop, price, req.user.id]
  );
  res.json({ message: 'Price saved' });
}));

// GET /api/admin/messages   contact form messages
router.get('/messages', wrap(async (req, res) => {
  const [rows] = await db.query(
    'SELECT message_id, name, email, message, is_read, created_at FROM contact_messages ORDER BY created_at DESC'
  );
  res.json(rows);
}));

// PATCH /api/admin/messages/:id/read
router.patch('/messages/:id/read', wrap(async (req, res) => {
  const [result] = await db.query('UPDATE contact_messages SET is_read = 1 WHERE message_id = ?', [req.params.id]);
  if (result.affectedRows === 0) return res.status(404).json({ message: 'Message not found' });
  res.json({ message: 'Marked as read' });
}));

module.exports = router;
