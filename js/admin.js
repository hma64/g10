/**
 * admin.js — GCA styMode Admin Dashboard
 * Password: GCA@admin2025
 *
 * Features:
 *  - Password-protected login
 *  - Add products (all fields, category dropdown from Firestore)
 *  - Delete products
 *  - Add / delete categories
 *  - Add / delete ad messages
 */

import { initializeApp, getApps } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import {
  getFirestore, collection, onSnapshot, addDoc, deleteDoc,
  doc, query, orderBy, serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { firebaseConfig } from "./firebase-config.js";

const ADMIN_PASSWORD = "GCA@admin2025";

const app = getApps().length ? getApps()[0] : initializeApp(firebaseConfig);
const db  = getFirestore(app);

/* ─── DOM ─────────────────────────────────────────────── */
const openAdminBtn    = document.getElementById("openAdminBtn");
const adminDim        = document.getElementById("adminDim");
const adminModal      = document.getElementById("adminModal");
const adminCloseBtn   = document.getElementById("adminCloseBtn");
const adminLoginView  = document.getElementById("adminLoginView");
const adminBodyView   = document.getElementById("adminBodyView");
const adminPwInput    = document.getElementById("adminPwInput");
const adminPwBtn      = document.getElementById("adminPwBtn");
const adminPwError    = document.getElementById("adminPwError");

/* Mobile menu button also opens admin */
const mobileMenuDim    = document.getElementById("mobileMenuDim");
const mobileMenuDrawer = document.getElementById("mobileMenuDrawer");
const menuBtn          = document.getElementById("menuBtn");
const closeMobileMenu  = document.getElementById("closeMobileMenu");


/* ─── PASSWORD EYE TOGGLE ─────────────────────────────── */
(function() {
  const pwInput = document.getElementById("adminPwInput");
  const pwWrap  = pwInput?.parentElement;
  if (!pwInput || !pwWrap) return;

  // Make wrapper relative
  pwWrap.style.position = "relative";
  pwWrap.style.display  = pwWrap.style.display || "block";

  const eyeBtn = document.createElement("button");
  eyeBtn.type = "button";
  eyeBtn.setAttribute("aria-label", "Afficher/masquer le mot de passe");
  eyeBtn.style.cssText = `
    position:absolute; right:10px; top:50%; transform:translateY(-50%);
    background:none; border:none; cursor:pointer; padding:4px;
    color:#888; display:flex; align-items:center;
  `;
  eyeBtn.innerHTML = `<svg id="eyeIcon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="18" height="18">
    <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/>
    <circle cx="12" cy="12" r="3"/>
  </svg>`;
  pwWrap.appendChild(eyeBtn);

  eyeBtn.addEventListener("click", () => {
    const show = pwInput.type === "password";
    pwInput.type = show ? "text" : "password";
    eyeBtn.innerHTML = show
      ? `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="18" height="18">
          <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94"/>
          <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19"/>
          <line x1="1" y1="1" x2="23" y2="23"/>
        </svg>`
      : `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="18" height="18">
          <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/>
          <circle cx="12" cy="12" r="3"/>
        </svg>`;
    pwInput.focus();
  });
})();

/* ─── MOBILE MENU ──────────────────────────────────────── */
function openMobileMenu() {
  mobileMenuDrawer?.classList.add("open");
  mobileMenuDim?.classList.add("show");
}
function closeMobileMenuFn() {
  mobileMenuDrawer?.classList.remove("open");
  mobileMenuDim?.classList.remove("show");
}

menuBtn?.addEventListener("click", openMobileMenu);
closeMobileMenu?.addEventListener("click", closeMobileMenuFn);
mobileMenuDim?.addEventListener("click", closeMobileMenuFn);

// Close when clicking nav links
mobileMenuDrawer?.querySelectorAll("a").forEach(a =>
  a.addEventListener("click", closeMobileMenuFn)
);

/* ─── ADMIN OPEN / CLOSE ──────────────────────────────── */
function openAdmin() {
  closeMobileMenuFn();
  adminModal?.classList.add("open");
  adminDim?.classList.add("show");
  // Check if already authenticated this session
  if (sessionStorage.getItem("gca_admin_auth") === "1") {
    showAdminBody();
  }
}
function closeAdmin() {
  adminModal?.classList.remove("open");
  adminDim?.classList.remove("show");
}

openAdminBtn?.addEventListener("click", openAdmin);
adminCloseBtn?.addEventListener("click", closeAdmin);
adminDim?.addEventListener("click", closeAdmin);

/* ─── LOGIN ────────────────────────────────────────────── */
adminPwBtn?.addEventListener("click", tryLogin);
adminPwInput?.addEventListener("keydown", e => { if (e.key === "Enter") tryLogin(); });

function tryLogin() {
  if (!adminPwInput) return;
  if (adminPwInput.value === ADMIN_PASSWORD) {
    sessionStorage.setItem("gca_admin_auth", "1");
    adminPwInput.value = "";
    if (adminPwError) adminPwError.textContent = "";
    showAdminBody();
  } else {
    if (adminPwError) adminPwError.textContent = "Mot de passe incorrect.";
    adminPwInput.focus();
  }
}

function showAdminBody() {
  if (adminLoginView) adminLoginView.style.display = "none";
  if (adminBodyView)  adminBodyView.classList.add("visible");
  initAdminData();
}

/* ─── TABS ─────────────────────────────────────────────── */
let adminInitialized = false;
document.querySelectorAll(".admin-tab").forEach(tab => {
  tab.addEventListener("click", () => {
    document.querySelectorAll(".admin-tab").forEach(t => t.classList.remove("active"));
    document.querySelectorAll(".admin-panel").forEach(p => p.classList.remove("active"));
    tab.classList.add("active");
    const target = document.getElementById(tab.dataset.panel);
    if (target) target.classList.add("active");
  });
});

/* ─── DATA INIT ────────────────────────────────────────── */
let allCategories = [];
let allProducts   = [];

function initAdminData() {
  if (adminInitialized) return;
  adminInitialized = true;

  // Listen to categories
  onSnapshot(
    query(collection(db, "categories"), orderBy("order", "asc")),
    snap => {
      allCategories = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      renderCategoryDropdown();
      renderCatList();
    },
    () => {
      // no categories collection yet — still populate product categories
      onSnapshot(collection(db, "products"), snap => {
        const cats = new Set();
        snap.forEach(d => {
          const cat = d.data().category || d.data().Category || "";
          if (cat) cats.add(cat.trim());
        });
        allCategories = [...cats].map(name => ({ name }));
        renderCategoryDropdown();
      });
    }
  );

  // Listen to products
  onSnapshot(collection(db, "products"), snap => {
    allProducts = snap.docs.map(d => ({ id: d.id, ...d.data() }));
    renderProductList();
  });

  // Listen to ads
  onSnapshot(collection(db, "ad"), snap => {
    renderAdList(snap.docs.map(d => ({ id: d.id, ...d.data() })));
  });
}

/* ─── CATEGORY DROPDOWN (for add-product form) ────────── */
function renderCategoryDropdown() {
  const sel = document.getElementById("adminProductCategory");
  if (!sel) return;
  const prev = sel.value;
  sel.innerHTML = '<option value="">-- Choisir une catégorie --</option>';
  allCategories.forEach(cat => {
    const opt = document.createElement("option");
    opt.value       = cat.name;
    opt.textContent = cat.name;
    if (cat.name === prev) opt.selected = true;
    sel.appendChild(opt);
  });
  // Also allow typing a new one
  const other = document.createElement("option");
  other.value = "__new__";
  other.textContent = "➕ Nouvelle catégorie...";
  sel.appendChild(other);
}

const adminProductCategory = document.getElementById("adminProductCategory");
const adminNewCatWrap      = document.getElementById("adminNewCatWrap");
adminProductCategory?.addEventListener("change", () => {
  if (adminNewCatWrap)
    adminNewCatWrap.style.display = adminProductCategory.value === "__new__" ? "block" : "none";
});

/* ─── ADD PRODUCT ──────────────────────────────────────── */
const addProductForm   = document.getElementById("addProductForm");
const addProductStatus = document.getElementById("addProductStatus");

addProductForm?.addEventListener("submit", async e => {
  e.preventDefault();
  const btn = addProductForm.querySelector("button[type=submit]");
  btn.disabled = true;
  if (addProductStatus) { addProductStatus.textContent = "Enregistrement…"; addProductStatus.className = "admin-status"; }

  const catSel = document.getElementById("adminProductCategory");
  let category = catSel?.value || "";
  if (category === "__new__") {
    category = document.getElementById("adminNewCatInput")?.value.trim() || "";
  }

  const colors = document.getElementById("adminProductColors")?.value
    .split(",").map(s => s.trim()).filter(Boolean) || [];
  const images = document.getElementById("adminProductImages")?.value
    .split("\n").map(s => s.trim()).filter(Boolean) || [];
  const data = {
    name:        document.getElementById("adminProductName")?.value.trim()        || "",
    price:       Number(document.getElementById("adminProductPrice")?.value)      || 0,
    image:       document.getElementById("adminProductImage")?.value.trim()       || "",
    description: document.getElementById("adminProductDesc")?.value.trim()        || "",
    tag:         document.getElementById("adminProductTag")?.value.trim()         || "",
    category,
    colors,
    images: images.length ? images : [],
    createdAt: serverTimestamp(),
  };

  try {
    await addDoc(collection(db, "products"), data);
    if (addProductStatus) { addProductStatus.textContent = "✓ Produit ajouté !"; addProductStatus.className = "admin-status ok"; }
    addProductForm.reset();
    if (adminNewCatWrap) adminNewCatWrap.style.display = "none";
  } catch (err) {
    if (addProductStatus) { addProductStatus.textContent = "Erreur: " + err.message; addProductStatus.className = "admin-status error"; }
  } finally {
    btn.disabled = false;
  }
});

/* ─── PRODUCT LIST ─────────────────────────────────────── */
function renderProductList() {
  const list = document.getElementById("adminProductList");
  if (!list) return;
  list.innerHTML = "";
  if (!allProducts.length) {
    list.innerHTML = '<p style="color:var(--text-soft);font-size:0.85rem;text-align:center;padding:16px">Aucun produit.</p>';
    return;
  }
  allProducts.forEach(p => {
    const row = document.createElement("div");
    row.className = "admin-product-row";
    row.innerHTML = `
      <img src="${escH(p.image || '')}" alt="" onerror="this.src=''" />
      <div>
        <div class="admin-product-name">${escH(p.name || "—")}</div>
        <div class="admin-product-price">${escH(p.category || "")} · ${Number(p.price||0)} DT ${p.tag ? "· " + escH(p.tag) : ""}</div>
      </div>
      <button class="admin-del-btn" data-id="${escH(p.id)}">Supprimer</button>
    `;
    list.appendChild(row);
  });
  list.querySelectorAll(".admin-del-btn").forEach(btn => {
    btn.addEventListener("click", async () => {
      if (!confirm("Supprimer ce produit ?")) return;
      btn.disabled = true;
      try {
        await deleteDoc(doc(db, "products", btn.dataset.id));
      } catch (err) {
        alert("Erreur: " + err.message);
        btn.disabled = false;
      }
    });
  });
}

/* ─── CATEGORY LIST ────────────────────────────────────── */
const addCatForm   = document.getElementById("addCatForm");
const addCatStatus = document.getElementById("addCatStatus");

addCatForm?.addEventListener("submit", async e => {
  e.preventDefault();
  const btn = addCatForm.querySelector("button[type=submit]");
  btn.disabled = true;
  if (addCatStatus) { addCatStatus.textContent = "Enregistrement…"; addCatStatus.className = "admin-status"; }

  const data = {
    name:     document.getElementById("adminCatName")?.value.trim()     || "",
    slug:     document.getElementById("adminCatSlug")?.value.trim()     || "",
    subtitle: document.getElementById("adminCatSubtitle")?.value.trim() || "",
    count:    document.getElementById("adminCatCount")?.value.trim()    || "",
    image:    document.getElementById("adminCatImage")?.value.trim()    || "",
    order:    Number(document.getElementById("adminCatOrder")?.value)   || 99,
  };

  try {
    await addDoc(collection(db, "categories"), data);
    if (addCatStatus) { addCatStatus.textContent = "✓ Catégorie ajoutée !"; addCatStatus.className = "admin-status ok"; }
    addCatForm.reset();
  } catch (err) {
    if (addCatStatus) { addCatStatus.textContent = "Erreur: " + err.message; addCatStatus.className = "admin-status error"; }
  } finally {
    btn.disabled = false;
  }
});

function renderCatList() {
  const list = document.getElementById("adminCatList");
  if (!list) return;
  list.innerHTML = "";
  if (!allCategories.length) {
    list.innerHTML = '<p style="color:var(--text-soft);font-size:0.85rem;text-align:center;padding:16px">Aucune catégorie.</p>';
    return;
  }
  allCategories.forEach(cat => {
    if (!cat.id) return;
    const row = document.createElement("div");
    row.className = "admin-product-row";
    row.style.gridTemplateColumns = "1fr auto";
    row.innerHTML = `
      <div>
        <div class="admin-product-name">${escH(cat.name || "—")}</div>
        <div class="admin-product-price">${cat.subtitle ? escH(cat.subtitle) + " · " : ""}Ordre: ${cat.order ?? "—"}</div>
      </div>
      <button class="admin-del-btn" data-id="${escH(cat.id)}">Supprimer</button>
    `;
    list.appendChild(row);
    row.querySelector(".admin-del-btn").addEventListener("click", async () => {
      if (!confirm("Supprimer cette catégorie ?")) return;
      try { await deleteDoc(doc(db, "categories", cat.id)); }
      catch (err) { alert("Erreur: " + err.message); }
    });
  });
}

/* ─── ADS ──────────────────────────────────────────────── */
const addAdForm   = document.getElementById("addAdForm");
const addAdStatus = document.getElementById("addAdStatus");

addAdForm?.addEventListener("submit", async e => {
  e.preventDefault();
  const btn = addAdForm.querySelector("button[type=submit]");
  btn.disabled = true;
  if (addAdStatus) { addAdStatus.textContent = "Enregistrement…"; addAdStatus.className = "admin-status"; }
  try {
    await addDoc(collection(db, "ad"), {
      text:   document.getElementById("adminAdText")?.value.trim() || "",
      order:  Number(document.getElementById("adminAdOrder")?.value) || 99,
      active: true,
    });
    if (addAdStatus) { addAdStatus.textContent = "✓ Message ajouté !"; addAdStatus.className = "admin-status ok"; }
    addAdForm.reset();
  } catch (err) {
    if (addAdStatus) { addAdStatus.textContent = "Erreur: " + err.message; addAdStatus.className = "admin-status error"; }
  } finally {
    btn.disabled = false;
  }
});

function renderAdList(ads) {
  const list = document.getElementById("adminAdList");
  if (!list) return;
  list.innerHTML = "";
  if (!ads.length) {
    list.innerHTML = '<p style="color:var(--text-soft);font-size:0.85rem;text-align:center;padding:16px">Aucun message.</p>';
    return;
  }
  ads.forEach(ad => {
    const row = document.createElement("div");
    row.className = "admin-product-row";
    row.style.gridTemplateColumns = "1fr auto";
    row.innerHTML = `
      <div class="admin-product-name" style="font-size:0.82rem;font-weight:500">${escH(ad.text || "—")}</div>
      <button class="admin-del-btn" data-id="${escH(ad.id)}">Supprimer</button>
    `;
    list.appendChild(row);
    row.querySelector(".admin-del-btn").addEventListener("click", async () => {
      if (!confirm("Supprimer ce message ?")) return;
      try { await deleteDoc(doc(db, "ad", ad.id)); }
      catch (err) { alert("Erreur: " + err.message); }
    });
  });
}

/* ─── UTILS ────────────────────────────────────────────── */
function escH(s) {
  return String(s)
    .replace(/&/g,"&amp;").replace(/</g,"&lt;")
    .replace(/>/g,"&gt;").replace(/"/g,"&quot;");
}
