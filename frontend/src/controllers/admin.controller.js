import { ApiError } from "../errors/api-error.js";
import { NotFoundError } from "../errors/not-found-error.js";
import { UnauthorizedActionError } from "../errors/unauthorized-action.js";
import { ValidationError } from "../errors/validation-error.js";
import {
  approveProduct,
  deleteProduct,
  rejectProduct,
  searchProductsForAdmin,
} from "../services/product.service.js";
import { getAllOrders } from "../services/order.service.js";
import { getLoggedInUserId } from "../services/session.service.js";
import {
  activateUser,
  banUser,
  getAllUsers,
  updateUser,
} from "../services/user.service.js";
import { $, on } from "../utils/dom.helper.js";
import { closeDialog, openDialog } from "../utils/dialog.helper.js";
import { getPathName } from "../utils/navigation.helper.js";
import { showToast } from "../utils/toast.helper.js";
import { isSameId, normalizeId } from "../utils/validation.helper.js";
import { confirmDialogTemplate } from "../views/components/confirm-dialog.component.js";
import { adminTemplate } from "../views/pages/admin.view.js";

const data = { users: [], products: [], orders: [] };
const loaded = { users: false, products: false, orders: false };
const inFlight = { users: null, products: null, orders: null };

let activeSection = "dashboard";
let currentUserId = null;
let latestRequest = 0;
let pendingAction = null;
let isActing = false;

/**
 * Puts orders newest first by numeric id.
 *
 * Role: keeps the admin orders list in the same order as the buyer list.
 *
 * @param {Array<Object>} orders Order entities.
 * @returns {Array<Object>} Sorted copy.
 */
function sortNewestFirst(orders) {
  const sorted = Array.isArray(orders) ? orders.slice() : [];
  sorted.sort(function (first, second) {
    return Number(second.id) - Number(first.id);
  });
  return sorted;
}

/**
 * Loads one list unless it is already loaded or already being loaded.
 *
 * Role: shared loader for users, products, and orders. The result is stored
 * in `data[name]`; a failed request is forgotten so Retry can run it again.
 *
 * @param {"users"|"products"|"orders"} name List to load.
 * @param {Function} loader Service call that returns the list.
 * @returns {Promise<void>} Resolves when the list is stored; rejects when the request fails.
 */
function ensureData(name, loader) {
  if (loaded[name]) return Promise.resolve();
  if (inFlight[name]) return inFlight[name];

  inFlight[name] = loader()
    .then(function (list) {
      data[name] = Array.isArray(list) ? list : [];
      loaded[name] = true;
      inFlight[name] = null;
    })
    .catch(function (error) {
      inFlight[name] = null;
      throw error;
    });

  return inFlight[name];
}

function loadProducts() {
  return searchProductsForAdmin({});
}

function loadOrders() {
  return getAllOrders().then(sortNewestFirst);
}

const SECTION_LOADERS = {
  dashboard: function () {
    return Promise.all([
      ensureData("users", getAllUsers),
      ensureData("products", loadProducts),
      ensureData("orders", loadOrders),
    ]);
  },
  users: function () {
    return ensureData("users", getAllUsers);
  },
  products: function () {
    return Promise.all([
      ensureData("products", loadProducts),
      ensureData("users", getAllUsers),
    ]);
  },
  orders: function () {
    return Promise.all([
      ensureData("orders", loadOrders),
      ensureData("users", getAllUsers),
    ]);
  },
};

/**
 * Tells whether every list a section needs is already in memory.
 *
 * Role: decides whether showing a section needs a loading state.
 *
 * @param {string} section Section id.
 * @returns {boolean} True when the section can be painted without a request.
 */
function isSectionLoaded(section) {
  return loaded[section]
    ? loaded[section]
    : loaded.users && loaded.products && loaded.orders;
}

/**
 * Tells whether a load finished too late to be shown.
 *
 * Role: stale-response guard used after every await, so switching sections
 * or leaving the admin page never paints the wrong section.
 *
 * @param {number} requestId Request counter captured when the load started.
 * @returns {boolean} True when the result should be ignored.
 */
function isStale(requestId) {
  return requestId !== latestRequest || getPathName() !== "/admin";
}

/**
 * Converts load errors into readable messages.
 *
 * Role: internal error mapper for the section error card.
 *
 * @param {Error} error Thrown error.
 * @returns {string} User-facing message.
 */
function getLoadErrorMessage(error) {
  if (error instanceof ApiError) {
    return "Check that the API is running on http://localhost:3000 and try again.";
  }
  if (
    error instanceof ValidationError ||
    error instanceof NotFoundError ||
    error instanceof UnauthorizedActionError
  ) {
    return error.message;
  }
  return "Something went wrong. Please try again.";
}

/**
 * Paints the admin page for the active section in ready, loading, or error state.
 *
 * Role: single render entry. The sidebar and heading stay visible in every state.
 *
 * @param {Object} [state={}]
 * @param {boolean} [state.isLoading=false] Show the loading state.
 * @param {string} [state.errorMessage=""] Show the error card when non-empty.
 * @returns {void}
 */
function renderAdmin({ isLoading = false, errorMessage = "" } = {}) {
  const outlet = $("#app");
  if (!outlet) return;

  outlet.innerHTML = adminTemplate({
    activeSection: activeSection,
    users: data.users,
    products: data.products,
    orders: data.orders,
    currentUserId: currentUserId,
    isLoading: isLoading,
    errorMessage: errorMessage,
  });
}

/**
 * Loads only the lists the active section still needs, then paints it.
 *
 * Role: central loader for `#/admin`. Switching to a section whose lists are
 * already in memory paints it immediately with no request.
 *
 * @returns {Promise<void>}
 */
async function loadActiveSection() {
  const requestId = ++latestRequest;

  if (!isSectionLoaded(activeSection)) {
    renderAdmin({ isLoading: true });
  }

  try {
    await SECTION_LOADERS[activeSection]();
    if (isStale(requestId)) return;

    renderAdmin();
  } catch (error) {
    if (isStale(requestId)) return;

    renderAdmin({ errorMessage: getLoadErrorMessage(error) });
  }
}

/**
 * Finds a loaded product by the id stored on a clicked button.
 *
 * Role: internal lookup for product actions. A missing or malformed id
 * returns null so a tampered button cannot act on another product.
 *
 * @param {string|number} rawId Product id from `data-product-id`.
 * @returns {Object|null} Matching product or null.
 */
function findProduct(rawId) {
  let productId;
  try {
    productId = normalizeId(rawId);
  } catch (error) {
    console.warn(error);
    return null;
  }

  for (const product of data.products) {
    if (product.id === productId) return product;
  }
  return null;
}

/**
 * Finds a loaded user by id, never the logged-in admin.
 *
 * Role: internal lookup for user actions. The admin's own account is always
 * excluded so the admin cannot change their own role or ban themselves.
 *
 * @param {string|number} rawId User id from `data-user-id` or a pending action.
 * @returns {Object|null} Matching user or null.
 */
function findUser(rawId) {
  let userId;
  try {
    userId = normalizeId(rawId);
  } catch (error) {
    console.warn(error);
    return null;
  }

  if (currentUserId !== null && userId === currentUserId) return null;
  return data.users.find((user) => user.id === userId) || null;
}

/**
 * Replaces one product in the loaded list and repaints the page.
 *
 * Role: internal updater used after approve, reject, and delete. The service
 * already returns the saved product, so no list request is needed.
 *
 * @param {Object} updatedProduct Product returned by the service.
 * @returns {void}
 */
function replaceProduct(updatedProduct) {
  if (!updatedProduct) return;

  for (let index = 0; index < data.products.length; index++) {
    if (isSameId(data.products[index].id, updatedProduct.id)) {
      data.products[index] = updatedProduct;
      break;
    }
  }

  if (getPathName() === "/admin") renderAdmin();
}

/**
 * Replaces one user in the loaded list and repaints the page.
 *
 * Role: internal updater used after ban, unban, and role changes.
 *
 * @param {Object} updatedUser Safe user returned by the service.
 * @returns {void}
 */
function replaceUser(updatedUser) {
  if (!updatedUser) return;

  for (let index = 0; index < data.users.length; index++) {
    if (isSameId(data.users[index].id, updatedUser.id)) {
      data.users[index] = updatedUser;
      break;
    }
  }

  if (getPathName() === "/admin") renderAdmin();
}

/**
 * Runs one admin action: sends the request, applies the returned entry to the
 * loaded list, and shows a toast.
 *
 * Role: shared action runner for every admin change. It blocks double clicks
 * and keeps the lists unchanged when the request fails.
 *
 * @param {Function} request Service call that returns the changed entry.
 * @param {Function} applyResult `replaceProduct` or `replaceUser`.
 * @param {string} successMessage Toast text shown on success.
 * @returns {Promise<void>}
 */
async function runAction(request, applyResult, successMessage) {
  if (isActing) return;
  isActing = true;

  try {
    const result = await request();
    applyResult(result);
    showToast(successMessage, "success");
  } catch (error) {
    if (error instanceof ApiError) {
      showToast(
        "Check that the API is running on http://localhost:3000 and try again.",
        "danger",
      );
    } else if (error instanceof UnauthorizedActionError) {
      showToast(error.message || "You can't do that.", "danger");
    } else {
      showToast("Something went wrong. Please try again.", "danger");
    }
  } finally {
    isActing = false;
  }
}

/**
 * Opens the shared confirm dialog for a destructive admin action.
 *
 * Role: internal dialog opener for Ban, Delete product, and role changes.
 * No request is sent until the confirm button is clicked.
 *
 * @param {Object} action Stored as `pendingAction` for the confirm handler.
 * @param {string} title Dialog heading.
 * @param {string} message Dialog text naming the affected item.
 * @param {string} confirmLabel Confirm button text.
 * @param {"primary"|"danger"} tone Confirm button color meaning.
 * @returns {void}
 */
function openConfirmDialog(action, title, message, confirmLabel, tone) {
  const dialogRoot = $("#dialog-root");
  if (!dialogRoot) return;

  pendingAction = action;
  dialogRoot.innerHTML = confirmDialogTemplate({
    title: title,
    message: message,
    confirmLabel: confirmLabel,
    cancelLabel: "Cancel",
    confirmAction: "confirm-admin-action",
    tone: tone,
  });
  openDialog($("#app-dialog"));
}

/**
 * Runs the action confirmed in the confirm dialog.
 *
 * Role: internal confirm handler. Closes the dialog first, then runs the
 * matching service call through `runAction`.
 *
 * @returns {Promise<void>}
 */
async function confirmAdminAction() {
  if (isActing || !pendingAction) return;

  const action = pendingAction;
  pendingAction = null;
  closeDialog($("#app-dialog"));

  if (action.type === "delete-product") {
    const product = findProduct(action.id);
    if (!product || product.isDeleted) return;
    await runAction(
      function () {
        return deleteProduct(product);
      },
      replaceProduct,
      "Product deleted.",
    );
    return;
  }

  const user = findUser(action.id);
  if (!user) return;

  if (action.type === "ban-user") {
    await runAction(
      function () {
        return banUser(user.id);
      },
      replaceUser,
      "User banned.",
    );
  } else if (action.type === "change-role") {
    await runAction(
      function () {
        return updateUser(user.id, { role: action.role });
      },
      replaceUser,
      "User role updated.",
    );
  }
}

/**
 * Router entry for the admin page (`#/admin`).
 *
 * Role: shows the admin area. Every visit starts on the dashboard with empty
 * lists, so the data is fresh after the admin used the shop; each list is
 * then loaded only when a section needs it.
 *
 * @returns {Promise<void>}
 */
export async function showAdmin() {
  currentUserId = getLoggedInUserId();
  loaded.users = false;
  loaded.products = false;
  loaded.orders = false;
  data.users = [];
  data.products = [];
  data.orders = [];

  await loadActiveSection();
}

on(document, "click", '[data-action="retry-admin"]', function () {
  if (getPathName() !== "/admin") return;
  loadActiveSection();
});

on(document, "click", "[data-admin-section]", function (_event, button) {
  const section = button.dataset.adminSection;
  if (!SECTION_LOADERS[section]) return;

  activeSection = section;

  // Repainting replaces the page's mobile drawer with a closed one, so ask
  // the shell to close the open drawer first and release the scroll lock.
  document.dispatchEvent(new Event("app:refresh"));
  loadActiveSection();
});

on(
  document,
  "click",
  '[data-action="admin-approve-product"]',
  function (_event, button) {
    const holder = button.closest("[data-product-id]");
    if (!holder) return;

    const product = findProduct(holder.dataset.productId);
    if (!product || product.isDeleted) return;

    runAction(
      function () {
        return approveProduct(product.id);
      },
      replaceProduct,
      "Product approved.",
    );
  },
);

on(
  document,
  "click",
  '[data-action="admin-reject-product"]',
  function (_event, button) {
    const holder = button.closest("[data-product-id]");
    if (!holder) return;

    const product = findProduct(holder.dataset.productId);
    if (!product || product.isDeleted) return;

    runAction(
      function () {
        return rejectProduct(product.id);
      },
      replaceProduct,
      "Product rejected.",
    );
  },
);

on(
  document,
  "click",
  '[data-action="admin-delete-product"]',
  function (_event, button) {
    const holder = button.closest("[data-product-id]");
    if (!holder) return;

    const product = findProduct(holder.dataset.productId);
    if (!product || product.isDeleted) return;

    openConfirmDialog(
      { type: "delete-product", id: product.id },
      "Delete product?",
      `Delete "${product.title}"? It will no longer be shown in the shop or be available to buy.`,
      "Delete product",
      "danger",
    );
  },
);

on(
  document,
  "click",
  '[data-action="admin-ban-user"]',
  function (_event, button) {
    const holder = button.closest("[data-user-id]");
    if (!holder) return;

    const user = findUser(holder.dataset.userId);
    if (!user || !user.isActive) return;

    openConfirmDialog(
      { type: "ban-user", id: user.id },
      "Ban user?",
      `${user.name} will not be able to log in or buy anything until you unban the account.`,
      "Ban user",
      "danger",
    );
  },
);

on(
  document,
  "click",
  '[data-action="admin-unban-user"]',
  function (_event, button) {
    const holder = button.closest("[data-user-id]");
    if (!holder) return;

    const user = findUser(holder.dataset.userId);
    if (!user || user.isActive) return;

    runAction(
      function () {
        return activateUser(user.id);
      },
      replaceUser,
      "User unbanned.",
    );
  },
);

on(
  document,
  "click",
  '[data-action="admin-make-admin"], [data-action="admin-make-user"]',
  function (_event, button) {
    const holder = button.closest("[data-user-id]");
    if (!holder) return;

    const user = findUser(holder.dataset.userId);
    if (!user) return;

    const makeAdmin = button.dataset.action === "admin-make-admin";
    const role = makeAdmin ? "admin" : "user";

    openConfirmDialog(
      { type: "change-role", id: user.id, role: role },
      makeAdmin ? "Make admin?" : "Make user?",
      makeAdmin
        ? `${user.name} will be able to manage products, users, and orders.`
        : `${user.name} will lose admin access and keep a normal account.`,
      makeAdmin ? "Make admin" : "Make user",
      makeAdmin ? "primary" : "danger",
    );
  },
);

on(document, "click", '[data-action="confirm-admin-action"]', function () {
  confirmAdminAction();
});
