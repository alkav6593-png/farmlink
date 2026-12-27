require('dotenv').config();
const express = require('express');
const cors = require('cors');
const db = require('./db');

const authRoutes = require('./routes/auth');
const publicRoutes = require('./routes/public');
const adminRoutes = require('./routes/admin');
const { publicRouter: listingsPublic, farmerRouter: listingsFarmer } = require('./routes/listings');
const { buyerRouter: ordersBuyer, farmerRouter: ordersFarmer } = require('./routes/orders');

if (!process.env.JWT_SECRET) {
  console.error('JWT_SECRET is missing. Create the .env file (copy .env.example) and set it.');
  process.exit(1);
}

const app = express();
app.use(cors());          // lets the React site call this server
app.use(express.json());  // lets the server read JSON sent by React

// Test route: checks that the server and database both work
app.get('/api/health', async (req, res) => {
  try {
    const [rows] = await db.query('SELECT COUNT(*) AS users FROM users');
    res.json({ status: 'ok', database: 'connected', users: rows[0].users });
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ status: 'error', message: err.message });
  }
});

app.use('/api/auth', authRoutes);
app.use('/api', publicRoutes);                         // /api/prices, /api/contact
app.use('/api/listings', listingsPublic);              // public crop list
app.use('/api/farmer/listings', listingsFarmer);       // farmer: my crops
app.use('/api/orders', ordersBuyer);                   // buyer: my orders
app.use('/api/farmer/orders', ordersFarmer);           // farmer: orders on my crops
app.use('/api/admin', adminRoutes);                    // admin only

// Unknown address
app.use((req, res) => res.status(404).json({ message: `Cannot ${req.method} ${req.originalUrl}` }));

// Any unexpected error ends up here
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ message: 'Something went wrong on the server' });
});

// Make sure the price history table exists (older databases do not have it yet)
require('./db')
  .query(`CREATE TABLE IF NOT EXISTS price_history (
    history_id INT AUTO_INCREMENT PRIMARY KEY,
    crop_name VARCHAR(100) NOT NULL,
    price_per_kg DECIMAL(10,2) NOT NULL,
    price_date DATE NOT NULL,
    changed_by INT NULL,
    source VARCHAR(10) NOT NULL DEFAULT 'sample',
    UNIQUE KEY one_price_per_day (crop_name, price_date),
    INDEX (crop_name, price_date)
  )`)
  .catch((err) => console.error('Could not create price_history:', err.message));

const PORT = process.env.PORT || 5000;
if (require.main === module) {
  app.listen(PORT, () => console.log(`API running on http://localhost:${PORT}`));
}

module.exports = app;
