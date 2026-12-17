import { $, $$, on } from "./utils/dom.helper.js";
import { getPathName, navigate } from "./utils/navigation.helper.js";
import {
  clearSession,
  getSession,
  isLoggedIn,
} from "./services/session.service.js";
import { getCartCount } from "./services/cart.service.js";
import {
  isActive,
  layoutTemplate,
  navLinksTemplate,
} from "./views/layouts/app-layout.view.js";
import { startRouter } from "./router.js";

function currentViewer() {
  const session = getSession();

  if (isLoggedIn()) {
    return session;
  }
  return null;
}

function toggleMenu() {
  const menu = $("#mobile-nav");
  if (!menu) return;

  menu.classList.toggle("hidden");

  document.body.classList.toggle(
    "overflow-hidden",
    !menu.classList.contains("hidden"),
  );
}

function closeMenu() {
  const menu = $("#mobile-nav");
  if (!menu) return;

  menu.classList.add("hidden");
  document.body.classList.remove("overflow-hidden");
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

  const header = $("#site-header");
  if (!header) return;

  const viewer = currentViewer();
  const cartCount = getCartCount();
  const activePath = getPathName();
  const key = viewerKey(viewer);

  if (header.dataset.viewerKey !== key) {
    header.dataset.viewerKey = key;

    const links = navLinksTemplate(viewer, cartCount, activePath);
    $("#nav-main", header).innerHTML = links.main;
    $("#nav-account", header).innerHTML = links.account;
    $("#nav-mobile", header).innerHTML = links.mobile;
    return;
  }

  updateActiveLinks(activePath);
  updateCartCount(cartCount);
}

function handleLogout() {
  clearSession();
  closeMenu();
  navigate("/");
  refreshShell();
}

function handleAction(event, element) {
  const action = element.dataset.action;

  if (action === "open-menu" || action === "close-menu") {
    toggleMenu();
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

  $("#site-header").dataset.viewerKey = viewerKey(viewer);

  document.addEventListener("app:refresh", refreshShell);

  window.addEventListener("hashchange", refreshShell);

  window.addEventListener("resize", function () {
    if (window.innerWidth >= 768) closeMenu();
  });

  on(document, "click", "[data-action]", handleAction);

  startRouter();
}
