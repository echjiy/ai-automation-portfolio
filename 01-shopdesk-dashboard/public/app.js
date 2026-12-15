// ShopDesk front end — plain JavaScript, no framework.
const $ = (sel) => document.querySelector(sel);
const peso = (n) => "₱" + Number(n).toLocaleString("en-PH", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

let products = [];

async function api(path, options = {}) {
  const res = await fetch(path, {
    ...options,
    headers: { "Content-Type": "application/json" },
    body: options.body ? JSON.stringify(options.body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (res.status === 401 && path !== "/api/login") showLogin();
  if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);
  return data;
}

function toast(msg) {
  const t = $("#toast");
  t.textContent = msg;
  t.classList.add("show");
  setTimeout(() => t.classList.remove("show"), 2500);
}

// ---------- auth ----------
function showLogin() {
  $("#app-view").hidden = true;
  $("#login-view").hidden = false;
}

async function showApp() {
  const me = await api("/api/me");
  $("#user-name").textContent = me.name;
  $("#ai-mode").textContent = me.aiMode === "live" ? "AI: live" : "AI: demo mode";
  $("#login-view").hidden = true;
  $("#app-view").hidden = false;
  await refreshAll();
}

$("#login-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const form = new FormData(e.target);
  $("#login-error").textContent = "";
  try {
    await api("/api/login", { method: "POST", body: Object.fromEntries(form) });
    e.target.reset();
    await showApp();
  } catch (err) {
    $("#login-error").textContent = err.message;
  }
});

$("#logout").addEventListener("click", async () => {
  await api("/api/logout", { method: "POST" });
  showLogin();
});

// ---------- tabs ----------
document.querySelectorAll(".tab").forEach((btn) =>
  btn.addEventListener("click", () => {
    document.querySelectorAll(".tab").forEach((b) => b.classList.toggle("active", b === btn));
    for (const name of ["overview", "products", "orders"]) $(`#tab-${name}`).hidden = name !== btn.dataset.tab;
  })
);

// ---------- overview ----------
async function loadStats() {
  const s = await api("/api/stats");
  $("#kpi-revenue").textContent = peso(s.revenue);
  $("#kpi-orders").textContent = s.orders;
  $("#kpi-inventory").textContent = peso(s.inventoryValue);
  $("#kpi-low").textContent = s.lowStock.length;

  $("#low-stock").innerHTML = s.lowStock.length
    ? s.lowStock.map((p) => `<tr><td>${esc(p.sku)}</td><td>${esc(p.name)}</td><td class="num danger">${p.stock}</td><td class="num">${p.reorder_level}</td></tr>`).join("")
    : `<tr><td colspan="4" class="muted">All stock levels are healthy.</td></tr>`;

  $("#top-products").innerHTML = s.topProducts
    .map((p) => `<tr><td>${esc(p.name)}</td><td class="num">${p.units}</td><td class="num">${peso(p.revenue)}</td></tr>`)
    .join("");

  const max = Math.max(1, ...s.byCategory.map((c) => c.revenue));
  $("#category-bars").innerHTML = s.byCategory
    .map((c) => `<div class="bar-row"><span>${esc(c.category)}</span>
      <div class="bar"><div style="width:${(c.revenue / max) * 100}%"></div></div>
      <span class="num">${peso(c.revenue)}</span></div>`)
    .join("");
}

async function ask(question) {
  const box = $("#ask-result");
  box.innerHTML = `<p class="muted">Thinking…</p>`;
  try {
    const r = await api("/api/ask", { method: "POST", body: { question } });
    box.innerHTML = `<p>${esc(r.answer)}</p>` +
      (r.actions.length ? `<ul>${r.actions.map((a) => `<li>${esc(a)}</li>`).join("")}</ul>` : "");
  } catch (err) {
    box.innerHTML = `<p class="error">${esc(err.message)}</p>`;
  }
}

$("#ask-form").addEventListener("submit", (e) => {
  e.preventDefault();
  ask(e.target.question.value);
});
document.querySelectorAll(".chip").forEach((chip) =>
  chip.addEventListener("click", () => {
    $("#ask-form").question.value = chip.textContent;
    ask(chip.textContent);
  })
);

// ---------- products ----------
function renderProducts() {
  const q = $("#product-search").value.toLowerCase();
  const rows = products.filter((p) => `${p.sku} ${p.name} ${p.category}`.toLowerCase().includes(q));
  $("#products-body").innerHTML = rows
    .map((p) => `<tr>
      <td>${esc(p.sku)}</td><td>${esc(p.name)}</td><td>${esc(p.category)}</td>
      <td class="num">${peso(p.price)}</td>
      <td class="num ${p.stock <= p.reorder_level ? "danger" : ""}">${p.stock}</td>
      <td class="actions"><button class="ghost small" data-edit="${p.id}">Edit</button>
        <button class="ghost small danger" data-delete="${p.id}">Delete</button></td></tr>`)
    .join("");

  $("#categories").innerHTML = [...new Set(products.map((p) => p.category))].map((c) => `<option value="${esc(c)}">`).join("");
  $("#order-form").product_id.innerHTML = products
    .map((p) => `<option value="${p.id}" ${p.stock === 0 ? "disabled" : ""}>${esc(p.name)} — ${peso(p.price)} (${p.stock} in stock)</option>`)
    .join("");
}

async function loadProducts() {
  products = await api("/api/products");
  renderProducts();
}

function resetProductForm() {
  const f = $("#product-form");
  f.reset();
  f.id.value = "";
  $("#product-form-title").textContent = "Add product";
  $("#product-cancel").hidden = true;
  $("#product-error").textContent = "";
}

$("#product-search").addEventListener("input", renderProducts);
$("#product-cancel").addEventListener("click", resetProductForm);

$("#products-body").addEventListener("click", async (e) => {
  const editId = e.target.dataset.edit;
  const deleteId = e.target.dataset.delete;
  if (editId) {
    const p = products.find((x) => x.id === Number(editId));
    const f = $("#product-form");
    for (const key of ["id", "sku", "name", "category", "price", "stock", "reorder_level"]) f[key].value = p[key];
    $("#product-form-title").textContent = `Edit ${p.name}`;
    $("#product-cancel").hidden = false;
    f.scrollIntoView({ behavior: "smooth" });
  }
  if (deleteId) {
    const p = products.find((x) => x.id === Number(deleteId));
    if (!confirm(`Delete "${p.name}"? Its orders will be deleted too.`)) return;
    try {
      await api(`/api/products/${deleteId}`, { method: "DELETE" });
      toast("Product deleted");
      await refreshAll();
    } catch (err) { toast(err.message); }
  }
});

$("#product-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const data = Object.fromEntries(new FormData(e.target));
  const body = { ...data, price: Number(data.price), stock: Number(data.stock), reorder_level: Number(data.reorder_level) };
  try {
    if (data.id) await api(`/api/products/${data.id}`, { method: "PUT", body });
    else await api("/api/products", { method: "POST", body });
    toast(data.id ? "Product updated" : "Product added");
    resetProductForm();
    await refreshAll();
  } catch (err) {
    $("#product-error").textContent = err.message;
  }
});

// ---------- orders ----------
async function loadOrders() {
  const orders = await api("/api/orders");
  $("#orders-body").innerHTML = orders
    .map((o) => `<tr><td>${new Date(o.created_at).toLocaleDateString("en-PH")}</td><td>${esc(o.customer)}</td>
      <td>${esc(o.product)}</td><td class="num">${o.quantity}</td><td class="num">${peso(o.total)}</td></tr>`)
    .join("");
}

$("#order-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const data = Object.fromEntries(new FormData(e.target));
  $("#order-error").textContent = "";
  try {
    await api("/api/orders", { method: "POST", body: { ...data, product_id: Number(data.product_id), quantity: Number(data.quantity) } });
    toast("Order created — stock updated");
    e.target.reset();
    await refreshAll();
  } catch (err) {
    $("#order-error").textContent = err.message;
  }
});

async function refreshAll() {
  await Promise.all([loadStats(), loadProducts(), loadOrders()]);
}

// Start: try the existing session, otherwise show login.
showApp().catch(showLogin);
