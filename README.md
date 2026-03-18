# TradeMind — Funded Account Trading Analytics SaaS

A production-ready trading journal and analytics platform with real-time funded account risk management. Built with React, Node.js/Express, and PostgreSQL.

---

## ✨ Features

- **Trade Journal** — Log trades with full metadata (asset, direction, entry/exit, SL/TP, strategy, notes)
- **Risk Engine** — Real-time validation against funded account rules (daily loss, max drawdown, risk per trade)
- **Analytics Dashboard** — Equity curve, monthly PnL, strategy & asset performance, win rate, profit factor
- **Position Size Calculator** — Live calculation of position size, risk $, and 2R/3R targets
- **Multiple Funded Accounts** — Track Apex, FTMO, MFF, or any custom account simultaneously
- **Dark / Light Mode** — Full Tailwind dark mode support
- **JWT Auth** — Secure register/login with protected API routes

---

## 📁 Project Structure

```
trademind/
├── client/                  # React + Vite frontend
│   ├── TradeMind-App.jsx    # Main app (all components)
│   ├── main.jsx             # React entry point
│   ├── index.html           # HTML shell
│   ├── index.css            # Tailwind directives + base styles
│   ├── vite.config.js       # Vite + proxy config
│   ├── tailwind.config.js
│   └── package.json
│
├── server/                  # Express API
│   ├── index.js             # App entry, DB pool, middleware
│   ├── middleware/
│   │   └── authMiddleware.js
│   ├── routes/
│   │   ├── auth.js          # POST /register, POST /login, GET /me
│   │   ├── accounts.js      # CRUD /accounts
│   │   ├── trades.js        # CRUD /trades + risk validation
│   │   └── analytics.js     # GET /analytics
│   └── package.json
│
├── shared/
│   └── riskEngine.js        # Pure risk calculation functions
│
├── database/
│   └── schema.sql           # PostgreSQL schema + triggers
│
├── .env.example
└── README.md
```

---

## 🚀 Quick Start

### 1. Prerequisites

- **Node.js** v18+
- **PostgreSQL** v14+
- **npm** or **yarn**

### 2. Clone & configure environment

```bash
git clone <your-repo>
cd trademind

cp .env.example server/.env
# Edit server/.env with your DATABASE_URL and JWT_SECRET
```

Generate a strong JWT secret:
```bash
openssl rand -hex 64
```

### 3. Set up the database

```bash
# Create the database
createdb trademind

# Run the schema
psql trademind -f database/schema.sql
```

### 4. Start the backend

```bash
cd server
npm install
npm run dev          # nodemon hot-reload on port 4000
```

### 5. Start the frontend

```bash
cd client
npm install
npm run dev          # Vite dev server on port 5173
```

Open **http://localhost:5173** — API calls proxy to port 4000 automatically.

---

## 🏗 Production Build

```bash
# Build React into server/public/
cd client && npm run build

# Start production server (serves static + API)
cd ../server && NODE_ENV=production npm start
```

The server will serve the React SPA from `server/public/` and all `/api/*` routes from Express.

---

## 📡 API Reference

### Auth
| Method | Endpoint | Body | Description |
|--------|----------|------|-------------|
| POST | `/api/auth/register` | `{ name, email, password }` | Create account |
| POST | `/api/auth/login` | `{ email, password }` | Returns JWT |
| GET | `/api/auth/me` | — | Verify token |

### Funded Accounts
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/accounts` | All accounts for user |
| POST | `/api/accounts` | Create account |
| PUT | `/api/accounts/:id` | Update account |
| DELETE | `/api/accounts/:id` | Delete account |

### Trades
| Method | Endpoint | Query Params | Description |
|--------|----------|-------------|-------------|
| GET | `/api/trades` | `account_id, asset, strategy, direction, from, to, status` | List trades |
| POST | `/api/trades` | — | Add trade (risk validated) |
| PUT | `/api/trades/:id` | — | Edit trade |
| DELETE | `/api/trades/:id` | — | Delete trade |

### Analytics
| Method | Endpoint | Query Params | Description |
|--------|----------|-------------|-------------|
| GET | `/api/analytics` | `account_id, from, to` | Full stats + chart data |

All routes except `/api/auth/register` and `/api/auth/login` require:
```
Authorization: Bearer <token>
```

---

## ⚙️ Risk Engine

The shared module `shared/riskEngine.js` exposes pure functions used by both the backend (validation) and frontend (live previews):

| Function | Description |
|----------|-------------|
| `calcAccountLimits(account)` | Converts % or fixed limits to absolute $ values |
| `calcRiskState(account, trades)` | Full snapshot: daily loss used, drawdown, profit progress |
| `calcTradePnl(direction, entry, exit, size)` | PnL for a single trade |
| `calcRiskReward(direction, entry, exit, sl, tp)` | R:R ratio |
| `calcPositionSize(balance, riskPct, entry, sl)` | Units + 2R/3R targets |
| `validateTrade(trade, account, trades)` | Returns `{ violations, warnings, isValid, riskState }` |

---

## 🗄 Database Schema

```
users
  id UUID PK
  name, email (unique), password_hash
  created_at, updated_at

funded_accounts
  id UUID PK
  user_id FK → users
  name, firm, balance, initial_balance
  daily_loss_limit, daily_loss_type (percent|fixed)
  max_drawdown, max_drawdown_type
  risk_per_trade, risk_per_trade_type
  profit_target, profit_target_type
  is_active
  created_at, updated_at

trades
  id UUID PK
  account_id FK → funded_accounts
  user_id FK → users
  trade_date, asset, direction (LONG|SHORT)
  entry_price, exit_price, stop_loss, take_profit
  position_size, strategy, notes, screenshot_url
  pnl, rr_ratio, status (WIN|LOSS|BREAKEVEN|OPEN)  ← auto-calculated by trigger
  created_at, updated_at
```

---

## 🧪 Running the Demo (Frontend Only)

The React frontend ships with **25 sample trades** across two funded accounts (Apex $50K + FTMO $100K) so you can explore all features without a database. Just open the JSX file standalone or run the Vite dev server.

---

## 🔒 Security Notes

- Passwords hashed with **bcrypt** (cost factor 12)
- JWT tokens expire in **7 days**
- All DB queries use **parameterized statements** (no SQL injection)
- **Helmet** sets security headers on every response
- CORS restricted to `CLIENT_ORIGIN` in `.env`

---

## 📦 Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 18, Vite 5, Tailwind CSS 3, Recharts 2 |
| Backend | Node.js 18+, Express 4, bcrypt, jsonwebtoken |
| Database | PostgreSQL 14+, pg driver |
| Fonts | Syne (headings), Figtree (body), IBM Plex Mono (numbers) |

---

## 📄 License

MIT — build something great.
