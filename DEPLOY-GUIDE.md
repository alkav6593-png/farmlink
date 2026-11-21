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
5. Run `USE farmlink; SHOW TABLES;` You must see 5 tables.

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
4. Netlify gives you an address like `https://something.netlify.app`. Open it. You should see the prices from the online database.
5. Optional: Site settings > Change site name to something like `farmlink-minor`.

## Part 6: Test online
1. Register a farmer and add a crop.
2. Register a buyer in a private window and place an order.
3. Log in as the administrator with the Administrator tab.

## Remember
- The first visit after 15 minutes of nobody using it takes about a minute (free Render sleeps). Open the site a few minutes before your presentation.
- If you change website code, run `npm run build` again and drag the new `dist` folder to Netlify. If you change backend code, run `git add .`, `git commit -m "update"`, `git push`. Render redeploys by itself.
- Never upload `.env` files. Never share the TiDB password.
- Free plans have monthly limits and can change. For a minor project demo they are enough.

## Problems
| You see | Fix |
|---|---|
| Render logs: `ER_ACCESS_DENIED` | Wrong DB_USER or DB_PASSWORD. The user must include the prefix before `.root` |
| Render logs: `ENOTFOUND` or `ETIMEDOUT` | Wrong DB_HOST or DB_PORT |
| Render logs: SSL or TLS error | `DB_SSL` must be exactly `true` |
| Site opens but no prices | `VITE_API_URL` is wrong, or you forgot to rebuild after creating `.env.production` |
| Page refresh shows 404 on Netlify | The file `farmlink\public\_redirects` was missing when you built. Add it, build, upload again |
| Console says CORS error | The Render URL typed in `.env.production` is wrong, or the backend is still waking up |
