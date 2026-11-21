const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../db');
const { authRequired } = require('../middleware/auth');
const { wrap, text } = require('../utils');

const router = express.Router();

const makeToken = (user) =>
  jwt.sign({ id: user.user_id, role: user.role }, process.env.JWT_SECRET, { expiresIn: '7d' });

const publicUser = (user) => ({
  id: user.user_id,
  name: user.name,
  email: user.email,
  role: user.role,
});

// POST /api/auth/register   body: { name, email, password, role, location }
router.post('/register', wrap(async (req, res) => {
  const name = text(req.body.name);
  const email = text(req.body.email).toLowerCase();
  const password = typeof req.body.password === 'string' ? req.body.password : '';
  const role = req.body.role;
  const location = text(req.body.location) || null;

  if (!name || !email || !password) {
    return res.status(400).json({ message: 'Name, email and password are required' });
  }
  if (!/^\S+@\S+\.\S+$/.test(email)) {
    return res.status(400).json({ message: 'Enter a valid email' });
  }
  if (password.length < 6) {
    return res.status(400).json({ message: 'Password must be at least 6 characters' });
  }
  // Nobody can register as admin from the website
  if (role !== 'farmer' && role !== 'buyer') {
    return res.status(400).json({ message: 'Role must be farmer or buyer' });
  }

  const hash = await bcrypt.hash(password, 10);
  try {
    const [result] = await db.query(
      'INSERT INTO users (name, email, password_hash, role, location) VALUES (?, ?, ?, ?, ?)',
      [name, email, hash, role, location]
    );
    const user = { user_id: result.insertId, name, email, role };
    res.status(201).json({ token: makeToken(user), user: publicUser(user) });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ message: 'This email is already registered' });
    }
    throw err;
  }
}));

// POST /api/auth/login   body: { email, password }
router.post('/login', wrap(async (req, res) => {
  const email = text(req.body.email).toLowerCase();
  const password = typeof req.body.password === 'string' ? req.body.password : '';
  if (!email || !password) {
    return res.status(400).json({ message: 'Email and password are required' });
  }

  const [rows] = await db.query('SELECT * FROM users WHERE email = ?', [email]);
  const user = rows[0];
  const ok = user && (await bcrypt.compare(password, user.password_hash));
  if (!ok) return res.status(401).json({ message: 'Wrong email or password' });
  if (user.status === 'blocked') return res.status(403).json({ message: 'Your account is blocked' });

  res.json({ token: makeToken(user), user: publicUser(user) });
}));

// GET /api/auth/me   (needs token) returns the logged-in user
router.get('/me', authRequired, (req, res) => {
  res.json({ user: req.user });
});

module.exports = router;
