document.getElementById("year").textContent = new Date().getFullYear();

const grid = document.getElementById("productGrid");
const chipRow = document.getElementById("chipRow");
const countLabel = document.getElementById("countLabel");

let allProducts = [];
let activeCategory = "All";

async function loadProducts() {
  // Prefer a local draft saved from the admin panel (same-browser only),
  // otherwise fall back to the published products.json file.
  const draft = localStorage.getItem("pp_products_draft");
  if (draft) {
    try {
      return JSON.parse(draft);
    } catch (e) {
      /* fall through to fetch */
    }
  }
  const res = await fetch("products.json", { cache: "no-store" });
  if (!res.ok) throw new Error("Could not load products.json");
  return res.json();
}

function renderChips(products) {
  const categories = ["All", ...new Set(products.map((p) => p.category).filter(Boolean))];
  chipRow.innerHTML = "";
  categories.forEach((cat) => {
    const chip = document.createElement("button");
    chip.className = "chip" + (cat === activeCategory ? " active" : "");
    chip.textContent = cat;
    chip.addEventListener("click", () => {
      activeCategory = cat;
      renderChips(products);
      renderGrid(products);
    });
    chipRow.appendChild(chip);
  });
}

function renderGrid(products) {
  const filtered = activeCategory === "All"
    ? products
    : products.filter((p) => p.category === activeCategory);

  countLabel.textContent = filtered.length
    ? `${filtered.length} item${filtered.length > 1 ? "s" : ""} currently live`
    : "Nothing here yet";

  if (!filtered.length) {
    grid.innerHTML = `<div class="empty-state" style="grid-column:1/-1">
      <h3>No picks in this category yet</h3>
      <p>Check back soon — new deals are added every week.</p>
    </div>`;
    return;
  }

  grid.innerHTML = filtered.map((p) => {
    const discount = p.oldPrice && p.price
      ? Math.round(100 - (p.price / p.oldPrice) * 100)
      : null;
    return `
      <article class="card">
        <div class="card-media">
          ${p.badge ? `<span class="badge">${escapeHtml(p.badge)}</span>` : ""}
          <img src="${escapeAttr(p.image)}" alt="${escapeAttr(p.title)}" loading="lazy" />
        </div>
        <div class="card-body">
          <span class="card-cat">${escapeHtml(p.category || "General")}</span>
          <div class="card-title">${escapeHtml(p.title)}</div>
          <div class="price-row">
            <span class="price-now">₹${Number(p.price).toLocaleString("en-IN")}</span>
            ${p.oldPrice ? `<span class="price-old">₹${Number(p.oldPrice).toLocaleString("en-IN")}</span>` : ""}
            ${discount ? `<span style="color:#e1553f;font-size:.8rem;font-weight:600">${discount}% off</span>` : ""}
          </div>
          <a class="card-cta" href="${escapeAttr(p.link)}" target="_blank" rel="nofollow sponsored noopener">View on Amazon</a>
        </div>
      </article>`;
  }).join("");
}

function escapeHtml(str) {
  return String(str ?? "").replace(/[&<>"']/g, (c) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  }[c]));
}
function escapeAttr(str) { return escapeHtml(str); }

loadProducts()
  .then((products) => {
    allProducts = products;
    renderChips(products);
    renderGrid(products);
  })
  .catch((err) => {
    countLabel.textContent = "Could not load products right now.";
    console.error(err);
  });

/* ---------------------------------------------------------------
   Hidden admin entry point.
   Click the footer "© Pick & Pocket" text 5 times within 3 seconds
   to open the admin panel. It is intentionally not linked anywhere
   else on the site.
--------------------------------------------------------------- */
(function hiddenAdminTrigger() {
  const mark = document.getElementById("secretMark");
  let clicks = 0;
  let timer = null;

  mark.addEventListener("click", () => {
    clicks += 1;
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => { clicks = 0; }, 3000);

    if (clicks >= 5) {
      clicks = 0;
      window.location.href = "admin.html";
    }
  });
})();
