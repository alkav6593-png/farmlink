const jwt = require('jsonwebtoken');
const db = require('../db');

// Checks the login token and loads the user. Use it on every protected route.
async function authRequired(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return res.status(401).json({ message: 'Please log in first' });

  let payload;
  try {
    payload = jwt.verify(token, process.env.JWT_SECRET);
  } catch {
    return res.status(401).json({ message: 'Login expired. Please log in again' });
  }

  try {
    const [rows] = await db.query(
      'SELECT user_id, name, email, role, status FROM users WHERE user_id = ?',
      [payload.id]
    );
    const user = rows[0];
    if (!user) return res.status(401).json({ message: 'Account not found' });
    if (user.status === 'blocked') return res.status(403).json({ message: 'Your account is blocked' });

    req.user = { id: user.user_id, name: user.name, email: user.email, role: user.role };
    next();
  } catch (err) {
    next(err);
  }
}

// Allows only the listed roles, for example requireRole('farmer')
function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({ message: 'You are not allowed to do this' });
    }
    next();
  };
}

module.exports = { authRequired, requireRole };
