# FarmLink Online: Deploy Guide (all free)

You will put 3 things online:

| Part | Service | What it holds |
|---|---|---|
| 1 | TiDB Cloud (free) | The MySQL database |
| 2 | Render (free) | The backend (Express API) |
| 3 | Netlify (free) | The website (React) |

Do the parts in order. Write down every address and password you get. Takes about 45 minutes.

IMPORTANT: free plans change. If a button or option looks different, send Claude a photo.

## Part 0: One-time preparation (10 min)
1. Install Git: https://git-scm.com/download/win (Next, Next, Finish). Close and reopen VS Code.
2. Create a free GitHub account: https://github.com
3. Put the kit files in place. In the VS Code terminal at the TOP folder (the one that contains `farmlink` and `backend`):
   ```
   Expand-Archive "PATH-TO\farmlink-deploy-kit.zip" -DestinationPath . -Force
   ```
   This replaces `backend\db.js`, `backend\.env.example` and adds `farmlink\public\_redirects`.
4. Check that your local site still works: restart the backend (`npm run dev` in `backend`). Nothing should change locally.

## Part 1: Online database (TiDB Cloud)
1. Go to https://tidbcloud.com and sign up (no credit card needed).
2. Create a **Starter** cluster (the free one). Pick the region closest to India (Mumbai or Singapore if offered). Name it `farmlink`.
3. Open the cluster and click **Connect**. Note these values:
   - Host (looks like `gateway01.ap-southeast-1.prod.aws.tidbcloud.com`)
   - Port: `4000`
   - User (looks like `3pTAoNNegb47Uc8.root`, the part before `.root` is different for everyone)
   - Password (click Generate or Reset Password and copy it now)
4. Open **SQL Editor** in TiDB Cloud. Copy ALL of `backend\schema.sql`, paste, run.
5. Run `USE farmlink; SHOW TABLES;` You must see 5 tables: `users`, `listings`, `orders`, `contact_messages` and `price_history`.

Already deployed with the older schema? Run `DROP TABLE IF EXISTS market_prices;` once in the SQL Editor. The website no longer uses that table.

Notes: TiDB needs the secure connection (we set `DB_SSL=true` below). If SQL Editor complains about `CREATE DATABASE`, run `CREATE DATABASE farmlink;` first, then paste the rest of the file.

## Part 2: Put the project on GitHub
In the VS Code terminal at the TOP folder:
```
git init
```
Create a file named `.gitignore` in the top folder with these 4 lines:
```
node_modules
.env
.env.production
dist
```
Then:
```
git add .
git commit -m "FarmLink"
git branch -M main
```
On github.com click New repository, name it `farmlink`, keep it **Private**, click Create. Copy the 2 commands GitHub shows under "push an existing repository" (they start with `git remote add origin` and `git push -u origin main`) and run them in the terminal. A browser window asks you to sign in to GitHub once.

Check on github.com that you see the `backend` and `farmlink` folders and NO `.env` file.

## Part 3: Online backend (Render)
1. Go to https://render.com and sign up with GitHub.
2. New > **Web Service** > connect your `farmlink` repository.
3. Settings:
   - Name: `farmlink-api` (any name)
   - Root Directory: `backend`
   - Runtime: Node
   - Build Command: `npm install`
   - Start Command: `npm start`
   - Instance Type: **Free**
4. Environment Variables (Add each one):
   - `DB_HOST` = the TiDB host
   - `DB_PORT` = `4000`
   - `DB_USER` = the TiDB user (with the prefix)
   - `DB_PASSWORD` = the TiDB password
   - `DB_NAME` = `farmlink`
   - `DB_SSL` = `true`
   - `JWT_SECRET` = a long random text, at least 30 characters, different from your local one
5. Click **Create Web Service**. Wait until it says Live (a few minutes).
6. Open `https://YOUR-NAME.onrender.com/api/health`. Expected: `"database":"connected"`. The first load can take about a minute because the free plan sleeps.

## Part 4: Create the online administrator
Render's free plan has no terminal, so run this on your own laptop. It connects to the ONLINE database. In the `backend` terminal (PowerShell), replace the CAPITAL words:
```
$env:DB_HOST="TIDB-HOST"; $env:DB_PORT="4000"; $env:DB_USER="TIDB-USER"; $env:DB_PASSWORD="TIDB-PASSWORD"; $env:DB_NAME="farmlink"; $env:DB_SSL="true"
node scripts/createAdmin.js "Administrator" admin@farmlink.com YOUR-STRONG-PASSWORD
```
Expected: `Admin ready.` Use a strong password, because the site is public now. Close that terminal afterwards so the settings disappear.

## Part 4B: Load real market prices into the online database
The graphs and the crop cards read the table `price_history`. It is empty after Part 1, and the website then shows "no data". Fill it with REAL data from the Government of India (Agmarknet). Run these on your own laptop in the `backend` terminal, with the same settings as Part 4.

1. Previous years (CSV file):
   - Download daily mandi prices as CSV from https://agmarknet.ceda.ashoka.edu.in (Agmarknet data, price per quintal) or from https://agmarknet.gov.in
   - The file needs a date column, a commodity column and `modal_price`. Save it in the `backend` folder as `mandi.csv`.
   - Run:
   ```
   $env:DB_HOST="TIDB-HOST"; $env:DB_PORT="4000"; $env:DB_USER="TIDB-USER"; $env:DB_PASSWORD="TIDB-PASSWORD"; $env:DB_NAME="farmlink"; $env:DB_SSL="true"
   npm run import -- mandi.csv
   ```
   Expected: one line per crop, such as `Wheat: 700 days imported (...)`.
2. Today's prices (live API):
   - Register free at https://data.gov.in, open the dataset "Current Daily Price of Various Commodities from Various Markets (Mandi)" and create your API key.
   - In the same terminal run:
   ```
   $env:DATA_GOV_API_KEY="YOUR-KEY"
   npm run live
   ```
   Run `npm run live` again on any day you want fresh prices, for example the morning of your presentation.
3. Keep the key safe: never write it in a file that goes to GitHub. Close the terminal afterwards.
4. Do NOT run `npm run history` online. It only makes sample numbers. If the website shows the words "Sample data" under the graph, real data has not been imported yet.

## Part 5: Online website (Netlify)
1. In the `farmlink` folder (the website), create a file named `.env.production` with ONE line:
   ```
   VITE_API_URL=https://YOUR-NAME.onrender.com
   ```
   (no slash at the end)
2. In the terminal: `cd farmlink` then
   ```
   npm run build
   ```
   This makes a fresh `dist` folder.
3. Go to https://app.netlify.com/drop (sign up free), and drag the `dist` folder onto the page.
4. Netlify gives you an address like `https://something.netlify.app`. Open it. You should see the crop cards and, after Part 4B, the price analysis graph and the MSP graph from the online database. The graphs fit phones and laptops.
5. Optional: Site settings > Change site name to something like `farmlink-minor`.

## Part 6: Test online
1. Register a farmer and add a crop.
2. Register a buyer in a private window and place an order.
3. Log in as the administrator with the Administrator tab. It has three tabs: Users, Listings and Messages (prices are not typed in by hand any more).
4. Scroll to the analysis graph, pick a crop and check that the words "Sample data" are NOT shown.

## Remember
- The first visit after 15 minutes of nobody using it takes about a minute (free Render sleeps). Open the site a few minutes before your presentation.
- After this update, push the backend (`git add .`, `git commit`, `git push`) so Render has the new routes `/api/prices/crops` and `/api/prices/latest`, and build and upload the website again. Do both, or the site shows empty graphs.
- If you change website code, run `npm run build` again and drag the new `dist` folder to Netlify. If you change backend code, run `git add .`, `git commit -m "update"`, `git push`. Render redeploys by itself.
- Never upload `.env` files. Never share the TiDB password.
- Free plans have monthly limits and can change. For a minor project demo they are enough.

## Problems
| You see | Fix |
|---|---|
| Render logs: `ER_ACCESS_DENIED` | Wrong DB_USER or DB_PASSWORD. The user must include the prefix before `.root` |
| Render logs: `ENOTFOUND` or `ETIMEDOUT` | Wrong DB_HOST or DB_PORT |
| Render logs: SSL or TLS error | `DB_SSL` must be exactly `true` |
| Site opens but no prices or graphs | `VITE_API_URL` is wrong, or you forgot to rebuild after creating `.env.production` |
| Graph says no data | `price_history` is empty. Do Part 4B |
| Graph still says "Sample data" | Old sample rows are removed only when a real CSV is imported. Run `npm run import -- mandi.csv` |
| `npm run live` says no prices returned | Check `DATA_GOV_API_KEY`, or remove `LIVE_STATE` if it is set |
| Console shows 404 for `/api/prices` | The Netlify site is new but the Render backend is old, or the reverse. Redeploy both |
| Page refresh shows 404 on Netlify | The file `farmlink\public\_redirects` was missing when you built. Add it, build, upload again |
| Console says CORS error | The Render URL typed in `.env.production` is wrong, or the backend is still waking up |
