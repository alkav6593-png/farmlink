# FarmLink

A direct farmer-to-buyer crop marketplace with market price analysis in 8 languages.
B.Tech minor project, Oriental Institute of Science & Technology.

**Team:** [Anudesh Soni, 
Alka Varma,
Anushka Singh,
Anant Bhrgava,
Archita Jain]

## Problem

Farmers usually sell through several middlemen, often do not know the current market rate, and most agriculture websites are in English only. FarmLink lets farmers list crops and buyers order directly, shows price information, and works in the farmer's own language.

## Features

- **Three roles:** farmer, buyer and admin, each with its own dashboard.
- **Farmer:** register, add / edit / remove crops (quantity, price, location), accept or reject orders.
- **Buyer:** browse, search and filter crops, place orders, view and cancel own orders.
- **Admin:** block or unblock users, remove listings, update market prices, read contact messages.
- **Price information:** price table, 30-day price chart, 12-month comparison with the previous year, official MSP history (2022-23 to 2025-26).
- **8 languages:** English, Hindi, Marathi, Gujarati, Punjabi, Bengali, Telugu, Kannada.
- **Safe ordering:** an order stores the price at the time of purchase; accepting an order runs in a MySQL transaction with a row lock, so stock cannot go below zero.
- **Security:** bcrypt password hashing, JWT login (7 days), role checks on every protected route, parameterised SQL queries.

## Tech stack

| Layer | Technology |
|---|---|
| Frontend | React 18, Vite, React Router, CSS, hand-written SVG charts |
| Backend | Node.js, Express 4, mysql2, bcryptjs, jsonwebtoken, cors, dotenv |
| Database | MySQL |
| Languages | Custom i18n (no extra package) |

## Project structure

```
backend/     Express REST API (server.js, db.js, routes/, middleware/, lib/, scripts/, schema.sql)
farmlink/    React frontend (src/pages, src/components, src/i18n, src/api.js)
```

How the frontend connects: `index.html` loads `src/main.jsx`, which renders `src/App.jsx`. `App.jsx` chooses the page by route (`/`, `/farmer`, `/buyer`, `/admin`). Every page calls the API through the single helper `src/api.js`, which sends the login token to the Express API, which queries MySQL.

## How to run

### 1. Backend

```
cd backend
npm install
```

Create `backend/.env` (copy `.env.example`) and fill in:

```
PORT=5000
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=your_mysql_password
DB_NAME=farmlink
JWT_SECRET=any_long_random_text
```

Create the database tables by running `schema.sql` in MySQL Workbench, then:

```
node scripts/createAdmin.js        # creates the admin account
npm run dev                        # starts the API on http://localhost:5000
```

Check it: open http://localhost:5000/api/health

### 2. Frontend

```
cd farmlink
npm install
npm run dev
```

Open the address printed by Vite (usually http://localhost:5173). If the API is not on `localhost:5000`, create `farmlink/.env` with `VITE_API_URL=http://your-api-address`.

## Price data

- **MSP history:** real, from the Department of Agriculture and Farmers Welfare, MSP Statement as on 12.12.2025 (https://desagri.gov.in/wp-content/uploads/2025/12/MSP-Statement_English_As-on-12.12.2025.pdf).
- **Daily prices and 12-month analysis:** import real mandi prices (Agmarknet / Ashoka CEDA dataset) with:
  ```
  cd backend
  npm run import -- mandi.csv
  ```
  Until real data is imported, `npm run history` fills sample data, and the website labels the chart as sample data.
- **Live prices (optional):** `npm run live` fetches from the data.gov.in API (needs `DATA_GOV_API_KEY` in `.env`).
- See `backend/MARKET-DATA-GUIDE.txt` for details.

## API summary

| Route | Who | Purpose |
|---|---|---|
| `POST /api/auth/register`, `/login`, `GET /api/auth/me` | all | account and login |
| `GET /api/listings` | public | available crops |
| `GET /api/prices`, `/prices/history`, `/prices/analysis` | public | prices, history, analysis |
| `/api/farmer/listings`, `/api/farmer/orders` | farmer | own crops and orders |
| `/api/orders`, `/api/orders/mine`, `/api/orders/:id/cancel` | buyer | place and manage orders |
| `/api/admin/...` | admin | users, listings, prices, messages |

## Database tables

`users`, `listings`, `orders`, `market_prices`, `price_history`, `contact_messages`.

## Testing

```
cd backend
npm test
```

(the backend must be running).

## Limitations and future work

No online payment, delivery tracking or notifications yet. Planned: online payment, SMS / WhatsApp alerts, mobile app, automatic live price import, price prediction.

## References

React (https://react.dev), Express (https://expressjs.com), MySQL (https://dev.mysql.com/doc/), Vite (https://vite.dev), JSON Web Token RFC 7519 (https://www.rfc-editor.org/rfc/rfc7519), Agmarknet (https://agmarknet.ceda.ashoka.edu.in), data.gov.in (https://www.data.gov.in).

## Deployment
The project is deployed with TiDB Cloud (MySQL database), Render (Node.js API) and Netlify (React website).
Full steps are in [DEPLOY-GUIDE.md](DEPLOY-GUIDE.md).