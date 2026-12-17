import { ApiError } from "../errors/api-error.js";
import { UnauthorizedActionError } from "../errors/unauthorized-action.js";
import { UnauthorizedError } from "../errors/unauthorized-error.js";
import { ValidationError } from "../errors/validation-error.js";
import {
  clearCart,
  getCart,
  getCartCount,
  getTotal,
  removeItem,
  syncCart,
  updateQuantity,
} from "../services/cart.service.js";
import { createOrder } from "../services/order.service.js";
import { getProductsByIds } from "../services/product.service.js";
import { $, on } from "../utils/dom.helper.js";
import { closeDialog, openDialog } from "../utils/dialog.helper.js";
import { formatPrice } from "../utils/format.helper.js";
import { getPathName } from "../utils/navigation.helper.js";
import { confirmDialogTemplate } from "../views/components/confirm-dialog.component.js";
import { messageCardTemplate } from "../views/components/message-card.component.js";
import { orderConfirmationDialogTemplate } from "../views/components/order-confirmation-dialog.component.js";
import { checkoutTemplate } from "../views/pages/checkout.view.js";

let isPlacingOrder = false;

/**
 * Paints the checkout page, empty-cart card, or an inline error state.
 *
 * Role: single render entry for checkout. Reads the cart once and passes the
 * cleaned items plus count/total to the pure view; when the cart is empty
 * it paints the shared neutral message card instead.
 *
 * @param {Object} [options={}]
 * @param {string} [options.message=""] Inline message shown above the checkout layout.
 * @param {"danger"|"success"|"info"} [options.messageTone="danger"] Inline message tone.
 * @returns {void}
 */
function renderCheckout({ message = "", messageTone = "danger" } = {}) {
  const outlet = $("#app");
  if (!outlet) return;

  const items = getCart();
  if (items.length === 0) {
    outlet.innerHTML = messageCardTemplate({
      title: "Your cart is empty",
      message: message || "Add a product to your cart before checking out.",
      icon: "fa-cart-shopping",
      tone: "neutral",
      action: { href: "#/", label: "Back to Shop" },
    });
    return;
  }

  outlet.innerHTML = checkoutTemplate({
    items: items,
    count: getCartCount(items),
    total: getTotal(items),
    message: message,
    messageTone: messageTone,
    isPlacingOrder: isPlacingOrder,
  });
}

/**
 * Updates the Place order button's disabled/loading state in place.
 *
 * Role: prevents double submits while the batch product fetch and order POST
 * are in flight without re-rendering the whole checkout page.
 *
 * @returns {void}
 */
function updatePlaceOrderButton() {
  const button = $('[data-action="place-order"]');
  if (!button) return;

  button.disabled = isPlacingOrder;
  button.textContent = isPlacingOrder ? "Placing order…" : "Place order";
}

/**
 * Finds one cart line by product id.
 *
 * Role: small lookup helper used by the checkout row controls.
 *
 * @param {Array<Object>} items Cart items.
 * @param {string|number} productId Product id to find.
 * @returns {Object|null} Matching cart item or null.
 */
function findCartItem(items, productId) {
  return (
    items.find((item) => String(item.productId) === String(productId)) || null
  );
}

/**
 * Opens the mock-payment confirmation dialog for the current cart total.
 *
 * Role: first step of Place order. Confirm continues to the order flow via
 * `confirm-place-order`; Cancel/close keeps the cart unchanged.
 *
 * @param {Array<Object>} items Current cart items.
 * @returns {void}
 */
function openPaymentConfirmDialog(items) {
  const dialogRoot = $("#dialog-root");
  if (!dialogRoot) return;

  const total = formatPrice(getTotal(items));
  dialogRoot.innerHTML = confirmDialogTemplate({
    title: "Confirm payment",
    message: `Pay ${total} to place your order? This is a mock payment — no real charge is made.`,
    confirmLabel: `Pay ${total}`,
    cancelLabel: "Cancel",
    confirmAction: "confirm-place-order",
    tone: "primary",
  });

  openDialog($("#app-dialog"));
}

/**
 * Opens the order-placed confirmation dialog with the saved order summary.
 *
 * Role: checkout success dialog; both action links navigate after closing.
 *
 * @param {Object} order Saved order with `id`, `items`, and `totalAmount`.
 * @returns {void}
 */
function openOrderConfirmationDialog(order) {
  const dialogRoot = $("#dialog-root");
  if (!dialogRoot) return;

  dialogRoot.innerHTML = orderConfirmationDialogTemplate({ order: order });
  openDialog($("#app-dialog"));
}

/**
 * Creates the order after a payment confirmation.
 *
 * Role: checkout submit flow. Re-fetches all cart products in one batch call,
 * syncs cart snapshots/stock, aborts with readable inline errors when items
 * changed, then sends one `POST /orders`, clears the cart, and shows the
 * confirmation dialog. Cart is preserved on every failure.
 *
 * @returns {Promise<void>}
 */
async function placeOrder() {
  const cart = getCart();
  if (cart.length === 0) {
    isPlacingOrder = false;
    renderCheckout();
    return;
  }

  const cartIds = cart.map((item) => item.productId);

  try {
    const freshProducts = await getProductsByIds(cartIds);
    if (getPathName() !== "/checkout") return;

    const productsById = new Map();
    freshProducts.forEach((product) => {
      productsById.set(product.id, product);
    });

    // Update snapshots and catch removed/unapproved/out-of-stock lines.
    const synced = syncCart(freshProducts);

    if (synced.updated) {
      document.dispatchEvent(new Event("app:refresh"));
      isPlacingOrder = false;
      renderCheckout({
        message: synced.problem,
      });
      return;
    }

    const orderItems = [];
    for (const item of synced.items) {
      const product = productsById.get(item.productId);
      if (!product) continue;
      orderItems.push({ product: product, quantity: item.quantity });
    }

    const order = await createOrder(orderItems);

    clearCart();
    document.dispatchEvent(new Event("app:refresh"));
    isPlacingOrder = false;

    if (getPathName() === "/checkout") {
      renderCheckout();
      openOrderConfirmationDialog(order);
    }
  } catch (error) {
    isPlacingOrder = false;
    if (getPathName() !== "/checkout") return;
    console.error(error);
    let message =
      "Something went wrong while placing your order. Please try again.";
    if (error instanceof ValidationError) {
      message = error.message;
    } else if (error instanceof ApiError) {
      message =
        "Could not place your order. Check that the API is running and try again.";
    } else if (
      error instanceof UnauthorizedActionError ||
      error instanceof UnauthorizedError
    ) {
      message = "Please log in again to place your order.";
    }

    renderCheckout({ message: message });
  }
}

/**
 * Router entry for the checkout route (`#/checkout`).
 *
 * Role: resets the submit state and paints checkout; protected by `requireAuth`.
 *
 * @returns {void}
 */
export function showCheckout() {
  isPlacingOrder = false;
  renderCheckout();
}

/**
 * Applies a quantity change to one checkout cart row and repaints the page.
 *
 * Role: shared handler for the checkout row stepper buttons and input.
 *
 * @param {string|number} productId Product id from the row.
 * @param {number} quantity Requested positive quantity.
 * @returns {void}
 */
function applyCheckoutQuantity(productId, quantity) {
  if (isPlacingOrder) return;

  updateQuantity(productId, quantity);
  document.dispatchEvent(new Event("app:refresh"));
  renderCheckout();
}

// Place order opens the mock-payment confirmation; no request is sent yet.
on(document, "click", '[data-action="place-order"]', function () {
  if (isPlacingOrder) return;

  const items = getCart();
  if (items.length === 0) {
    renderCheckout();
    return;
  }

  openPaymentConfirmDialog(items);
});

// Confirming payment closes the dialog and starts the single order flow.
on(
  document,
  "click",
  '[data-action="confirm-place-order"]',
  async function (_event, button) {
    if (isPlacingOrder) return;

    isPlacingOrder = true;
    const dialog = button.closest("dialog");
    closeDialog(dialog);
    updatePlaceOrderButton();

    await placeOrder();
  },
);

// Checkout cart row controls: quantity stepper and Remove.
on(
  document,
  "click",
  '[data-cart-row="checkout"] [data-action="decrease-quantity"]',
  function (_event, button) {
    const row = button.closest('[data-cart-row="checkout"]');
    if (!row) return;

    const item = findCartItem(getCart(), row.dataset.productId);
    if (!item) return;
    applyCheckoutQuantity(item.productId, item.quantity - 1);
  },
);

on(
  document,
  "click",
  '[data-cart-row="checkout"] [data-action="increase-quantity"]',
  function (_event, button) {
    const row = button.closest('[data-cart-row="checkout"]');
    if (!row) return;

    const item = findCartItem(getCart(), row.dataset.productId);
    if (!item) return;
    applyCheckoutQuantity(item.productId, item.quantity + 1);
  },
);

on(
  document,
  "change",
  '[data-cart-row="checkout"] [data-quantity-input]',
  function (_event, input) {
    const row = input.closest('[data-cart-row="checkout"]');
    if (!row) return;

    const quantity = Number.parseInt(input.value, 10);
    if (!Number.isInteger(quantity) || quantity <= 0) {
      renderCheckout();
      return;
    }
    applyCheckoutQuantity(row.dataset.productId, quantity);
  },
);

on(
  document,
  "click",
  '[data-cart-row="checkout"] [data-action="remove-cart-item"]',
  function (_event, button) {
    if (isPlacingOrder) return;

    const row = button.closest('[data-cart-row="checkout"]');
    if (!row) return;

    removeItem(row.dataset.productId);
    document.dispatchEvent(new Event("app:refresh"));
    renderCheckout();
  },
);
