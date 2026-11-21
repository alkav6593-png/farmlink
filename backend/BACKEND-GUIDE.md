# FarmLink Backend: 6 Checkpoints

The whole backend is already written in this folder. You only install it, run it and check it.
Do the checkpoints in order. If something fails, tell Claude the checkpoint number and paste the error.

## Before you start
- Node.js and MySQL are installed (you did this on the old laptop).
- Copy this `backend` folder over your old `backend` folder (say Yes to replace).
- Open the `backend` folder in VS Code (File > Open Folder), then Terminal > New Terminal.
- The terminal prompt must end with `backend>`. Every command below is run there.

## Checkpoint 1: Database
1. Open MySQL Workbench, open your connection, press Ctrl + T.
2. Open `schema.sql` from this folder, copy everything, paste, click the lightning button.
3. Run: `SHOW TABLES;` You must see 5 tables: contact_messages, listings, market_prices, orders, users.

Safe to run again. It never deletes data.

## Checkpoint 2: Settings file
1. Copy `.env.example` and name the copy `.env` (same folder).
2. Put your MySQL password in `DB_PASSWORD` and change `JWT_SECRET` to any long random text.

## Checkpoint 3: Install and start
```
npm install
npm run dev
```
Expected: `API running on http://localhost:5000`
Open http://localhost:5000/api/health in the browser. Expected: `{"status":"ok","database":"connected","users":0}`

Leave this terminal running.

## Checkpoint 4: Create the administrator
Open a SECOND terminal (the + button), make sure it ends with `backend>`, then:
```
npm run admin
```
Expected: `Admin ready. Email: admin@farmlink.com Password: Admin@123`
(Use your own: `node scripts/createAdmin.js "Your Name" you@mail.com YourPassword`)

## Checkpoint 5: Run the automatic test
In the second terminal:
```
npm test
```
It tests register, login, roles, crops, orders, stock, admin and blocking in about 3 seconds.
Expected last line: `Result: 39 passed, 0 failed`  (0 failed is what matters)

## Checkpoint 6: Backup to GitHub (optional but recommended)
```
cd ..
git init
git add .
git commit -m "Backend complete"
```
`.env` is never uploaded because `.gitignore` blocks it.

## What every route does
| Method and address | Who | What |
|---|---|---|
| POST /api/auth/register | anyone | Create farmer or buyer account |
| POST /api/auth/login | anyone | Get a token and the role |
| GET /api/auth/me | logged in | Who am I |
| GET /api/listings?category=&search= | anyone | Available crops |
| GET /api/prices | anyone | Market prices |
| POST /api/contact | anyone | Save contact form message |
| GET/POST /api/farmer/listings | farmer | My crops, add a crop |
| PUT/DELETE /api/farmer/listings/:id | farmer | Edit or remove my crop |
| GET /api/farmer/orders | farmer | Orders on my crops |
| PATCH /api/farmer/orders/:id | farmer | status: accepted or rejected |
| POST /api/orders | buyer | Place order (listing_id, quantity_kg) |
| GET /api/orders/mine | buyer | My orders |
| PATCH /api/orders/:id/cancel | buyer | Cancel my pending order |
| GET /api/admin/users | admin | All farmers and buyers |
| PATCH /api/admin/users/:id/block | admin | Block or unblock |
| GET /api/admin/listings | admin | All listings |
| PATCH /api/admin/listings/:id/remove | admin | Remove a listing |
| PUT /api/admin/prices/:crop | admin | Set market price |
| GET /api/admin/messages | admin | Contact messages |

Protected routes need the header `Authorization: Bearer <token>`.

## Common errors
| You see | Fix |
|---|---|
| ENOENT package.json | Terminal is in the wrong folder. Open the backend folder in VS Code |
| ER_ACCESS_DENIED_ERROR | Wrong DB_PASSWORD in .env |
| ER_BAD_DB_ERROR | Run schema.sql (Checkpoint 1) |
| ECONNREFUSED | MySQL is not running. Windows Services > start MySQL80 |
| EADDRINUSE | Server already running in another terminal. Close it |
| JWT_SECRET is missing | Create `.env` from `.env.example` (Checkpoint 2) |
| Test says "Test crashed" | Server is not running (Checkpoint 3) |
| Test: admin logs in FAIL | Run `npm run admin` (Checkpoint 4) |

## Next step (after Checkpoint 5 passes)
Connect the React website to these routes. Tell Claude "backend works" and send the frontend step.
