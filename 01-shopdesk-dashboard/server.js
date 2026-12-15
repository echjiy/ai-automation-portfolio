// ShopDesk — internal inventory & orders dashboard for a small shop.
import express from "express";
import { randomBytes } from "node:crypto";
import { db, seed, verifyPassword } from "./db.js";
import { LIVE, askJSON } from "./ai.js";

seed();
const app = express();
const PORT = Number(process.env.PORT) || 3001;

app.use(express.json({ limit: "100kb" }));
app.use(express.static("public"));

// ---------- auth (in-memory sessions, HttpOnly cookie) ----------
const sessions = new Map(); // token -> { userId, expires }
const SESSION_MS = 8 * 60 * 60 * 1000;
const loginAttempts = new Map(); // ip -> { count, resetAt }

function getCookie(req, name) {
  const header = req.headers.cookie || "";
  for (const part of header.split(";")) {
    const [k, ...v] = part.trim().split("=");
    if (k === name) return decodeURIComponent(v.join("="));
  }
  return null;
}

function requireAuth(req, res, next) {
  const token = getCookie(req, "sid");
  const session = token && sessions.get(token);
  if (!session || session.expires < Date.now()) {
    if (token) sessions.delete(token);
    return res.status(401).json({ error: "Please log in." });
  }
  req.user = db.prepare("SELECT id, email, name FROM users WHERE id = ?").get(session.userId);
  next();
}

app.post("/api/login", (req, res) => {
  const ip = req.ip;
  const attempt = loginAttempts.get(ip) || { count: 0, resetAt: Date.now() + 15 * 60000 };
  if (attempt.resetAt < Date.now()) Object.assign(attempt, { count: 0, resetAt: Date.now() + 15 * 60000 });
  if (attempt.count >= 5) return res.status(429).json({ error: "Too many attempts. Try again in 15 minutes." });

  const { email, password } = req.body || {};
  const user = typeof email === "string" && db.prepare("SELECT * FROM users WHERE email = ?").get(email.trim().toLowerCase());
  if (!user || typeof password !== "string" || !verifyPassword(password, user.password_hash)) {
    attempt.count++;
    loginAttempts.set(ip, attempt);
    return res.status(401).json({ error: "Wrong email or password." });
  }
  loginAttempts.delete(ip);
  const token = randomBytes(32).toString("hex");
  sessions.set(token, { userId: user.id, expires: Date.now() + SESSION_MS });
  res.cookie("sid", token, { httpOnly: true, sameSite: "lax", maxAge: SESSION_MS });
  res.json({ name: user.name, email: user.email });
});

app.post("/api/logout", (req, res) => {
  const token = getCookie(req, "sid");
  if (token) sessions.delete(token);
  res.clearCookie("sid");
  res.json({ ok: true });
});

app.get("/api/me", requireAuth, (req, res) => res.json({ ...req.user, aiMode: LIVE ? "live" : "demo" }));

// ---------- validation helper ----------
function validateProduct(body) {
  const errors = [];
  const p = {
    sku: String(body.sku ?? "").trim().toUpperCase(),
    name: String(body.name ?? "").trim(),
    category: String(body.category ?? "").trim(),
    price: Number(body.price),
    stock: Number(body.stock),
    reorder_level: Number(body.reorder_level ?? 10),
  };
  if (!/^[A-Z0-9-]{2,20}$/.test(p.sku)) errors.push("SKU must be 2–20 letters, numbers or dashes.");
  if (!p.name || p.name.length > 100) errors.push("Name is required (max 100 characters).");
  if (!p.category || p.category.length > 50) errors.push("Category is required.");
  if (!Number.isFinite(p.price) || p.price < 0) errors.push("Price must be 0 or more.");
  if (!Number.isInteger(p.stock) || p.stock < 0) errors.push("Stock must be a whole number, 0 or more.");
  if (!Number.isInteger(p.reorder_level) || p.reorder_level < 0) errors.push("Reorder level must be a whole number.");
  return { p, errors };
}

// ---------- products ----------
app.get("/api/products", requireAuth, (req, res) => {
  res.json(db.prepare("SELECT * FROM products ORDER BY category, name").all());
});

app.post("/api/products", requireAuth, (req, res) => {
  const { p, errors } = validateProduct(req.body);
  if (errors.length) return res.status(400).json({ error: errors.join(" ") });
  try {
    const r = db.prepare(
      "INSERT INTO products (sku, name, category, price, stock, reorder_level) VALUES (?, ?, ?, ?, ?, ?)"
    ).run(p.sku, p.name, p.category, p.price, p.stock, p.reorder_level);
    res.status(201).json({ id: Number(r.lastInsertRowid), ...p });
  } catch (e) {
    if (String(e.message).includes("UNIQUE")) return res.status(409).json({ error: "That SKU already exists." });
    throw e;
  }
});

app.put("/api/products/:id", requireAuth, (req, res) => {
  const { p, errors } = validateProduct(req.body);
  if (errors.length) return res.status(400).json({ error: errors.join(" ") });
  try {
    const r = db.prepare(
      "UPDATE products SET sku=?, name=?, category=?, price=?, stock=?, reorder_level=? WHERE id=?"
    ).run(p.sku, p.name, p.category, p.price, p.stock, p.reorder_level, Number(req.params.id));
    if (r.changes === 0) return res.status(404).json({ error: "Product not found." });
    res.json({ id: Number(req.params.id), ...p });
  } catch (e) {
    if (String(e.message).includes("UNIQUE")) return res.status(409).json({ error: "That SKU already exists." });
    throw e;
  }
});

app.delete("/api/products/:id", requireAuth, (req, res) => {
  const r = db.prepare("DELETE FROM products WHERE id = ?").run(Number(req.params.id));
  if (r.changes === 0) return res.status(404).json({ error: "Product not found." });
  res.json({ ok: true });
});

// ---------- orders ----------
app.get("/api/orders", requireAuth, (req, res) => {
  res.json(db.prepare(`
    SELECT o.id, o.customer, o.quantity, o.unit_price, o.created_at,
           p.name AS product, p.sku, o.quantity * o.unit_price AS total
    FROM orders o JOIN products p ON p.id = o.product_id
    ORDER BY o.created_at DESC LIMIT 100
  `).all());
});

app.post("/api/orders", requireAuth, (req, res) => {
  const productId = Number(req.body?.product_id);
  const quantity = Number(req.body?.quantity);
  const customer = String(req.body?.customer ?? "").trim();
  if (!customer || customer.length > 80) return res.status(400).json({ error: "Customer name is required." });
  if (!Number.isInteger(quantity) || quantity < 1) return res.status(400).json({ error: "Quantity must be 1 or more." });

  const product = db.prepare("SELECT * FROM products WHERE id = ?").get(productId);
  if (!product) return res.status(404).json({ error: "Product not found." });

  // Decrease stock and record the order together, so stock never goes negative.
  db.exec("BEGIN");
  try {
    const upd = db.prepare("UPDATE products SET stock = stock - ? WHERE id = ? AND stock >= ?")
      .run(quantity, productId, quantity);
    if (upd.changes === 0) {
      db.exec("ROLLBACK");
      return res.status(409).json({ error: `Only ${product.stock} in stock.` });
    }
    const r = db.prepare(
      "INSERT INTO orders (product_id, customer, quantity, unit_price, created_at) VALUES (?, ?, ?, ?, ?)"
    ).run(productId, customer, quantity, product.price, new Date().toISOString());
    db.exec("COMMIT");
    res.status(201).json({ id: Number(r.lastInsertRowid) });
  } catch (e) {
    db.exec("ROLLBACK");
    throw e;
  }
});

// ---------- stats ----------
function getStats() {
  const since = new Date(Date.now() - 30 * 86400000).toISOString();
  const totals = db.prepare(
    "SELECT COUNT(*) AS orders, COALESCE(SUM(quantity * unit_price), 0) AS revenue FROM orders WHERE created_at >= ?"
  ).get(since);
  const lowStock = db.prepare(
    "SELECT sku, name, stock, reorder_level FROM products WHERE stock <= reorder_level ORDER BY stock"
  ).all();
  const topProducts = db.prepare(`
    SELECT p.name, SUM(o.quantity) AS units, SUM(o.quantity * o.unit_price) AS revenue
    FROM orders o JOIN products p ON p.id = o.product_id
    WHERE o.created_at >= ? GROUP BY p.id ORDER BY revenue DESC LIMIT 5
  `).all(since);
  const byCategory = db.prepare(`
    SELECT p.category, SUM(o.quantity * o.unit_price) AS revenue
    FROM orders o JOIN products p ON p.id = o.product_id
    WHERE o.created_at >= ? GROUP BY p.category ORDER BY revenue DESC
  `).all(since);
  const inventoryValue = db.prepare("SELECT COALESCE(SUM(price * stock), 0) AS v FROM products").get().v;
  return { ...totals, inventoryValue, lowStock, topProducts, byCategory };
}

app.get("/api/stats", requireAuth, (req, res) => res.json(getStats()));

// ---------- AI: ask questions about the business ----------
// Claude only sees a read-only summary of the data. It never writes SQL or changes anything.
const insightSchema = {
  type: "object",
  properties: {
    answer: { type: "string", description: "Direct answer in 2-4 sentences, plain language." },
    actions: { type: "array", items: { type: "string" }, description: "Up to 3 concrete next steps." },
  },
  required: ["answer", "actions"],
  additionalProperties: false,
};

function demoInsight(question, stats) {
  const low = stats.lowStock.map((p) => `${p.name} (${p.stock} left)`).join(", ") || "none";
  const top = stats.topProducts[0];
  return {
    answer:
      `[Demo mode: rule-based answer, not Claude] In the last 30 days you had ${stats.orders} orders worth ` +
      `₱${stats.revenue.toLocaleString()}. Your best seller is ${top ? top.name : "n/a"}. ` +
      `Items at or below reorder level: ${low}.`,
    actions: stats.lowStock.slice(0, 3).map((p) => `Reorder ${p.name} — at ${p.stock}, reorder level is ${p.reorder_level}.`),
  };
}

app.post("/api/ask", requireAuth, async (req, res) => {
  const question = String(req.body?.question ?? "").trim();
  if (!question || question.length > 500) return res.status(400).json({ error: "Ask a question (max 500 characters)." });

  const stats = getStats();
  if (!LIVE) return res.json({ ...demoInsight(question, stats), mode: "demo" });

  const products = db.prepare("SELECT sku, name, category, price, stock, reorder_level FROM products").all();
  try {
    const result = await askJSON({
      system:
        "You are an operations analyst for a small Philippine retail shop. Answer only from the data provided. " +
        "If the data cannot answer the question, say so. Currency is PHP (₱). Be concise and practical.",
      content:
        `Data (last 30 days):\n${JSON.stringify({ stats, products })}\n\n` +
        `Question: ${question}`,
      schema: insightSchema,
    });
    res.json({ ...result, mode: "live" });
  } catch (e) {
    console.error("AI error:", e.message);
    res.status(502).json({ error: "The AI assistant is unavailable right now. Your data is unaffected." });
  }
});

// ---------- errors ----------
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: "Something went wrong." });
});

app.listen(PORT, () => {
  console.log(`ShopDesk running at http://localhost:${PORT}  (AI mode: ${LIVE ? "live" : "demo"})`);
});
