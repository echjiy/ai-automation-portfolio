// SQLite database (built into Node 22.5+, no install needed) plus seed data.
import { DatabaseSync } from "node:sqlite";
import { scryptSync, randomBytes, timingSafeEqual } from "node:crypto";
import { mkdirSync } from "node:fs";

mkdirSync("data", { recursive: true });
export const db = new DatabaseSync(process.env.DB_PATH || "data/shopdesk.db");
db.exec("PRAGMA foreign_keys = ON");

db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY,
    email TEXT UNIQUE NOT NULL,
    name TEXT NOT NULL,
    password_hash TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS products (
    id INTEGER PRIMARY KEY,
    sku TEXT UNIQUE NOT NULL,
    name TEXT NOT NULL,
    category TEXT NOT NULL,
    price REAL NOT NULL CHECK (price >= 0),
    stock INTEGER NOT NULL CHECK (stock >= 0),
    reorder_level INTEGER NOT NULL DEFAULT 10
  );
  CREATE TABLE IF NOT EXISTS orders (
    id INTEGER PRIMARY KEY,
    product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    customer TEXT NOT NULL,
    quantity INTEGER NOT NULL CHECK (quantity > 0),
    unit_price REAL NOT NULL,
    created_at TEXT NOT NULL
  );
`);

// ---------- passwords ----------
export function hashPassword(password) {
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${hash}`;
}

export function verifyPassword(password, stored) {
  const [salt, hash] = stored.split(":");
  const candidate = scryptSync(password, salt, 64);
  return timingSafeEqual(candidate, Buffer.from(hash, "hex"));
}

// ---------- seed ----------
const SEED_PRODUCTS = [
  ["BEV-001", "Barako Coffee Beans 250g", "Beverages", 320, 42, 15],
  ["BEV-002", "Calamansi Juice 1L", "Beverages", 95, 8, 12],
  ["BEV-003", "Tablea Chocolate Pack", "Beverages", 180, 25, 10],
  ["SNK-001", "Banana Chips 200g", "Snacks", 75, 60, 20],
  ["SNK-002", "Dried Mango 100g", "Snacks", 110, 5, 15],
  ["SNK-003", "Piaya (6 pcs)", "Snacks", 90, 30, 10],
  ["HOM-001", "Abaca Placemat Set", "Home", 450, 12, 5],
  ["HOM-002", "Coconut Shell Bowl", "Home", 250, 3, 6],
  ["HOM-003", "Buri Storage Basket", "Home", 380, 18, 5],
  ["PRS-001", "Virgin Coconut Oil 250ml", "Personal Care", 210, 22, 10],
  ["PRS-002", "Papaya Soap (3 pcs)", "Personal Care", 120, 9, 12],
  ["PRS-003", "Citronella Spray", "Personal Care", 150, 40, 10],
];
const CUSTOMERS = ["Ana Reyes", "Ben Cruz", "Carla Santos", "Dan Lim", "Ella Garcia", "Fe Mendoza", "Gio Tan", "Hana Flores"];

export function seed() {
  const userCount = db.prepare("SELECT COUNT(*) AS n FROM users").get().n;
  if (userCount === 0) {
    const email = process.env.ADMIN_EMAIL || "admin@example.com";
    const password = process.env.ADMIN_PASSWORD || "ChangeMe123!";
    db.prepare("INSERT INTO users (email, name, password_hash) VALUES (?, ?, ?)")
      .run(email, "Admin", hashPassword(password));
    console.log(`Seeded admin user: ${email}`);
  }

  const productCount = db.prepare("SELECT COUNT(*) AS n FROM products").get().n;
  if (productCount > 0) return;

  const insertProduct = db.prepare(
    "INSERT INTO products (sku, name, category, price, stock, reorder_level) VALUES (?, ?, ?, ?, ?, ?)"
  );
  for (const p of SEED_PRODUCTS) insertProduct.run(...p);

  // Deterministic fake orders over the last 30 days (no Math.random, so the demo looks the same every time).
  const insertOrder = db.prepare(
    "INSERT INTO orders (product_id, customer, quantity, unit_price, created_at) VALUES (?, ?, ?, ?, ?)"
  );
  const products = db.prepare("SELECT id, price FROM products").all();
  const now = Date.now();
  for (let i = 0; i < 48; i++) {
    const product = products[(i * 7) % products.length];
    const daysAgo = (i * 5) % 30;
    const created = new Date(now - daysAgo * 86400000 - (i % 9) * 3600000).toISOString();
    insertOrder.run(product.id, CUSTOMERS[i % CUSTOMERS.length], 1 + (i % 4), product.price, created);
  }
  console.log("Seeded sample products and orders.");
}
