// Creates (or resets) the administrator account.
// Usage:  node scripts/createAdmin.js "Admin" admin@farmlink.com Admin@123
require('dotenv').config();
const bcrypt = require('bcryptjs');
const db = require('../db');

const [name = 'Administrator', email = 'admin@farmlink.com', password = 'Admin@123'] = process.argv.slice(2);

(async () => {
  try {
    const hash = await bcrypt.hash(password, 10);
    await db.query(
      `INSERT INTO users (name, email, password_hash, role)
       VALUES (?, ?, ?, 'admin')
       ON DUPLICATE KEY UPDATE name = VALUES(name), password_hash = VALUES(password_hash),
                               role = 'admin', status = 'active'`,
      [name, email.toLowerCase(), hash]
    );
    console.log(`Admin ready.  Email: ${email.toLowerCase()}   Password: ${password}`);
  } catch (err) {
    console.error('Could not create admin:', err.message);
    process.exitCode = 1;
  } finally {
    await db.end();
  }
})();
