import { ApiError } from "../errors/api-error.js";
import { UnauthorizedActionError } from "../errors/unauthorized-action.js";
import { ValidationError } from "../errors/validation-error.js";
import {
  getProductOrders,
  searchOwnProducts,
} from "../services/product.service.js";
import { getUsersByIds } from "../services/user.service.js";
import { $, on } from "../utils/dom.helper.js";
import { getPathName } from "../utils/navigation.helper.js";
import { normalizeId } from "../utils/validation.helper.js";
import { sellerOrdersTemplate } from "../views/pages/seller-orders.view.js";

let latestRequest = 0;
let currentProductId = null;

/**
 * Maps loaded product-order errors to readable page messages.
 *
 * Role: internal error helper for the product orders error card.
 *
 * @param {Error} error Thrown load error.
 * @returns {string} User-facing message.
 */
function getLoadErrorMessage(error) {
  if (error instanceof ApiError) {
    return "Check that the API is running on http://localhost:3000 and try again.";
  }
  if (
    error instanceof ValidationError ||
    error instanceof UnauthorizedActionError
  ) {
    return (
      error.message || "Something went wrong while loading product orders."
    );
  }
  return "Something went wrong while loading product orders. Please try again.";
}

/**
 * Tells whether an async orders load is stale or the user left the page.
 *
 * Role: internal stale-response guard used after awaits in `loadProductOrders`.
 *
 * @param {number} requestId Request counter captured when the load started.
 * @returns {boolean} True when the result should be ignored.
 */
function isStale(requestId) {
  return requestId !== latestRequest || getPathName() !== "/seller/orders";
}

/**
 * Paints the product orders page in ready, loading, not-found, or error state.
 *
 * Role: internal single render entry for `#/seller/orders`. The view keeps the
 * header and Back to my products link visible in every state.
 *
 * @param {Object} [state={}]
 * @param {string} [state.productTitle=""] Selected product title for the header subtitle.
 * @param {Array<Object>} [state.rows=[]] Flattened order line rows for the selected product.
 * @param {boolean} [state.isLoading=false] Show loading state.
 * @param {string} [state.errorMessage=""] Show error card when non-empty.
 * @param {boolean} [state.notFound=false] Show the missing/not-owned product card.
 * @returns {void}
 */
function renderSellerOrders({
  productTitle = "",
  rows = [],
  isLoading = false,
  errorMessage = "",
  notFound = false,
} = {}) {
  const outlet = $("#app");
  if (!outlet) return;

  outlet.innerHTML = sellerOrdersTemplate({
    productTitle: productTitle,
    rows: rows,
    isLoading: isLoading,
    errorMessage: errorMessage,
    notFound: notFound,
  });
}

/**
 * Flattens product orders into one row per matching product line.
 *
 * Role: internal row builder for the seller orders table. Each row keeps the
 * order, matching item, product entity, and an empty buyer name placeholder.
 *
 * @param {Array<Object>} orders Order entities containing this product.
 * @param {Object} product Own Product entity.
 * @returns {Array<{order: Object, item: Object, product: Object, buyerName: string}>} Order rows.
 */
function buildOrderRows(orders, product) {
  const rows = [];

  for (const order of Array.isArray(orders) ? orders : []) {
    const items = Array.isArray(order.items) ? order.items : [];
    for (const item of items) {
      if (item.productId !== product.id) continue;
      rows.push({
        order: order,
        item: item,
        product: product,
        buyerName: "",
      });
      break;
    }
  }
  return rows;
}

/**
 * Loads all unique buyer names for the rows in one batch request and attaches them.
 *
 * Role: internal buyer lookup helper. Calls `getUsersByIds` once with unique
 * `order.userId` values, sets each row's `buyerName`, and falls back to
 * `User #id` when lookup fails. No rows means no request.
 *
 * @param {Array<Object>} rows Seller order rows to update in place.
 * @returns {Promise<void>}
 */
async function attachBuyerNames(rows) {
  if (rows.length === 0) return;

  const ids = [];
  for (const row of rows) {
    if (!ids.includes(row.order.userId)) ids.push(row.order.userId);
  }

  let users = [];
  try {
    users = await getUsersByIds(ids);
  } catch (error) {
    console.warn("Could not load buyer names.", error);
  }

  const names = new Map();
  for (const user of users) {
    if (user && user.name) names.set(user.id, user.name);
  }
  for (const row of rows) {
    row.buyerName =
      names.get(row.order.userId) || `User #${row.order.userId}`;
  }
}

/**
 * Loads orders for one of the logged-in seller's own products.
 *
 * Role: central loader for `#/seller/orders?productId=:id`. Validates the
 * product id, gets that own product through `searchOwnProducts({ id })`
 * (cache-first for the current seller, falling back to an API request only on
 * a cache miss such as a direct refresh), fetches its orders, builds rows,
 * attaches batch buyer names, and renders loading/not-found/empty/error/table
 * states. Stale results are ignored.
 *
 * @param {string|number|null} rawProductId Product id from the route query.
 * @returns {Promise<void>}
 */
async function loadProductOrders(rawProductId) {
  const outlet = $("#app");
  if (!outlet) return;

  const requestId = ++latestRequest;

  let productId;
  try {
    productId = normalizeId(rawProductId);
  } catch (error) {
    renderSellerOrders({ notFound: true });
    return;
  }

  renderSellerOrders({ isLoading: true });
  let productTitle = "";

  try {
    const ownProducts = await searchOwnProducts({ id: productId });
    if (isStale(requestId)) return;

    const product = ownProducts[0] || null;
    if (!product) {
      renderSellerOrders({ notFound: true });
      return;
    }

    productTitle = product.title;
    const orders = await getProductOrders(product);
    if (isStale(requestId)) return;

    const rows = buildOrderRows(orders, product);
    await attachBuyerNames(rows);
    if (isStale(requestId)) return;

    renderSellerOrders({ productTitle: productTitle, rows: rows });
  } catch (error) {
    if (isStale(requestId)) return;

    renderSellerOrders({
      productTitle: productTitle,
      errorMessage: getLoadErrorMessage(error),
    });
  }
}

/**
 * Router entry for the product orders route (`#/seller/orders?productId=:id`).
 *
 * Role: reads the selected product id from the route query and loads its
 * orders; route uses `requireAuth`.
 *
 * @param {{query?: Object}} [context={}] Route context supplied by the router.
 * @returns {Promise<void>}
 */
export async function showSellerOrders(context = {}) {
  const query = context.query || {};
  currentProductId = query.productId ?? null;
  await loadProductOrders(currentProductId);
}

on(document, "click", '[data-action="retry-seller-orders"]', function () {
  if (getPathName() !== "/seller/orders") return;
  loadProductOrders(currentProductId);
});
