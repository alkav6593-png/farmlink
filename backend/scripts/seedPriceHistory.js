// Creates the price_history table and fills 2 years of SAMPLE prices, so the charts and the
// year-on-year comparison have something to draw. Everything it adds is marked 'sample'.
// Crops that already have real imported data are left alone. Safe to run again.
// Usage:  npm run history
require('dotenv').config();
const db = require('../db');

const DAYS = 730;

// Starting price (Rs per kg) used only to shape the SAMPLE curves
const BASE_PRICES = { Wheat: 24.5, Rice: 23.5, Soybean: 49, Chickpea: 56.5, Tomato: 17.5, Onion: 15 };

function seeded(text) {
  let h = 1779033703 ^ text.length;
  for (let i = 0; i < text.length; i++) {
    h = Math.imul(h ^ text.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  return () => {
    h = Math.imul(h ^ (h >>> 16), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
  };
}

(async () => {
  try {
    await db.query(`
      CREATE TABLE IF NOT EXISTS price_history (
        history_id INT AUTO_INCREMENT PRIMARY KEY,
        crop_name VARCHAR(100) NOT NULL,
        price_per_kg DECIMAL(10,2) NOT NULL,
        price_date DATE NOT NULL,
        changed_by INT NULL,
        source VARCHAR(10) NOT NULL DEFAULT 'sample',
        UNIQUE KEY one_price_per_day (crop_name, price_date),
        INDEX (crop_name, price_date)
      )`);

    const prices = Object.entries(BASE_PRICES).map(([crop_name, price_per_kg]) => ({ crop_name, price_per_kg }));
    for (const { crop_name, price_per_kg } of prices) {
      const [[{ real_rows }]] = await db.query(
        "SELECT COUNT(*) AS real_rows FROM price_history WHERE crop_name = ? AND source IN ('import', 'live')", [crop_name]);
      if (real_rows > 0) { console.log(`${crop_name}: has real data, skipped`); continue; }

      await db.query("DELETE FROM price_history WHERE crop_name = ? AND source = 'sample'", [crop_name]);

      const today = Number(price_per_kg);
      const rand = seeded(crop_name);
      const phase = rand() * Math.PI * 2;       // each crop peaks in a different season
      const yearTrend = 0.04 + rand() * 0.06;   // prices were a little lower a year ago
      const series = [];
      let noise = 0;
      for (let d = DAYS - 1; d >= 0; d--) {     // oldest day first
        noise = noise * 0.9 + (rand() - 0.5) * 0.03;
        const season = 0.12 * Math.sin((2 * Math.PI * (DAYS - d)) / 365 + phase);
        const trend = -yearTrend * (d / 365);
        series.push(1 + season + trend + noise);
      }
      const scale = today / series[series.length - 1];   // make today's value equal the starting price
      const rows = series.map((f, i) => [crop_name, Math.round(f * scale * 100) / 100, DAYS - 1 - i, 'sample']);

      for (let i = 0; i < rows.length; i += 200) {
        const chunk = rows.slice(i, i + 200);
        const marks = chunk.map(() => '(?, ?, DATE_SUB(CURDATE(), INTERVAL ? DAY), ?)').join(', ');
        await db.query(
          `INSERT IGNORE INTO price_history (crop_name, price_per_kg, price_date, source) VALUES ${marks}`,
          chunk.flat()
        );
      }
      console.log(`${crop_name}: ${rows.length} days of sample history added`);
    }
    console.log('\nDone. This is SAMPLE data. Import real prices with: npm run import -- yourfile.csv');
  } catch (err) {
    console.error('FAILED:', err.message);
    process.exitCode = 1;
  } finally {
    process.exit();
  }
})();
