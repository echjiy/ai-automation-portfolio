// Mobile menu, footer year, and the contact form.
document.getElementById("year").textContent = new Date().getFullYear();

const toggle = document.querySelector(".menu-toggle");
const links = document.getElementById("nav-links");
toggle.addEventListener("click", () => {
  const open = links.classList.toggle("open");
  toggle.setAttribute("aria-expanded", String(open));
});
links.addEventListener("click", (e) => {
  if (e.target.tagName === "A") {
    links.classList.remove("open");
    toggle.setAttribute("aria-expanded", "false");
  }
});

const form = document.getElementById("contact-form");
const status = document.getElementById("form-status");

function showError(input, message) {
  input.setAttribute("aria-invalid", "true");
  let msg = input.parentElement.querySelector(".field-error");
  if (!msg) {
    msg = document.createElement("span");
    msg.className = "field-error";
    input.parentElement.appendChild(msg);
  }
  msg.textContent = message;
}

function clearErrors() {
  form.querySelectorAll("[aria-invalid]").forEach((el) => el.removeAttribute("aria-invalid"));
  form.querySelectorAll(".field-error").forEach((el) => el.remove());
}

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  clearErrors();
  status.className = "";
  const data = Object.fromEntries(new FormData(form));

  let valid = true;
  if (!data.name.trim()) { showError(form.name, "Please enter your name."); valid = false; }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email.trim())) { showError(form.email, "Please enter a valid email."); valid = false; }
  if (data.message.trim().length < 5) { showError(form.message, "Please tell us a bit more."); valid = false; }
  if (!valid) return;

  const button = form.querySelector("button");
  button.disabled = true;
  button.textContent = "Sending…";
  try {
    const res = await fetch(window.LEAD_WEBHOOK_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...data, source: "website-contact-form" }),
    });
    const body = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(body.error || "Something went wrong.");
    form.reset();
    status.textContent = body.message || "Thanks! We'll be in touch soon.";
    status.className = "success";
  } catch (err) {
    status.textContent = err.message === "Failed to fetch"
      ? "We couldn't send your message right now. Please message us on Facebook or try again later."
      : err.message;
    status.className = "error";
  } finally {
    button.disabled = false;
    button.textContent = "Send message";
  }
});
