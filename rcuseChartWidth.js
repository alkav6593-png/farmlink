warning: in the working copy of 'README.md', LF will be replaced by CRLF the next time Git touches it
warning: in the working copy of 'backend/MARKET-DATA-GUIDE.txt', LF will be replaced by CRLF the next time Git touches it
warning: in the working copy of 'backend/routes/public.js', LF will be replaced by CRLF the next time Git touches it
warning: in the working copy of 'backend/schema.sql', LF will be replaced by CRLF the next time Git touches it
warning: in the working copy of 'backend/scripts/fetchLivePrices.js', LF will be replaced by CRLF the next time Git touches it
warning: in the working copy of 'backend/scripts/seedPriceHistory.js', LF will be replaced by CRLF the next time Git touches it
warning: in the working copy of 'backend/smoke-test.js', LF will be replaced by CRLF the next time Git touches it
warning: in the working copy of 'farmlink/src/components/MarketAnalysis.jsx', LF will be replaced by CRLF the next time Git touches it
warning: in the working copy of 'farmlink/src/components/MspHistory.jsx', LF will be replaced by CRLF the next time Git touches it
warning: in the working copy of 'farmlink/src/pages/AdminDashboard.jsx', LF will be replaced by CRLF the next time Git touches it
warning: in the working copy of 'farmlink/src/pages/Home.jsx', LF will be replaced by CRLF the next time Git touches it
warning: in the working copy of 'farmlink/src/priceChart.css', LF will be replaced by CRLF the next time Git touches it
[1mdiff --git a/README.md b/README.md[m
[1mindex 272e228..c88deb4 100644[m
[1m--- a/README.md[m
[1m+++ b/README.md[m
[36m@@ -125,3 +125,7 @@[m [mNo online payment, delivery tracking or notifications yet. Planned: online payme[m
 ## References[m
 [m
 React (https://react.dev), Express (https://expressjs.com), MySQL (https://dev.mysql.com/doc/), Vite (https://vite.dev), JSON Web Token RFC 7519 (https://www.rfc-editor.org/rfc/rfc7519), Agmarknet (https://agmarknet.ceda.ashoka.edu.in), data.gov.in (https://www.data.gov.in).[m
[32m+[m
[32m+[m[32m## Deployment[m
[32m+[m[32mThe project is deployed with TiDB Cloud (MySQL database), Render (Node.js API) and Netlify (React website).[m
[32m+[m[32mFull steps are in [DEPLOY-GUIDE.md](DEPLOY-GUIDE.md).[m
\ No newline at end of file[m
[1mdiff --git a/backend/MARKET-DATA-GUIDE.txt b/backend/MARKET-DATA-GUIDE.txt[m
[1mindex 8f10b4e..066954b 100644[m
[1m--- a/backend/MARKET-DATA-GUIDE.txt[m
[1m+++ b/backend/MARKET-DATA-GUIDE.txt[m
[36m@@ -28,7 +28,8 @@[m [mThe website has three kinds of price data.[m
       - Register free at https://data.gov.in and create an API key.[m
       - Add to backend/.env :   DATA_GOV_API_KEY=your_key[m
       - Run:   npm run live[m
[31m-      This saves today's average mandi price and updates the Market Price list.[m
[32m+[m[32m      This saves today's average mandi price in price_history. The graph and the crop cards[m
[32m+[m[32m      on the home page read from that table. Prices are never typed in by hand.[m
 [m
 3. Sample data.[m
    Until a CSV is imported, the graph uses generated sample numbers. The website says[m
[1mdiff --git a/backend/routes/public.js b/backend/routes/public.js[m
[1mindex af2c0c5..6b6c2dd 100644[m
[1m--- a/backend/routes/public.js[m
[1m+++ b/backend/routes/public.js[m
[36m@@ -4,23 +4,20 @@[m [mconst { wrap, text } = require('../utils');[m
 [m
 const router = express.Router();[m
 [m
[31m-// GET /api/prices   market prices, visible to everyone[m
[31m-router.get('/prices', wrap(async (req, res) => {[m
[31m-  const [rows] = await db.query([m
[31m-    'SELECT crop_name, price_per_kg, price_date FROM market_prices ORDER BY crop_name'[m
[31m-  );[m
[31m-  res.json(rows);[m
[32m+[m[32m// GET /api/prices/crops   crops that have price data (used by the analysis graph)[m
[32m+[m[32mrouter.get('/prices/crops', wrap(async (req, res) => {[m
[32m+[m[32m  const [rows] = await db.query('SELECT DISTINCT crop_name FROM price_history ORDER BY crop_name');[m
[32m+[m[32m  res.json(rows.map((r) => r.crop_name));[m
 }));[m
 [m
[31m-// GET /api/prices/history?days=30   price of every crop for the last N days (default 30, max 365)[m
[31m-router.get('/prices/history', wrap(async (req, res) => {[m
[31m-  const days = Math.min(Math.max(parseInt(req.query.days, 10) || 30, 2), 365);[m
[32m+[m[32m// GET /api/prices/latest   newest price of every crop, from price_history (real data after import)[m
[32m+[m[32mrouter.get('/prices/latest', wrap(async (req, res) => {[m
   const [rows] = await db.query([m
[31m-    `SELECT crop_name, price_per_kg, DATE_FORMAT(price_date, '%Y-%m-%d') AS price_date[m
[31m-     FROM price_history[m
[31m-     WHERE price_date >= DATE_SUB(CURDATE(), INTERVAL ? DAY)[m
[31m-     ORDER BY crop_name, price_date`,[m
[31m-    [days][m
[32m+[m[32m    `SELECT h.crop_name, h.price_per_kg, DATE_FORMAT(h.price_date, '%Y-%m-%d') AS price_date[m
[32m+[m[32m     FROM price_history h[m
[32m+[m[32m     JOIN (SELECT crop_name, MAX(price_date) AS d FROM price_history GROUP BY crop_name) m[m
[32m+[m[32m       ON m.crop_name = h.crop_name AND m.d = h.price_date[m
[32m+[m[32m     ORDER BY h.crop_name`[m
   );[m
   res.json(rows);[m
 }));[m
[1mdiff --git a/backend/schema.sql b/backend/schema.sql[m
[1mindex 217740f..aecf4d4 100644[m
[1m--- a/backend/schema.sql[m
[1m+++ b/backend/schema.sql[m
[36m@@ -40,23 +40,6 @@[m [mCREATE TABLE IF NOT EXISTS orders ([m
   FOREIGN KEY (listing_id) REFERENCES listings(listing_id)[m
 );[m
 [m
[31m-CREATE TABLE IF NOT EXISTS market_prices ([m
[31m-  price_id INT AUTO_INCREMENT PRIMARY KEY,[m
[31m-  crop_name VARCHAR(100) NOT NULL UNIQUE,[m
[31m-  price_per_kg DECIMAL(10,2) NOT NULL,[m
[31m-  price_date DATE NOT NULL,[m
[31m-  updated_by INT,[m
[31m-  FOREIGN KEY (updated_by) REFERENCES users(user_id)[m
[31m-);[m
[31m-[m
[31m-INSERT IGNORE INTO market_prices (crop_name, price_per_kg, price_date) VALUES[m
[31m-  ('Wheat', 24.50, CURDATE()),[m
[31m-  ('Rice', 23.50, CURDATE()),[m
[31m-  ('Soybean', 49.00, CURDATE()),[m
[31m-  ('Chickpea', 56.50, CURDATE()),[m
[31m-  ('Tomato', 17.50, CURDATE()),[m
[31m-  ('Onion', 15.00, CURDATE());[m
[31m-[m
 CREATE TABLE IF NOT EXISTS contact_messages ([m
   message_id INT AUTO_INCREMENT PRIMARY KEY,[m
   name VARCHAR(100) NOT NULL,[m
[1mdiff --git a/backend/scripts/fetchLivePrices.js b/backend/scripts/fetchLivePrices.js[m
[1mindex c048101..fa37217 100644[m
[1m--- a/backend/scripts/fetchLivePrices.js[m
[1m+++ b/backend/scripts/fetchLivePrices.js[m
[36m@@ -1,5 +1,5 @@[m
 // Pulls today's mandi prices from the government open data API (data.gov.in) and saves them[m
[31m-// as the current market price and as today's point on the chart.[m
[32m+[m[32m// in price_history (the table behind the analysis graph and the crop cards).[m
 // Needs a free API key from data.gov.in (see MARKET-DATA-GUIDE.txt) in backend/.env:[m
 //   DATA_GOV_API_KEY=your_key[m
 //   LIVE_STATE=Madhya Pradesh        (optional, one state only)[m
[36m@@ -37,11 +37,6 @@[m [mconst toIso = (d) => { const m = String(d).match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})[m
          ON DUPLICATE KEY UPDATE price_per_kg = VALUES(price_per_kg), source = 'live'`,[m
         [crop.name, price, latest][m
       );[m
[31m-      await db.query([m
[31m-        `INSERT INTO market_prices (crop_name, price_per_kg, price_date) VALUES (?, ?, ?)[m
[31m-         ON DUPLICATE KEY UPDATE price_per_kg = VALUES(price_per_kg), price_date = VALUES(price_date)`,[m
[31m-        [crop.name, price, latest][m
[31m-      );[m
       console.log(`${crop.name}: Rs ${price.toFixed(2)} per kg on ${latest} (average of ${day.length} markets)`);[m
     }[m
   } catch (err) {[m
[1mdiff --git a/backend/scripts/seedPriceHistory.js b/backend/scripts/seedPriceHistory.js[m
[1mindex 20acab2..868b04b 100644[m
[1m--- a/backend/scripts/seedPriceHistory.js[m
[1m+++ b/backend/scripts/seedPriceHistory.js[m
[36m@@ -1,5 +1,5 @@[m
 // Creates the price_history table and fills 2 years of SAMPLE prices, so the charts and the[m
[31m-// year-on