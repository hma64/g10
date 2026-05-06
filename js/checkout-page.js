import { getCart, setCart } from "./cart.js";
import { formatPrice } from "./product-model.js";
import { escapeHtml } from "./utils.js";

// --- i18n (French only) ---
const i18n = { fr: {
  checkoutEmpty: "Votre panier est vide.",
  fieldError: "Veuillez remplir tous les champs obligatoires.",
  phoneError: "Numéro de téléphone invalide (ex: 20123456).",
  total: "Total"
}};
function getLang() { return "fr"; }

const ORDER_EMAIL  = "mouhamedamineyousfi10@gmail.com";
const ORDER_EMAIL2 = "gca.gca.stymod@gmail.com";
const SHIPPING_DT  = 7;

const GOVERNORATES = [
  "Tunis",
  "Bizerte",
  "Ariana",
  "Beja",
  "Ben Arous",
  "Gabes",
  "Gafsa",
  "Jendouba",
  "Kairouan",
  "Kasserine",
  "Kebili",
  "Kef",
  "Mahdia",
  "Mannouba",
  "Medenine",
  "Monastir",
  "Nabeul",
  "Sfax",
  "Sidi Bouzid",
  "Siliana",
  "Sousse",
  "Tataouine",
  "Tozeur",
  "Zaghouan"
];

const govSelect = document.getElementById("governorateSelect");
const checkoutForm = document.getElementById("checkoutForm");
const checkoutError = document.getElementById("checkoutError");
const checkoutStatus = document.getElementById("checkoutStatus");
const cartReview = document.getElementById("cartReview");
const subtotalEl = document.getElementById("subtotalEl");
const shippingEl = document.getElementById("shippingEl");
const grandTotalEl = document.getElementById("grandTotalEl");
const confirmBtn = document.getElementById("confirmBtn");
const menuBtn = document.getElementById("menuBtn");

GOVERNORATES.forEach((g) => {
  const opt = document.createElement("option");
  opt.value = g;
  opt.textContent = g;
  govSelect.appendChild(opt);
});

function buildOrderEmailBody({
  firstName,
  lastName,
  phone,
  address,
  addressExtra,
  governorate,
  items,
  subtotal,
  shipping,
  total,
  orderedAt
}) {
  const lines = items.map(
    (item, i) =>
      `${i + 1}. ${item.name}
   Couleur: ${item.color} | USA: ${item.tailleUSA || "-"} | EUR: ${item.tailleEUR || "-"}
   Qté: ${item.qty} × ${item.unitPrice} DT = ${item.unitPrice * item.qty} DT`
  );

  const images = items.map((item, i) => `${i + 1}. ${item.name} — ${item.image}`).join("\n");

  return `BON DE COMMANDE — GCA STYMODE
────────────────────────────
Date de la commande : ${orderedAt}

CLIENT
Prénom / Nom : ${firstName} ${lastName}
Téléphone : ${phone}

LIVRAISON
Adresse : ${address}
Complément : ${addressExtra || "—"}
Gouvernorat : ${governorate}

DÉTAIL DES ARTICLES
${lines.join("\n\n")}

LIENS VERS LES IMAGES DES PRODUITS
(copiez-collez dans un navigateur pour voir chaque article)
${images}

MONTANTS
Prix total articles : ${subtotal} DT
Livraison : ${shipping} DT
TOTAL À PAYER : ${total} DT

—
Message généré depuis le site GCA styMode.`;
}

function applyI18n() {
  document.documentElement.lang = "fr";
  document.documentElement.dir  = "ltr";
  document.getElementById("year").textContent = String(new Date().getFullYear());
  renderReview();
}

// Mobile menu
const mobileMenuDim    = document.getElementById("mobileMenuDim");
const mobileMenuDrawer = document.getElementById("mobileMenuDrawer");
const closeMobileMenu  = document.getElementById("closeMobileMenu");
menuBtn?.addEventListener("click", () => {
  mobileMenuDrawer?.classList.add("open");
  mobileMenuDim?.classList.add("show");
});
closeMobileMenu?.addEventListener("click", () => {
  mobileMenuDrawer?.classList.remove("open");
  mobileMenuDim?.classList.remove("show");
});
mobileMenuDim?.addEventListener("click", () => {
  mobileMenuDrawer?.classList.remove("open");
  mobileMenuDim?.classList.remove("show");
});

function renderReview() {
  const lang = getLang();
  const cart = getCart();
  cartReview.innerHTML = "";

  if (!cart.length) {
    cartReview.innerHTML = `<div class="state-box">${i18n[lang].checkoutEmpty}</div>`;
    checkoutForm.style.display = "none";
    return;
  }
  checkoutForm.style.display = "";

  const subtotal = cart.reduce((s, it) => s + Number(it.unitPrice) * Number(it.qty || 1), 0);
  const ship = SHIPPING_DT;
  const total = subtotal + ship;

  subtotalEl.textContent = formatPrice(subtotal);
  shippingEl.textContent = formatPrice(ship);
  grandTotalEl.textContent = formatPrice(total);

  cart.forEach((item) => {
    const row = document.createElement("div");
    row.className = "cart-mini-row";
    row.innerHTML = `
      <img src="${escapeHtml(item.image)}" alt="" />
      <div>
        <div style="font-weight:800;">${escapeHtml(item.name)}</div>
        <div style="color:#666;font-size:0.88rem;">${escapeHtml(item.color)} · USA ${escapeHtml(item.tailleUSA || "-")} / EUR ${escapeHtml(item.tailleEUR || "-")}</div>
        <div>${i18n[lang].total}: ${formatPrice(item.unitPrice * item.qty)} × ${item.qty}</div>
      </div>
    `;
    cartReview.appendChild(row);
  });
}

checkoutForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const lang = getLang();
  checkoutError.textContent = "";
  checkoutStatus.textContent = "";

  const cart = getCart();
  if (!cart.length) {
    checkoutError.textContent = i18n[lang].checkoutEmpty;
    return;
  }

  const firstName = document.getElementById("firstName").value.trim();
  const lastName = document.getElementById("lastName").value.trim();
  const phone = document.getElementById("phone").value.trim();
  const address = document.getElementById("address").value.trim();
  const addressExtra = document.getElementById("addressExtra").value.trim();
  const governorate = govSelect.value;

  if (!firstName || !lastName || !phone || !address || !governorate) {
    checkoutError.textContent = i18n[lang].fieldError;
    return;
  }

  const phoneRegex = /^[2579]\d{7}$/;
  if (!phoneRegex.test(phone)) {
    checkoutError.textContent = i18n[lang].phoneError;
    return;
  }

  const subtotal = cart.reduce((s, it) => s + Number(it.unitPrice) * Number(it.qty || 1), 0);
  const ship = SHIPPING_DT;
  const total = subtotal + ship;
  const orderedAt = new Date().toLocaleString("fr-FR", {
    dateStyle: "long",
    timeStyle: "short"
  });

  const items = cart.map((item) => ({
    name: item.name,
    color: item.color,
    tailleUSA: item.tailleUSA,
    tailleEUR: item.tailleEUR,
    qty: item.qty,
    unitPrice: item.unitPrice,
    image: item.image
  }));

  const body = buildOrderEmailBody({
    firstName,
    lastName,
    phone,
    address,
    addressExtra,
    governorate,
    items,
    subtotal,
    shipping: ship,
    total,
    orderedAt
  });

  const subject = `Bon de commande GCA styMode — ${firstName} ${lastName} — ${orderedAt}`;
  confirmBtn.disabled = true;
  checkoutStatus.textContent = "Envoi…";

  const payload = {
    _subject: subject,
    _template: "table",
    _captcha: "false",
    name: `${firstName} ${lastName}`,
    phone,
    governorate,
    address,
    addressExtra,
    message: body
  };

  try {
    // Send to both emails in parallel
    await Promise.all([ORDER_EMAIL, ORDER_EMAIL2].map(email =>
      fetch(`https://formsubmit.co/ajax/${encodeURIComponent(email)}`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ ...payload, email: email.replace("@", "+orders@") })
      }).then(r => r.json().catch(() => ({}))).then(data => {
        if (data.error) throw new Error(data.message || data.error);
      })
    ));
    checkoutStatus.textContent = "✓ Commande envoyée ! Vous recevrez une confirmation par e-mail.";
    setCart([]);
    setTimeout(() => { window.location.href = "index.html"; }, 2200);
  } catch (err) {
    console.error(err);
    checkoutError.textContent = "Impossible d'envoyer la commande. Réessayez ou contactez-nous par téléphone.";
    checkoutStatus.textContent = "";
    confirmBtn.disabled = false;
  }
});

applyI18n();
