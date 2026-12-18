import { $, $$, on } from "./utils/dom.helper.js";
import {
  getPathName,
  navigate,
  redirectTo,
} from "./utils/navigation.helper.js";
import {
  clearSession,
  getSession,
  isLoggedIn,
} from "./services/session.service.js";
import {
  getCart,
  getCartCount,
  getTotal,
  removeItem,
  updateQuantity,
} from "./services/cart.service.js";
import {
  isActive,
  layoutTemplate,
  navLinksTemplate,
} from "./views/layouts/app-layout.view.js";
import { cartDrawerTemplate } from "./views/components/cart-drawer.component.js";
import { startRouter } from "./router.js";

let cartDrawerOpen = false;
let lastCartTrigger = null;

function currentViewer() {
  const session = getSession();

  if (isLoggedIn()) {
    return session;
  }
  return null;
}

/**
 * Tells whether the admin page's mobile menu is currently shown.
 *
 * Role: the admin page (inside `#app`) renders its own left drawer, so the
 * shell reads its state from the DOM the same way it does for the shop menu.
 *
 * @returns {boolean} True while the admin drawer is open.
 */
function isAdminMenuOpen() {
  const menu = $("#admin-mobile-nav");
  return menu ? !menu.classList.contains("hidden") : false;
}

/**
 * Keeps page scroll locked while the mobile menu, admin menu, or cart drawer is open.
 *
 * Role: small shared state sync so closing one overlay never unlocks scroll
 * while another overlay is still visible.
 *
 * @returns {void}
 */
function syncBodyScroll() {
  const menu = $("#mobile-nav");
  const menuOpen = menu ? !menu.classList.contains("hidden") : false;
  document.body.classList.toggle(
    "overflow-hidden",
    menuOpen || isAdminMenuOpen() || cartDrawerOpen,
  );
}

function toggleMenu() {
  const menu = $("#mobile-nav");
  if (!menu) return;

  menu.classList.toggle("hidden");
  syncBodyScroll();
}

function closeMenu() {
  const menu = $("#mobile-nav");
  if (!menu) return;

  menu.classList.add("hidden");
  syncBodyScroll();
}

/**
 * Opens or closes the admin page's mobile menu and closes the shop menu.
 *
 * Role: shell action for the burger button on the admin page (phones only).
 *
 * @returns {void}
 */
function toggleAdminMenu() {
  const menu = $("#admin-mobile-nav");
  if (!menu) return;

  menu.classList.toggle("hidden");
  syncBodyScroll();
}

/**
 * Closes the admin page's mobile menu if it is open.
 *
 * Role: shared close path for the overlay, Close button, and route change.
 *
 * @returns {void}
 */
function closeAdminMenu() {
  const menu = $("#admin-mobile-nav");
  if (!menu) return;

  menu.classList.add("hidden");
  syncBodyScroll();
}

// Admin pages are a standalone shell: the shop header, footer and cart are hidden.
const SHOP_APP_CLASSES = "mx-auto flex w-full max-w-6xl flex-1 flex-col px-4 py-8";
const ADMIN_APP_CLASSES = "flex w-full flex-1 flex-col";

/**
 * Shows the shop chrome for guests/users and hides it for admins.
 *
 * Role: keeps the page shell matching the logged-in role. The admin page
 * fills the whole screen with its own full-height sidebar, while everyone
 * else keeps the normal header, footer, and centered page width.
 *
 * @param {Object|null} viewer Logged-in session or null for guests.
 * @returns {void}
 */
function applyLayoutMode(viewer) {
  const adminMode = Boolean(viewer && viewer.isAdmin);
  const header = $("#site-header");
  const footer = $("#site-footer");
  const outlet = $("#app");

  if (header) header.classList.toggle("hidden", adminMode);
  if (footer) footer.classList.toggle("hidden", adminMode);
  if (outlet) outlet.className = adminMode ? ADMIN_APP_CLASSES : SHOP_APP_CLASSES;
}

/**
 * Renders the cart drawer from the current cart service data.
 *
 * Role: shared drawer renderer used on open and whenever `app:refresh` fires
 * while the drawer is open (quantity changes, removals, auth changes).
 *
 * @returns {void}
 */
function renderCartDrawer() {
  const root = $("#cart-root");
  if (!root) return;

  const items = getCart();
  root.innerHTML = cartDrawerTemplate({
    items: items,
    count: getCartCount(items),
    total: getTotal(items),
    isLoggedIn: isLoggedIn(),
  });
}

/**
 * Opens the cart drawer, closes the mobile menu, locks page scroll, and moves
 * focus into the drawer.
 *
 * Role: shell action for the header/mobile/menu cart buttons.
 *
 * @param {HTMLElement|null} trigger Element that opened the drawer (for focus return).
 * @returns {void}
 */
function openCart(trigger) {
  lastCartTrigger = trigger || document.activeElement;
  cartDrawerOpen = true;
  closeMenu();
  closeAdminMenu();
  renderCartDrawer();
  syncBodyScroll();

  const closeButton = $("#cart-drawer [data-action='close-cart']");
  if (closeButton) closeButton.focus();
}

/**
 * Closes the cart drawer, restores page scroll, and returns focus to a cart button.
 *
 * Role: shared close path for overlay click, Close button, Escape, route change,
 * and opening another overlay. Scroll lock is synced with the mobile menu state.
 *
 * @param {boolean} [restoreFocus=true] Whether to return focus to the opener.
 * @returns {void}
 */
function closeCart(restoreFocus = true) {
  if (!cartDrawerOpen) return;

  cartDrawerOpen = false;
  const root = $("#cart-root");
  if (root) root.innerHTML = "";
  syncBodyScroll();

  if (restoreFocus) {
    let target = lastCartTrigger;
    if (!target || !target.isConnected || target.offsetParent === null) {
      target = null;
      const cartButtons = $$('#site-header [data-action="open-cart"]');
      for (const button of cartButtons) {
        if (button.offsetParent !== null) {
          target = button;
          break;
        }
      }
    }
    if (target) target.focus();
  }

  lastCartTrigger = null;
}

/**
 * Finds one cart item by product id for drawer row controls.
 *
 * Role: small lookup helper used by drawer quantity/remove handlers.
 *
 * @param {string|number} productId Product id from the row dataset.
 * @returns {Object|null} Matching cart item or null.
 */
function findCartItem(productId) {
  return (
    getCart().find((item) => String(item.productId) === String(productId)) ||
    null
  );
}

function viewerKey(viewer) {
  if (!viewer) return "guest";
  return `${viewer.id}:${viewer.name}:${viewer.isAdmin ? "admin" : "user"}`;
}

function updateActiveLinks(activePath) {
  const links = $$("#site-header a[data-nav-href]");

  links.forEach(function (link) {
    const active = isActive(link.dataset.navHref, activePath);

    link.classList.toggle("text-blue-600", active);
    link.classList.toggle("text-gray-700", !active);

    if (active) {
      link.setAttribute("aria-current", "page");
    } else {
      link.removeAttribute("aria-current");
    }
  });
}

function updateCartCount(cartCount) {
  const badges = $$("#site-header [data-cart-count]");
  badges.forEach(function (badge) {
    badge.textContent = cartCount;
  });

  const cartButtons = $$('#site-header [data-action="open-cart"]');
  cartButtons.forEach(function (button) {
    button.setAttribute("aria-label", `Cart, ${cartCount} items`);
  });
}

export function refreshShell() {
  closeMenu();
  closeAdminMenu();

  const viewer = currentViewer();
  applyLayoutMode(viewer);

  const header = $("#site-header");
  if (!header) return;

  const cartCount = getCartCount();
  const activePath = getPathName();
  const key = viewerKey(viewer);

  if (header.dataset.viewerKey !== key) {
    header.dataset.viewerKey = key;

    const links = navLinksTemplate(viewer, cartCount, activePath);
    $("#nav-main", header).innerHTML = links.main;
    $("#nav-account", header).innerHTML = links.account;
    $("#nav-mobile", header).innerHTML = links.mobile;
  } else {
    updateActiveLinks(activePath);
    updateCartCount(cartCount);
  }

  if (cartDrawerOpen) {
    renderCartDrawer();
  }
}

function handleLogout() {
  clearSession();
  closeCart(false);
  closeMenu();
  navigate("/");
  refreshShell();
}

/**
 * Closes the cart drawer and refreshes the shell whenever the hash route changes.
 *
 * Role: route-change cleanup so drawer overlays never stay open across pages.
 *
 * @returns {void}
 */
function handleRouteChange() {
  closeCart(false);
  refreshShell();
}

function handleAction(event, element) {
  const action = element.dataset.action;

  if (action === "open-menu") {
    if (cartDrawerOpen) closeCart(false);
    closeAdminMenu();
    toggleMenu();
    return;
  }

  if (action === "close-menu") {
    closeMenu();
    return;
  }

  if (action === "open-admin-menu") {
    if (cartDrawerOpen) closeCart(false);
    closeMenu();
    toggleAdminMenu();
    return;
  }

  if (action === "close-admin-menu") {
    closeAdminMenu();
    return;
  }

  if (action === "open-cart") {
    openCart(element);
    return;
  }

  if (action === "close-cart") {
    closeCart();
    return;
  }

  if (action === "cart-login-checkout" || action === "cart-register-checkout") {
    event.preventDefault();
    redirectTo("/checkout");
    const target = action === "cart-login-checkout" ? "/login" : "/register";
    closeCart(false);
    navigate(target);
    return;
  }

  if (action === "logout") {
    handleLogout();
    return;
  }
}

export function startApp() {
  const root = $("#root");
  if (!root) {
    console.error("Missing #root element in index.html");
    return;
  }

  const viewer = currentViewer();
  root.innerHTML = layoutTemplate(viewer, getCartCount(), getPathName());
  applyLayoutMode(viewer);

  $("#site-header").dataset.viewerKey = viewerKey(viewer);

  document.addEventListener("app:refresh", refreshShell);

  window.addEventListener("hashchange", handleRouteChange);

  window.addEventListener("resize", function () {
    if (window.innerWidth >= 768) {
      closeMenu();
      closeAdminMenu();
    }
  });

  on(document, "click", "[data-action]", handleAction);

  // Drawer overlay click closes only when the overlay itself is clicked.
  on(document, "click", "[data-cart-overlay]", function (event, overlay) {
    if (event.target === overlay) closeCart();
  });

  document.addEventListener("keydown", function (event) {
    if (event.key === "Escape" && cartDrawerOpen) {
      closeCart();
    }
    if (event.key === "Escape" && isAdminMenuOpen()) {
      closeAdminMenu();
    }
  });

  // Cart drawer quantity and remove controls.
  on(
    document,
    "click",
    '[data-cart-row="drawer"] [data-action="decrease-quantity"]',
    function (_event, button) {
      const row = button.closest('[data-cart-row="drawer"]');
      if (!row) return;

      const item = findCartItem(row.dataset.productId);
      if (!item) return;

      updateQuantity(item.productId, item.quantity - 1);
      document.dispatchEvent(new Event("app:refresh"));
    },
  );

  on(
    document,
    "click",
    '[data-cart-row="drawer"] [data-action="increase-quantity"]',
    function (_event, button) {
      const row = button.closest('[data-cart-row="drawer"]');
      if (!row) return;

      const item = findCartItem(row.dataset.productId);
      if (!item) return;

      updateQuantity(item.productId, item.quantity + 1);
      document.dispatchEvent(new Event("app:refresh"));
    },
  );

  on(
    document,
    "change",
    '[data-cart-row="drawer"] [data-quantity-input]',
    function (_event, input) {
      const row = input.closest('[data-cart-row="drawer"]');
      if (!row) return;

      const quantity = Number.parseInt(input.value, 10);
      if (!Number.isInteger(quantity) || quantity <= 0) {
        renderCartDrawer();
        return;
      }

      updateQuantity(row.dataset.productId, quantity);
      document.dispatchEvent(new Event("app:refresh"));
    },
  );

  on(
    document,
    "click",
    '[data-cart-row="drawer"] [data-action="remove-cart-item"]',
    function (_event, button) {
      const row = button.closest('[data-cart-row="drawer"]');
      if (!row) return;

      removeItem(row.dataset.productId);
      document.dispatchEvent(new Event("app:refresh"));
    },
  );

  startRouter();
}
