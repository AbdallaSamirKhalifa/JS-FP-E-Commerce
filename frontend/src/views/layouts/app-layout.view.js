import { escapeHTML } from "../../utils/dom.helper.js";
import { buttonTemplate } from "../components/button.component.js";
import { navTemplate } from "../components/nav.component.js";
import { cartButtonTemplate } from "../components/cart-button.component.js";

const LINKS_PER_ROLE = {
  guest: {
    main: [{ label: "Shop", href: "/" }],
    account: [
      { label: "Log in", href: "/login" },
      { label: "Register", href: "/register" },
    ],
  },

  user: {
    main: [
      { label: "Shop", href: "/" },
      { label: "My orders", href: "/orders" },
      { label: "Sell", href: "/seller/products" },
    ],
    account: [
      { label: "name", text: true },
      { label: "Log out", action: "logout" },
    ],
  },

  admin: {
    main: [{ label: "Dashboard", href: "/admin" }],
    account: [
      { label: "Admin", text: true },
      { label: "Log out", action: "logout" },
    ],
  },
};

function roleOf(viewer) {
  if (!viewer) return "guest";
  if (viewer.isAdmin) return "admin";
  return "user";
}

function labelOf(link, viewer) {
  if (link.label === "name") {
    if (viewer && viewer.name) return viewer.name;
    return "Account";
  }
  return link.label;
}

export function isActive(href, activePath) {
  if (!href || !activePath) return false;
  if (href === "/") return activePath === "/";
  return activePath === href || activePath.startsWith(href + "/");
}

function linkTemplate(link, viewer, cartCount, activePath, stacked) {
  const extra = stacked ? " block w-full py-2 text-left" : "";

  if (link.text) {
    return `<span class="cursor-default text-gray-500${extra}">
      ${escapeHTML(labelOf(link, viewer))}
    </span>`;
  }

  if (link.action) {
    let label = link.label;
    if (link.cart) label = label + " · " + cartCount;

    return buttonTemplate(
      link.action,
      escapeHTML(label),
      `font-semibold text-gray-700 transition-colors hover:text-blue-600${extra}`,
    );
  }

  const active = isActive(link.href, activePath);
  const color = active ? "text-blue-600" : "text-gray-700";
  const current = active ? ' aria-current="page"' : "";

  return `<a href="#${link.href}" data-nav-href="${link.href}"${current}
    class="transition-colors hover:text-blue-600 ${color}${extra}"
  >${escapeHTML(link.label)}</a>`;
}

function renderLinks(links, viewer, cartCount, activePath, stacked) {
  return links
    .map(function (link) {
      return linkTemplate(link, viewer, cartCount, activePath, stacked);
    })
    .join("");
}

export function navLinksTemplate(viewer, cartCount, activePath) {
  const role = roleOf(viewer);
  const groups = LINKS_PER_ROLE[role];
  const showCart = role !== "admin";

  const main = renderLinks(groups.main, viewer, cartCount, activePath, false);
  const account =
    renderLinks(groups.account, viewer, cartCount, activePath, false) +
    (showCart
      ? cartButtonTemplate(
          cartCount,
          "hidden md:inline-flex items-center",
          false,
        )
      : "");

  const mobileMain = renderLinks(
    groups.main,
    viewer,
    cartCount,
    activePath,
    true,
  );
  const mobileAccount = renderLinks(
    groups.account,
    viewer,
    cartCount,
    activePath,
    true,
  );
  const cartRow = showCart
    ? cartButtonTemplate(
        cartCount,
        "flex w-full items-center gap-3 py-2 text-left font-semibold",
        true,
      )
    : "";
  const mobile =
    mobileMain +
    cartRow +
    '<div class="my-4 border-t border-gray-300"></div>' +
    mobileAccount;

  return { main: main, account: account, mobile: mobile };
}

export function navbarTemplate(viewer, cartCount, activePath) {
  const links = navLinksTemplate(viewer, cartCount, activePath);
  const showCart = roleOf(viewer) !== "admin";
  const phoneCart = showCart
    ? cartButtonTemplate(cartCount, "inline-flex items-center", false)
    : "";

  return `<div class="mx-auto flex h-16 max-w-6xl items-center justify-between gap-6 px-4">

      <a href="#/" class="flex items-baseline gap-2 md:flex-1">
        <span class="text-xl font-bold text-blue-600">Sahla</span>
        <span class="hidden text-sm text-gray-600 sm:inline">shop simply</span>
      </a>

      <!-- middle: shopping links -->
      ${navTemplate("Main", links.main, "hidden items-center gap-6 text-sm md:flex", "nav-main")}

      <!-- right: account links + cart icon right next to them -->
      ${navTemplate(
        "Account",
        links.account,
        "hidden items-center gap-6 text-sm md:flex md:flex-1 md:justify-end",
        "nav-account",
      )}

      <!-- phones: cart icon + burger icon on the right -->
      <div class="flex items-center gap-4 text-lg md:hidden">
        ${phoneCart}
        ${buttonTemplate("open-menu", '<i class="fa-solid fa-bars" aria-hidden="true"></i>', "text-gray-700 transition-colors hover:text-blue-600", "Open menu")}
      </div>
    </div>`;
}

export function mobileMenu(viewer, cartCount, activePath) {
  const links = navLinksTemplate(viewer, cartCount, activePath);

  return `<div id="mobile-nav" class="fixed inset-0 z-40 hidden md:hidden">
      <!-- dark layer: click it to close -->
      <div
        class="absolute inset-0 bg-gray-900/45 backdrop-blur-sm"
        data-action="close-menu"
      ></div>

      <!-- white panel on the right (ml-auto pushes it to the right edge) -->
      <aside
        class="relative ml-auto h-full w-72 max-w-[80%] overflow-y-auto bg-white p-6 shadow-xl"
      >
        <div class="mb-6 flex items-center justify-between">
          <span class="text-lg font-bold text-blue-600">Sahla</span>
          ${buttonTemplate("close-menu", '<i class="fa-solid fa-xmark" aria-hidden="true"></i>', "text-lg text-gray-600 transition-colors hover:text-blue-600", "Close menu")}
        </div>

        ${navTemplate("Mobile", links.mobile, "flex flex-col text-sm", "nav-mobile")}
      </aside>
    </div>`;
}

export function headerTemplate(viewer, cartCount, activePath) {
  return (
    navbarTemplate(viewer, cartCount, activePath) +
    mobileMenu(viewer, cartCount, activePath)
  );
}

export function layoutTemplate(viewer, cartCount, activePath) {
  return `<div class="flex min-h-screen flex-col bg-white">
      <header id="site-header" class="sticky top-0 z-30 border-b border-gray-200 bg-white">
        ${headerTemplate(viewer, cartCount, activePath)}
      </header>

      <main id="app" class="mx-auto flex w-full max-w-6xl flex-1 flex-col px-4 py-8"></main>

      <footer
        id="site-footer"
        class="border-t border-gray-200 bg-gray-50 py-6 text-center text-xs text-gray-600"
      >
        Sahla — ITI JavaScript final project &middot; &copy; 2026
      </footer>

      <div id="cart-root"></div>
      <div id="dialog-root"></div>

      <div
        id="toasts"
        class="fixed bottom-4 right-4 z-50 flex flex-col gap-2"
      ></div>
    </div>`;
}
