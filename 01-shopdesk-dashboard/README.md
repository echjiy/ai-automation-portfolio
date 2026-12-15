# ShopDesk — Inventory & Orders Dashboard

An internal tool for a small shop: log in, manage products, record orders (stock updates automatically), see sales at a glance, and ask an AI assistant questions about the business in plain language.

**Stack:** Node.js + Express (back end) · SQLite via Node's built-in `node:sqlite` (database) · plain HTML/CSS/JS (front end) · Claude API (AI assistant)

## Run

```powershell
npm install
```

```powershell
npm start
```

Open http://localhost:3001. Test login: `admin@example.com` / `ChangeMe123!` (set your own in `.env`, see `.env.example`).

Run `npm run reset` to delete the database; it's re-created with sample data on the next start.

## Features

- **Login** with hashed passwords (scrypt), HttpOnly session cookie, and a lockout after 5 wrong attempts
- **Products:** add, edit, delete, search; low-stock items highlighted
- **Orders:** creating an order lowers stock in the same database transaction, so stock can never go below zero
- **Overview:** 30-day revenue, order count, inventory value, low-stock list, top products, revenue by category
- **Ask about your business:** Claude answers questions like "What should I reorder this week?" from a read-only summary of the data
- Input validation on the server for every write (never trust the browser)

## How the AI part works (and why it's built this way)

`POST /api/ask` sends Claude a **summary of the data** (stats + product list) plus the question, and asks for a JSON answer `{ answer, actions[] }` using structured outputs.

Design decisions worth explaining in an interview:
- **Claude never writes SQL or changes data.** Letting an AI generate queries against a live database is risky (wrong or destructive queries). Passing a read-only snapshot is safer and good enough for a small shop.
- **Structured output** (a JSON schema) means the front end always gets the same shape, with no fragile text parsing.
- **If the AI is down, the app still works.** Only the assistant box shows an error.

## API

| Method | Path | Notes |
|---|---|---|
| POST | `/api/login`, `/api/logout` | |
| GET | `/api/me` | current user + AI mode |
| GET/POST | `/api/products` | |
| PUT/DELETE | `/api/products/:id` | |
| GET/POST | `/api/orders` | POST: `{ product_id, quantity, customer }` |
| GET | `/api/stats` | dashboard numbers |
| POST | `/api/ask` | `{ question }` → `{ answer, actions }` |

## Ideas for v2 (build one yourself)

- Move the database to **Supabase** (Postgres + auth) and deploy on Render/Vercel
- Add roles (owner vs staff, where staff can't delete products)
- Daily low-stock email or Slack alert (connect to Project 2's notify step)
- CSV import for products
- Charts over time (sales per day)

## Case study (fill in with your own words and real numbers)

- **Problem:** _e.g. a sari-sari store or shop tracks stock in a notebook and runs out of best sellers without noticing._
- **What I built:** _…_
- **How I used Claude:** _how you described the requirements, what it got wrong at first, what you had to fix or check_
- **Result:** _what you measured, e.g. time to record an order before vs after_
- **Demo video:** _Loom link_
