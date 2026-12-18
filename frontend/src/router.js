import { getPathName, getQuery, splitPath } from "./utils/navigation.helper.js";
import { showBuyerOrders } from "./controllers/buyer-orders.controller.js";
import { showAdmin } from "./controllers/admin.controller.js";
import { showCatalog } from "./controllers/catalog.controller.js";
import { showCheckout } from "./controllers/checkout.controller.js";
import { showLogin } from "./controllers/login.controller.js";
import { showProductDetail } from "./controllers/product-detail.controller.js";
import { showRegister } from "./controllers/register.controller.js";
import { showSellerOrders } from "./controllers/seller-orders.controller.js";
import { showSellerProducts } from "./controllers/seller-products.controller.js";
import {
  guestOnly,
  requireAdmin,
  requireCustomer,
  shopOnly,
} from "./controllers/guards.js";
import { messageCardTemplate } from "./views/components/message-card.component.js";
import { $ } from "./utils/dom.helper.js";

const routes = {
  "/": { page: showCatalog, guard: shopOnly },
  "/products/:id": { page: showProductDetail, guard: shopOnly },
  "/login": { page: showLogin, guard: guestOnly },
  "/register": { page: showRegister, guard: guestOnly },
  "/checkout": { page: showCheckout, guard: requireCustomer },
  "/orders": { page: showBuyerOrders, guard: requireCustomer },
  "/seller/products": { page: showSellerProducts, guard: requireCustomer },
  "/seller/orders": { page: showSellerOrders, guard: requireCustomer },
  "/admin": { page: showAdmin, guard: requireAdmin },
};

/**
 * Finds the route entry matching a pathname and extracts its params.
 *
 * Role: supports static routes (`/`) and simple dynamic routes
 * (`/products/:id`) without adding a routing library.
 *
 * @param {string} pathname Current path without query, e.g. `"/products/3"`.
 * @returns {{page: Function, guard?: Function, params: Object}|null} Matched route, or null for unknown paths.
 */
function matchRoute(pathname) {
  const pathSegments = splitPath(pathname);

  for (const [path, route] of Object.entries(routes)) {
    const ourRoutes = splitPath(path);
    if (ourRoutes.length !== pathSegments.length) continue;

    const params = {};
    const match = ourRoutes.every((segment, index) => {
      if (segment.startsWith(":")) {
        params[segment.slice(1)] = pathSegments[index];
        return true;
      }
      return segment === pathSegments[index];
    });
    if (match) {
      return { page: route.page, guard: route.guard, params: params };
    }
  }

  return null;
}

/**
 * Handles the current hash route: matches it, runs its guard, then calls its page.
 *
 * Role: router listener for initial load and every `hashchange`. Unknown paths
 * show the shared 404 message card; a failed guard stops rendering because the
 * guard has already navigated away.
 *
 * @returns {Promise<void>}
 */
async function handleRoute() {
  const pathname = getPathName();
  const outlet = $("#app");
  if (!outlet) return;

  const match = matchRoute(pathname);
  if (!match) {
    outlet.innerHTML = messageCardTemplate({
      title: "Page not found",
      message: "The page you are looking for does not exist.",
      icon: "fa-triangle-exclamation",
      tone: "danger",
      action: { href: "#/", label: "Back to Shop" },
    });
    return;
  }

  if (match.guard && !match.guard()) return;

  await match.page({ params: match.params, query: getQuery() });
}

/**
 * Starts hash routing by handling the current route and listening for changes.
 *
 * Role: called once by `startApp()` during startup.
 *
 * @returns {void}
 */
export function startRouter() {
  window.addEventListener("hashchange", handleRoute);
  handleRoute();
}
