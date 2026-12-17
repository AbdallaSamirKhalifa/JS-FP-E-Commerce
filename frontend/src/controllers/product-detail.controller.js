import { ApiError } from "../errors/api-error.js";
import { NotFoundError } from "../errors/not-found-error.js";
import {
  getProductById,
  getSuggestedProducts,
} from "../services/product.service.js";
import { addItem } from "../services/cart.service.js";
import { on } from "../utils/dom.helper.js";
import { navigate } from "../utils/navigation.helper.js";
import { normalizeId } from "../utils/validation.helper.js";
import { showToast } from "../utils/toast.helper.js";
import { loadingStateTemplate } from "../views/components/loading-state.component.js";
import { messageCardTemplate } from "../views/components/message-card.component.js";
import { productDetailTemplate } from "../views/pages/product-detail.view.js";

let currentProduct = null;
let currentProductId = "";
let latestRequest = 0;
let scrollToTopOnRender = false;

/**
 * Paints the "Product not found" card into the app outlet.
 *
 * Role: shared not-found state for invalid ids and hidden/missing products.
 *
 * @param {HTMLElement} outlet The `#app` element.
 * @returns {void}
 */
function renderNotFound(outlet) {
  outlet.innerHTML = messageCardTemplate({
    title: "Product not found",
    message: "This product does not exist or is no longer available.",
    icon: "fa-triangle-exclamation",
    tone: "neutral",
    action: { href: "#/", label: "Back to Shop" },
  });
}

/**
 * Paints the load-error card with a Retry action into the app outlet.
 *
 * Role: error state shown when the API is down or returns a server error.
 *
 * @param {HTMLElement} outlet The `#app` element.
 * @param {Error} error The error thrown while loading the product.
 * @returns {void}
 */
function renderLoadError(outlet, error) {
  let message =
    "Something went wrong while loading this product. Please try again.";
  if (error instanceof ApiError) {
    message =
      "Check that the API is running on http://localhost:3000 and try again.";
  }

  outlet.innerHTML = messageCardTemplate({
    title: "Could not load product",
    message: message,
    icon: "fa-triangle-exclamation",
    tone: "danger",
    action: { label: "Retry", action: "retry-product-detail" },
  });
}

/**
 * Loads one product by id and renders loading, detail, not-found, or error.
 *
 * Role: central loader for the detail page. Ignores stale responses so fast
 * navigation between products cannot paint the wrong product.
 *
 * @param {string|number} rawId Product id from the route params.
 * @returns {Promise<void>}
 */
async function loadProduct(rawId) {
  const outlet = document.querySelector("#app");
  if (!outlet) return;

  const requestId = ++latestRequest;
  const shouldScrollToTop = scrollToTopOnRender;
  scrollToTopOnRender = false;
  currentProduct = null;
  outlet.innerHTML = loadingStateTemplate({ message: "Loading product…" });

  let productId;
  try {
    productId = normalizeId(rawId);
  } catch (error) {
    renderNotFound(outlet);
    return;
  }

  try {
    const product = await getProductById(productId);
    if (requestId !== latestRequest) return;

    let suggestedProducts = [];
    try {
      suggestedProducts = await getSuggestedProducts(product, 4);
    } catch (error) {
      console.warn("Could not load suggested products.", error);
    }
    if (requestId !== latestRequest) return;

    currentProduct = product;
    outlet.innerHTML = productDetailTemplate({
      product: product,
      suggestedProducts: suggestedProducts,
    });

    if (shouldScrollToTop) {
      const detailSection = outlet.querySelector("[data-product-detail]");
      if (detailSection) {
        detailSection.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    }
  } catch (error) {
    if (requestId !== latestRequest) return;

    if (error instanceof NotFoundError) {
      renderNotFound(outlet);
      return;
    }
    renderLoadError(outlet, error);
  }
}

/**
 * Router entry for the product detail route (`#/products/:id`).
 *
 * Role: reads the `:id` param, remembers it for retry, and delegates rendering
 * to `loadProduct`.
 *
 * @param {{params?: {id?: string}}} [context={}] Route context supplied by the router.
 * @returns {Promise<void>}
 */
export async function showProductDetail(context = {}) {
  const params = context.params || {};
  currentProductId = params.id || "";
  await loadProduct(currentProductId);
}

/**
 * Updates one quantity stepper's input value and button disabled states.
 *
 * Role: shared stepper behavior clamped between the stepper's `data-min` and
 * `data-max`, reused by any page using `quantityStepperTemplate`.
 *
 * @param {HTMLElement} stepper The `[data-quantity-stepper]` wrapper.
 * @param {number|string} rawValue Requested quantity.
 * @returns {void}
 */
function updateStepper(stepper, rawValue) {
  const input = stepper.querySelector("[data-quantity-input]");
  const minusButton = stepper.querySelector(
    '[data-action="decrease-quantity"]',
  );
  const plusButton = stepper.querySelector('[data-action="increase-quantity"]');
  if (!input) return;

  const min = Number.parseInt(stepper.dataset.min, 10);
  const max = Number.parseInt(stepper.dataset.max, 10);
  const safeMin = Number.isInteger(min) && min >= 1 ? min : 1;
  const safeMax = Number.isInteger(max) && max >= safeMin ? max : safeMin;

  let value = Number.parseInt(rawValue, 10);
  if (!Number.isInteger(value)) value = safeMin;
  if (value < safeMin) value = safeMin;
  if (value > safeMax) value = safeMax;

  input.value = value;
  if (minusButton) minusButton.disabled = value <= safeMin;
  if (plusButton) plusButton.disabled = value >= safeMax;
}

on(
  document,
  "click",
  '[data-action="decrease-quantity"]',
  function (_event, button) {
    const stepper = button.closest("[data-quantity-stepper]");
    if (!stepper) return;

    const input = stepper.querySelector("[data-quantity-input]");
    if (!input) return;

    updateStepper(stepper, Number.parseInt(input.value, 10) - 1);
  },
);

on(
  document,
  "click",
  '[data-action="increase-quantity"]',
  function (_event, button) {
    const stepper = button.closest("[data-quantity-stepper]");
    if (!stepper) return;

    const input = stepper.querySelector("[data-quantity-input]");
    if (!input) return;

    updateStepper(stepper, Number.parseInt(input.value, 10) + 1);
  },
);

on(document, "change", "[data-quantity-input]", function (_event, input) {
  const stepper = input.closest("[data-quantity-stepper]");
  if (!stepper) return;

  updateStepper(stepper, input.value);
});

/**
 * Reads the current detail-page quantity stepper value.
 *
 * Role: shared helper for Add to cart and Buy now so both add the same
 * selected quantity and normalize out-of-range input through `updateStepper`.
 *
 * @returns {number} Selected quantity (at least 1).
 */
function readSelectedQuantity() {
  let quantity = 1;
  const stepper = document.querySelector("[data-quantity-stepper]");
  if (stepper) {
    const input = stepper.querySelector("[data-quantity-input]");
    if (input) {
      updateStepper(stepper, input.value);
      quantity = Number.parseInt(input.value, 10) || 1;
    }
  }
  return quantity;
}

on(document, "click", '[data-action="add-to-cart"]', function () {
  if (!currentProduct) return;

  addItem(currentProduct, readSelectedQuantity());
  showToast("Product added to cart.", "success");
  document.dispatchEvent(new Event("app:refresh"));
});

on(document, "click", '[data-action="buy-now"]', function () {
  if (!currentProduct) return;

  addItem(currentProduct, readSelectedQuantity());
  document.dispatchEvent(new Event("app:refresh"));
  navigate("/checkout");
});

on(document, "click", '[data-action="retry-product-detail"]', function () {
  loadProduct(currentProductId);
});

on(document, "click", "[data-suggested-products] a", function () {
  scrollToTopOnRender = true;
});
