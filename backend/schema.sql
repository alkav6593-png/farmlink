-- FarmLink database. Run this whole file in MySQL Workbench.
-- Safe to run again: it never deletes existing data.

CREATE DATABASE IF NOT EXISTS farmlink;
USE farmlink;

CREATE TABLE IF NOT EXISTS users (
  user_id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(150) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  role ENUM('farmer','buyer','admin') NOT NULL,
  location VARCHAR(100),
  status ENUM('active','blocked') NOT NULL DEFAULT 'active',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS listings (
  listing_id INT AUTO_INCREMENT PRIMARY KEY,
  farmer_id INT NOT NULL,
  crop_name VARCHAR(100) NOT NULL,
  category VARCHAR(50) NOT NULL,
  quantity_kg INT NOT NULL,
  price_per_kg DECIMAL(10,2) NOT NULL,
  location VARCHAR(100),
  status ENUM('available','sold','removed') NOT NULL DEFAULT 'available',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (farmer_id) REFERENCES users(user_id)
);

CREATE TABLE IF NOT EXISTS orders (
  order_id INT AUTO_INCREMENT PRIMARY KEY,
  buyer_id INT NOT NULL,
  listing_id INT NOT NULL,
  quantity_kg INT NOT NULL,
  price_per_kg DECIMAL(10,2) NOT NULL,
  order_status ENUM('pending','accepted','rejected','cancelled') NOT NULL DEFAULT 'pending',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (buyer_id) REFERENCES users(user_id),
  FOREIGN KEY (listing_id) REFERENCES listings(listing_id)
);

CREATE TABLE IF NOT EXISTS market_prices (
  price_id INT AUTO_INCREMENT PRIMARY KEY,
  crop_name VARCHAR(100) NOT NULL UNIQUE,
  price_per_kg DECIMAL(10,2) NOT NULL,
  price_date DATE NOT NULL,
  updated_by INT,
  FOREIGN KEY (updated_by) REFERENCES users(user_id)
);

INSERT IGNORE INTO market_prices (crop_name, price_per_kg, price_date) VALUES
  ('Wheat', 24.50, CURDATE()),
  ('Rice', 23.50, CURDATE()),
  ('Soybean', 49.00, CURDATE()),
  ('Chickpea', 56.50, CURDATE()),
  ('Tomato', 17.50, CURDATE()),
  ('Onion', 15.00, CURDATE());

CREATE TABLE IF NOT EXISTS contact_messages (
  message_id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(150) NOT NULL,
  message TEXT NOT NULL,
  is_read TINYINT(1) NOT NULL DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Price history: one price per crop per day, used for the price chart
CREATE TABLE IF NOT EXISTS price_history (
  history_id INT AUTO_INCREMENT PRIMARY KEY,
  crop_name VARCHAR(100) NOT NULL,
  price_per_kg DECIMAL(10,2) NOT NULL,
  price_date DATE NOT NULL,
  changed_by INT NULL,
  source VARCHAR(10) NOT NULL DEFAULT 'sample',
  UNIQUE KEY one_price_per_day (crop_name, price_date),
  INDEX (crop_name, price_date)
);
