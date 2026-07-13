/* ---------------------------------------------------------------
   Change credentials here if you ever want to update them.
   NOTE: this is a client-side check only (see README) — good
   enough to keep the page out of casual reach, not a real login
   system, since a static GitHub Pages site has no server/database.
--------------------------------------------------------------- */
const ADMIN_USER = "admin";
const ADMIN_PASS = "Amazon@1992";

const SESSION_KEY = "pp_admin_session";
const DRAFT_KEY = "pp_products_draft";

const loginBox = document.getElementById("loginBox");
const panel = document.getElementById("panel");
const loginError = document.getElementById("loginError");

function isLoggedIn() {
  return sessionStorage.getItem(SESSION_KEY) === "1";
}

function showPanel() {
  loginBox.style.display = "none";
  panel.style.display = "block";
  initPanel();
}

if (isLoggedIn()) showPanel();

document.getElementById("loginBtn").addEventListener("click", attemptLogin);
document.getElementById("passInput").addEventListener("keydown", (e) => {
  if (e.key === "Enter") attemptLogin();
});

function attemptLogin() {
  const user = document.getElementById("userInput").value.trim();
  const pass = document.getElementById("passInput").value;
  if (user === ADMIN_USER && pass === ADMIN_PASS) {
    sessionStorage.setItem(SESSION_KEY, "1");
    loginError.style.display = "none";
    showPanel();
  } else {
    loginError.style.display = "block";
  }
}

document.getElementById("logoutBtn").addEventListener("click", () => {
  sessionStorage.removeItem(SESSION_KEY);
  window.location.href = "index.html";
});

/* ---------------------------------------------------------------
   Product management
--------------------------------------------------------------- */
let products = [];
let editingId = null;

async function initPanel() {
  products = await loadDraftOrLive();
  renderList();

  document.getElementById("saveBtn").addEventListener("click", saveProduct);
  document.getElementById("cancelEditBtn").addEventListener("click", cancelEdit);
  document.getElementById("exportBtn").addEventListener("click", exportJson);
  document.getElementById("resetBtn").addEventListener("click", reloadLive);
  document.getElementById("importBtn").addEventListener("click", () => fileInput.click());
  document.getElementById("fileInput").addEventListener("change", importJson);
}

async function loadDraftOrLive() {
  const draft = localStorage.getItem(DRAFT_KEY);
  if (draft) {
    try { return JSON.parse(draft); } catch (e) { /* ignore */ }
  }
  try {
    const res = await fetch("products.json", { cache: "no-store" });
    return await res.json();
  } catch (e) {
    return [];
  }
}

function persistDraft() {
  localStorage.setItem(DRAFT_KEY, JSON.stringify(products));
}

function renderList() {
  const list = document.getElementById("productList");
  document.getElementById("countTag").textContent = products.length;

  if (!products.length) {
    list.innerHTML = `<p style="color:#888">No products yet — add your first one above.</p>`;
    return;
  }

  list.innerHTML = products.map((p) => `
    <div class="list-row">
      <img src="${escapeAttr(p.image)}" alt="" />
      <div class="info">
        <strong>${escapeHtml(p.title)}</strong>
        <span>${escapeHtml(p.category || "—")} · ₹${p.price ?? "—"}${p.oldPrice ? ` (was ₹${p.oldPrice})` : ""}</span>
      </div>
      <div class="row-actions">
        <button class="icon-btn" data-edit="${p.id}">Edit</button>
        <button class="icon-btn danger" data-delete="${p.id}">Delete</button>
      </div>
    </div>
  `).join("");

  list.querySelectorAll("[data-edit]").forEach((btn) =>
    btn.addEventListener("click", () => editProduct(btn.dataset.edit)));
  list.querySelectorAll("[data-delete]").forEach((btn) =>
    btn.addEventListener("click", () => deleteProduct(btn.dataset.delete)));
}

function readForm() {
  return {
    title: document.getElementById("f_title").value.trim(),
    category: document.getElementById("f_category").value.trim(),
    badge: document.getElementById("f_badge").value.trim(),
    price: Number(document.getElementById("f_price").value) || 0,
    oldPrice: document.getElementById("f_oldPrice").value
      ? Number(document.getElementById("f_oldPrice").value) : null,
    image: document.getElementById("f_image").value.trim(),
    link: document.getElementById("f_link").value.trim(),
  };
}

function clearForm() {
  ["f_title", "f_category", "f_badge", "f_price", "f_oldPrice", "f_image", "f_link"]
    .forEach((id) => document.getElementById(id).value = "");
}

function saveProduct() {
  const data = readForm();
  if (!data.title || !data.image || !data.link || !data.price) {
    alert("Please fill in at least title, price, image URL and affiliate link.");
    return;
  }

  if (editingId) {
    const idx = products.findIndex((p) => p.id === editingId);
    if (idx > -1) products[idx] = { ...products[idx], ...data };
  } else {
    products.push({ id: "p_" + Date.now(), ...data });
  }

  persistDraft();
  renderList();
  cancelEdit();
}

function editProduct(id) {
  const p = products.find((p) => p.id === id);
  if (!p) return;
  editingId = id;
  document.getElementById("f_title").value = p.title || "";
  document.getElementById("f_category").value = p.category || "";
  document.getElementById("f_badge").value = p.badge || "";
  document.getElementById("f_price").value = p.price || "";
  document.getElementById("f_oldPrice").value = p.oldPrice || "";
  document.getElementById("f_image").value = p.image || "";
  document.getElementById("f_link").value = p.link || "";
  document.getElementById("formTitle").textContent = "Edit product";
  document.getElementById("cancelEditBtn").style.display = "inline-flex";
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function cancelEdit() {
  editingId = null;
  clearForm();
  document.getElementById("formTitle").textContent = "Add a product";
  document.getElementById("cancelEditBtn").style.display = "none";
}

function deleteProduct(id) {
  if (!confirm("Delete this product?")) return;
  products = products.filter((p) => p.id !== id);
  persistDraft();
  renderList();
}

function exportJson() {
  const blob = new Blob([JSON.stringify(products, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "products.json";
  a.click();
  URL.revokeObjectURL(url);
}

async function reloadLive() {
  if (!confirm("This discards local changes and reloads the published products.json. Continue?")) return;
  localStorage.removeItem(DRAFT_KEY);
  products = await loadDraftOrLive();
  renderList();
}

function importJson(e) {
  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const parsed = JSON.parse(reader.result);
      if (!Array.isArray(parsed)) throw new Error("not an array");
      products = parsed;
      persistDraft();
      renderList();
    } catch (err) {
      alert("That file doesn't look like a valid products.json");
    }
  };
  reader.readAsText(file);
  e.target.value = "";
}

function escapeHtml(str) {
  return String(str ?? "").replace(/[&<>"']/g, (c) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  }[c]));
}
function escapeAttr(str) { return escapeHtml(str); }
