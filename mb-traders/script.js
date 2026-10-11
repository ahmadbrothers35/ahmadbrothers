/* ============================================================
   MB TRADERS
   Gallery rendering, category filtering and the scroll reveal.
   No dependencies.
   ============================================================ */

/* ============================================================
   PRODUCTS
   ------------------------------------------------------------
   Edit this array to change the catalogue. `image` is optional —
   leave it out and the card falls back to the gradient tile with
   the item's initials. `c1` / `c2` drive that tile's colours.
   Prices are placeholders.
   ============================================================ */
const PRODUCTS = [
  {
    id: "keyboard",
    image: "images/wireless-keyboard.svg",
    name: "Wireless Keyboard",
    category: "Electronics",
    price: "Rs 4,250",
    short: "Slim Bluetooth keyboard, rechargeable, pairs with three devices.",
    c1: "#1d4ed8",
    c2: "#0e7490",
    initials: "WK",
  },
  {
    id: "fabric",
    image: "images/cotton-fabric.svg",
    name: "Cotton Fabric Roll",
    category: "Textiles",
    price: "Rs 1,180",
    short: "100% combed cotton, 140 GSM, plain weave, uncut rolls.",
    c1: "#7c3aed",
    c2: "#db2777",
    initials: "CF",
  },
  {
    id: "rice",
    image: "images/export-rice.svg",
    name: "Export Grade Rice",
    category: "Grocery",
    price: "Rs 92,000",
    short: "Basmati 40kg+ grain, sorted and graded, export packing.",
    c1: "#b45309",
    c2: "#ca8a04",
    initials: "ER",
  },
  {
    id: "cookware",
    image: "images/cookware-set.svg",
    name: "Stainless Cookware Set",
    category: "Home",
    price: "Rs 6,750",
    short: "Three-piece set, 202-grade steel, tri-ply base.",
    c1: "#0f766e",
    c2: "#22c55e",
    initials: "SC",
  },
  {
    id: "ledpanel",
    image: "images/led-panel.svg",
    name: "LED Panel 18W",
    category: "Lighting",
    price: "Rs 890",
    short: "18W recessed panel, 4000K, 5-year driver warranty.",
    c1: "#0369a1",
    c2: "#38bdf8",
    initials: "LP",
  },
  {
    id: "cartons",
    image: "images/corrugated-cartons.svg",
    name: "Corrugated Cartons",
    category: "Packaging",
    price: "Rs 165",
    short: "3-ply kraft, 12 x 10 x 8 in, flat packed.",
    c1: "#a16207",
    c2: "#f59e0b",
    initials: "CC",
  },
  {
    id: "chair",
    image: "images/office-chair.svg",
    name: "Office Task Chair",
    category: "Furniture",
    price: "Rs 8,900",
    short: "Mesh back, adjustable lumbar, 5-year frame warranty.",
    c1: "#4338ca",
    c2: "#818cf8",
    initials: "OC",
  },
  {
    id: "pump",
    image: "images/water-pump.svg",
    name: "Water Pump 1HP",
    category: "Hardware",
    price: "Rs 14,500",
    short: "1HP submersible, brass impeller, 25m head.",
    c1: "#9f1239",
    c2: "#f43f5e",
    initials: "WP",
  },
];

// ---------- Helpers ----------
const esc = (s) =>
  String(s).replace(/[&<>"']/g, (m) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  })[m]);

const thumb = (p) =>
  `<div class="p-thumb" style="--c1:${esc(p.c1)};--c2:${esc(p.c2)}">
     ${p.image
       ? `<img src="${esc(p.image)}" alt="${esc(p.name)}" loading="lazy" />`
       : `<span class="p-initials">${esc(p.initials)}</span>`}
     <span class="p-badge">${esc(p.category)}</span>
   </div>`;

/* ============================================================
   Gallery + category filter
   ============================================================ */
(function initGallery() {
  const grid = document.getElementById("pGrid");
  const filters = document.getElementById("filters");
  const emptyNote = document.getElementById("emptyNote");
  if (!grid || !filters || !emptyNote) return;

  let category = "All";

  const categories = ["All"].concat(
    Array.from(new Set(PRODUCTS.map((p) => p.category)))
  );

  // count per category, so the drawer can show how many sit behind each
  const countFor = (c) =>
    c === "All" ? PRODUCTS.length : PRODUCTS.filter((p) => p.category === c).length;

  // ---------- filters ----------
  filters.innerHTML = categories
    .map(
      (c) =>
        `<button class="filter" type="button" data-cat="${esc(c)}"
                 aria-pressed="${c === category}">${esc(c)}</button>`
    )
    .join("");

  // ---------- category side navigation (mobile) ----------
  const drawer = document.getElementById("catNav");
  const drawerList = document.getElementById("catNavList");
  const drawerToggle = document.getElementById("catNavToggle");
  const drawerClose = document.getElementById("catNavClose");
  const drawerBackdrop = document.getElementById("catNavBackdrop");
  const drawerCurrent = document.getElementById("catNavCurrent");

  if (drawerList) {
    drawerList.innerHTML = categories
      .map(
        (c) =>
          `<button class="cat-nav-item" type="button" data-cat="${esc(c)}"
                   aria-pressed="${c === category}">
             <span>${esc(c)}</span>
             <span class="cat-nav-count">${countFor(c)}</span>
           </button>`
      )
      .join("");
  }

  function markCategory(c) {
    filters.querySelectorAll(".filter").forEach((f) => {
      f.setAttribute("aria-pressed", String(f.dataset.cat === c));
    });
    if (drawerList) {
      drawerList.querySelectorAll(".cat-nav-item").forEach((b) => {
        b.setAttribute("aria-pressed", String(b.dataset.cat === c));
      });
    }
    if (drawerCurrent) drawerCurrent.textContent = c;
  }

  function setCategory(c) {
    category = c;
    markCategory(c);
    render();
  }

  // ---------- cards ----------
  function render() {
    const list =
      category === "All"
        ? PRODUCTS
        : PRODUCTS.filter((p) => p.category === category);

    // each card gets its own float period so they never line up
    grid.innerHTML = list
      .map(
        (p, i) => `
      <article class="p-card" style="--fd:${(-i * 0.55).toFixed(2)}s">
        ${thumb(p)}
        <div class="p-body">
          <h2>${esc(p.name)}</h2>
          <p>${esc(p.short)}</p>
          <div class="p-foot">
            <span class="p-price">${esc(p.price)}</span>
          </div>
        </div>
      </article>`
      )
      .join("");

    emptyNote.hidden = list.length > 0;
  }

  filters.addEventListener("click", (e) => {
    const btn = e.target.closest(".filter");
    if (btn) setCategory(btn.dataset.cat);
  });

  // ---------- drawer open / close ----------
  function openDrawer() {
    drawerBackdrop.hidden = false;
    drawerBackdrop.classList.add("is-open");
    // force a style flush so the slide transition actually runs; a
    // requestAnimationFrame would not fire in a background tab
    void drawer.offsetHeight;
    drawer.classList.add("is-open");
    drawerToggle.setAttribute("aria-expanded", "true");
    document.body.classList.add("has-cat-nav");
    drawerClose.focus();
  }

  function closeDrawer() {
    drawer.classList.remove("is-open");
    drawerBackdrop.classList.remove("is-open");
    document.body.classList.remove("has-cat-nav");
    drawerToggle.setAttribute("aria-expanded", "false");
    drawerToggle.focus();
    const finish = () => {
      if (!drawer.classList.contains("is-open")) drawerBackdrop.hidden = true;
      drawer.removeEventListener("transitionend", finish);
    };
    drawer.addEventListener("transitionend", finish);
    setTimeout(finish, 500);
  }

  if (drawer && drawerToggle && drawerClose && drawerBackdrop) {
    drawerToggle.addEventListener("click", openDrawer);
    drawerClose.addEventListener("click", closeDrawer);
    drawerBackdrop.addEventListener("click", closeDrawer);

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && drawer.classList.contains("is-open")) closeDrawer();
    });

    // choosing a category filters the grid and puts the drawer away
    drawerList.addEventListener("click", (e) => {
      const btn = e.target.closest(".cat-nav-item");
      if (!btn) return;
      setCategory(btn.dataset.cat);
      closeDrawer();
    });
  }

  markCategory(category);
  render();
})();

/* ============================================================
   Scroll reveal
   Marked only once script is running, so with JS off the content is
   simply visible. Falls back to a scroll listener where
   IntersectionObserver is missing.
   ============================================================ */
(function initReveal() {
  const targets = [...document.querySelectorAll(
    ".section-head, .p-card, .filters, .contact-link"
  )];
  if (!targets.length) return;

  document.body.classList.add("reveal-ready");

  // The CSS keys off `.reveal`, so the class has to be applied here or
  // the whole effect is a no-op.
  targets.forEach((el, i) => {
    el.classList.add("reveal");
    // cards already use --fd to stagger their float
    if (!el.classList.contains("p-card")) {
      el.style.transitionDelay = Math.min(i * 0.05, 0.4) + "s";
    }
  });

  /* Safety net. An observer can exist and still never call back — a
     background tab produces no frames, so the callback never runs and
     the content would stay at opacity 0. This reveals whatever is
     still hidden on the first scroll, and the final timer covers a
     page that is never scrolled at all. */
  const flush = () => {
    targets.forEach((el) => el.classList.add("is-in"));
    window.removeEventListener("scroll", flush);
  };

  if (!("IntersectionObserver" in window)) {
    window.addEventListener("scroll", flush, { passive: true });
    setTimeout(flush, 2500);
    return;
  }

  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-in");
        io.unobserve(entry.target);
      });
    },
    { threshold: 0.12, rootMargin: "0px 0px -40px 0px" }
  );

  targets.forEach((el) => io.observe(el));
  window.addEventListener("scroll", flush, { passive: true });
  setTimeout(flush, 2500);
})();