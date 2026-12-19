// Imports real mandi prices from a CSV file into price_history.
// Download last year's data as CSV from the Agmarknet / CEDA website (see MARKET-DATA-GUIDE.txt).
//
// Usage:
//   npm run import -- prices.csv
//   npm run import -- prices.csv --state "Madhya Pradesh"      only rows from one state
//   npm run import -- prices.csv --per-kg                      prices are already per kg
//
// The file needs a header row with a date column (date or arrival_date), a commodity column
// and a modal_price column. Government prices are per quintal (100 kg), so they are divided by 100.
// Several markets on the same day are averaged into one price per crop per day.
require('dotenv').config();
const fs = require('fs');
const db = require('../db');
const { cropFor } = require('../lib/crops');

const args = process.argv.slice(2);
const stateAt = args.indexOf('--state');
const stateArg = stateAt >= 0 ? args[stateAt + 1] : null;
const file = args.find((a, i) => !a.startsWith('--') && i !== (stateAt >= 0 ? stateAt + 1 : -1));
const perKg = args.includes('--per-kg');

if (!file || !fs.existsSync(file)) {
  console.log('Usage: npm run import -- prices.csv   (the file must exist in the backend folder or be a full path)');
  process.exit(1);
}

function splitLine(line) {
  const out = []; let cur = ''; let q = false;
  for (const ch of line) {
    if (ch === '"') q = !q;
    else if (ch === ',' && !q) { out.push(cur); cur = ''; }
    else cur += ch;
  }
  out.push(cur);
  return out.map((c) => c.trim());
}

function toIso(text) {
  const t = String(text).trim();
  let m = t.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (m) return `${m[1]}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}`;
  m = t.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})/);
  if (m) return `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`;
  return null;
}

(async () => {
  try {
    const lines = fs.readFileSync(file, 'utf8').replace(/^﻿/, '').split(/\r?\n/).filter((l) => l.trim());
    const head = splitLine(lines[0]).map((h) => h.toLowerCase().replace(/[^a-z]+/g, '_'));
    const col = (names) => head.findIndex((h) => names.includes(h));
    const iDate = col(['date', 'arrival_date', 'price_date', 'reported_date']);
    const iCom = col(['commodity', 'commodity_name', 'item']);
    const iPrice = col(['modal_price', 'modal', 'modalprice', 'price']);
    const iState = col(['state', 'state_name']);
    if (iDate < 0 || iCom < 0 || iPrice < 0) {
      console.log('Could not find the columns. Headers found: ' + head.join(', '));
      console.log('Need: a date column, a commodity column and modal_price.');
      process.exit(1);
    }

    const sums = {};   // crop -> date -> { total, n }
    let used = 0; let skipped = 0;
    for (const line of lines.slice(1)) {
      const c = splitLine(line);
      const crop = cropFor(c[iCom]);
      const date = toIso(c[iDate]);
      const price = parseFloat(String(c[iPrice]).replace(/,/g, ''));
      if (!crop || !date || !(price > 0)) { skipped++; continue; }
      if (stateArg && iState >= 0 && c[iState].toLowerCase() !== stateArg.toLowerCase()) { skipped++; continue; }
      const perKgPrice = perKg ? price : price / 100;
      sums[crop] = sums[crop] || {};
      const cell = (sums[crop][date] = sums[crop][date] || { total: 0, n: 0 });
      cell.total += perKgPrice; cell.n++; used++;
    }

    for (const [crop, days] of Object.entries(sums)) {
      await db.query("DELETE FROM price_history WHERE crop_name = ? AND source = 'sample'", [crop]);
      const rows = Object.entries(days).map(([d, v]) => [crop, Math.round((v.total / v.n) * 100) / 100, d, 'import']);
      for (let i = 0; i < rows.length; i += 200) {
        const chunk = rows.slice(i, i + 200);
        const marks = chunk.map(() => '(?, ?, ?, ?)').join(', ');
        await db.query(
          `INSERT INTO price_history (crop_name, price_per_kg, price_date, source) VALUES ${marks}
           ON DUPLICATE KEY UPDATE price_per_kg = VALUES(price_per_kg), source = 'import'`,
          chunk.flat()
        );
      }
      const dates = Object.keys(days).sort();
      console.log(`${crop}: ${rows.length} days imported (${dates[0]} to ${dates[dates.length - 1]})`);
    }
    console.log(`\nRows used: ${used}, rows skipped (other crops, bad lines or other states): ${skipped}`);
    if (!used) console.log('Nothing was imported. Check the commodity names in the file (Wheat, Rice, Soyabean, Bengal Gram, Tomato, Onion).');
  } catch (err) {
    console.error('FAILED:', err.message);
    process.exitCode = 1;
  } finally {
    process.exit();
  }
})();
