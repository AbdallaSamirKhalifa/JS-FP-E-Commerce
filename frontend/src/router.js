import { getPathName, getQuery, splitPath } from "./utils/navigation.helper.js";
import { showCatalog } from "./controllers/catalog.controller.js";
import { showProductDetail } from "./controllers/product-detail.controller.js";
import { messageCardTemplate } from "./views/components/message-card.component.js";

// Route table: each key is a hash path pattern; `:name` segments become params.
const routes = {
  "/": showCatalog,
  "/products/:id": showProductDetail,
};

/**
 * Finds the route entry matching a pathname and extracts its params.
 *
 * Role: supports static routes (`/`) and simple dynamic routes
 * (`/products/:id`) without adding a routing library.
 *
 * @param {string} pathname Current path without query, e.g. `"/products/3"`.
 * @returns {{page: Function, params: Object}|null} Matched route, or null for unknown paths.
 */
function matchRoute(pathname) {
  const pathSegments = splitPath(pathname);

  for (const routePath of Object.keys(routes)) {
    const routeSegments = splitPath(routePath);
    if (routeSegments.length !== pathSegments.length) continue;

    const params = {};
    let matched = true;

    for (let i = 0; i < routeSegments.length; i++) {
      const routeSegment = routeSegments[i];
      const pathSegment = pathSegments[i];

      if (routeSegment.startsWith(":")) {
        params[routeSegment.slice(1)] = pathSegment;
      } else if (routeSegment !== pathSegment) {
        matched = false;
        break;
      }
    }

    if (matched) {
      return { page: routes[routePath], params: params };
    }
  }

  return null;
}

/**
 * Handles the current hash route: matches it and calls its page function.
 *
 * Role: router listener for initial load and every `hashchange`. Unknown paths
 * show the shared 404 message card.
 *
 * @returns {Promise<void>}
 */
async function handleRoute() {
  const pathname = getPathName();
  const outlet = document.querySelector("#app");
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
