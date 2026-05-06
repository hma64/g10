/**
 * mobile-menu.js — shared mobile drawer logic for all pages
 * Import this module on any page that has the mobile menu drawer markup.
 */

const menuBtn          = document.getElementById("menuBtn");
const mobileMenuDrawer = document.getElementById("mobileMenuDrawer");
const mobileMenuDim    = document.getElementById("mobileMenuDim");
const closeMobileMenu  = document.getElementById("closeMobileMenu");
const openAdminBtn     = document.getElementById("openAdminBtn");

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

// Close when clicking any nav link inside drawer
mobileMenuDrawer?.querySelectorAll("a").forEach(a =>
  a.addEventListener("click", closeMobileMenuFn)
);

// Admin button inside mobile menu — opens admin modal if it exists
openAdminBtn?.addEventListener("click", () => {
  closeMobileMenuFn();
  const adminModal = document.getElementById("adminModal");
  const adminDim   = document.getElementById("adminDim");
  if (adminModal && adminDim) {
    adminModal.classList.add("open");
    adminDim.classList.add("show");
    if (sessionStorage.getItem("gca_admin_auth") === "1") {
      const loginView = document.getElementById("adminLoginView");
      const bodyView  = document.getElementById("adminBodyView");
      if (loginView) loginView.style.display = "none";
      if (bodyView)  bodyView.classList.add("visible");
    }
  }
});
