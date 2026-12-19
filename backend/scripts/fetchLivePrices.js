// Pulls today's mandi prices from the government open data API (data.gov.in) and saves them
// as the current market price and as today's point on the chart.
// Needs a free API key from data.gov.in (see MARKET-DATA-GUIDE.txt) in backend/.env:
//   DATA_GOV_API_KEY=your_key
//   LIVE_STATE=Madhya Pradesh        (optional, one state only)
// Usage:  npm run live      (run it once a day, or whenever you want fresh prices)
require('dotenv').config();
const db = require('../db');
const { CROPS } = require('../lib/crops');

const KEY = process.env.DATA_GOV_API_KEY;
const STATE = process.env.LIVE_STATE || '';
const RESOURCE = '9ef84268-d588-465a-a308-a864a43d0070';   // Current daily price of commodities, mandi

const toIso = (d) => { const m = String(d).match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/); return m ? `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}` : null; };

(async () => {
  if (!KEY) { console.log('Add DATA_GOV_API_KEY=... to backend/.env first (free key from data.gov.in).'); process.exit(1); }
  try {
    for (const crop of CROPS) {
      let url = `https://api.data.gov.in/resource/${RESOURCE}?api-key=${encodeURIComponent(KEY)}&format=json&limit=500` +
        `&filters[commodity]=${encodeURIComponent(crop.apiName)}`;
      if (STATE) url += `&filters[state]=${encodeURIComponent(STATE)}`;
      const res = await fetch(url);
      if (!res.ok) { console.log(`${crop.name}: API answered ${res.status}`); continue; }
      const data = await res.json();
      const records = (data.records || []).filter((r) => parseFloat(r.modal_price) > 0);
      if (!records.length) { console.log(`${crop.name}: no prices returned${STATE ? ' for ' + STATE : ''}`); continue; }

      const latest = records.map((r) => toIso(r.arrival_date)).filter(Boolean).sort().pop();
      const day = records.filter((r) => toIso(r.arrival_date) === latest);
      const perKg = day.reduce((s, r) => s + parseFloat(r.modal_price), 0) / day.length / 100;
      const price = Math.round(perKg * 100) / 100;

      await db.query(
        `INSERT INTO price_history (crop_name, price_per_kg, price_date, source) VALUES (?, ?, ?, 'live')
         ON DUPLICATE KEY UPDATE price_per_kg = VALUES(price_per_kg), source = 'live'`,
        [crop.name, price, latest]
      );
      await db.query(
        `INSERT INTO market_prices (crop_name, price_per_kg, price_date) VALUES (?, ?, ?)
         ON DUPLICATE KEY UPDATE price_per_kg = VALUES(price_per_kg), price_date = VALUES(price_date)`,
        [crop.name, price, latest]
      );
      console.log(`${crop.name}: Rs ${price.toFixed(2)} per kg on ${latest} (average of ${day.length} markets)`);
    }
  } catch (err) {
    console.error('FAILED:', err.message);
    process.exitCode = 1;
  } finally {
    process.exit();
  }
})();
