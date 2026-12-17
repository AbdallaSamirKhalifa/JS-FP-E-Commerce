import { ApiError } from "../errors/api-error.js";
import { UnauthorizedActionError } from "../errors/unauthorized-action.js";
import { getProductsByIds } from "../services/product.service.js";
import { getOrderHistory } from "../services/user.service.js";
import { $, on } from "../utils/dom.helper.js";
import { normalizeId } from "../utils/validation.helper.js";
import { loadingStateTemplate } from "../views/components/loading-state.component.js";
import { messageCardTemplate } from "../views/components/message-card.component.js";
import { buyerOrdersTemplate } from "../views/pages/buyer-orders.view.js";

let latestRequest = 0;

/**
 * Loads the logged-in buyer's orders and paints loading, empty, error, or list.
 *
 * Role: central loader for `#/orders`. Sorts newest first by numeric order id,
 * checks availability of all ordered products in one batch request, and marks
 * each item `outOfStock` when its product is missing/unapproved or has no
 * stock, while keeping the saved snapshot title and price visible.
 *
 * @returns {Promise<void>}
 */
async function loadBuyerOrders() {
  const outlet = $("#app");
  if (!outlet) return;

  const requestId = ++latestRequest;
  outlet.innerHTML = loadingStateTemplate({ message: "Loading your orders…" });

  try {
    const result = await getOrderHistory();
    if (requestId !== latestRequest) return;

    const orders = Array.isArray(result) ? result.slice() : [];
    orders.sort(function (first, second) {
      return Number(second.id) - Number(first.id);
    });

    if (orders.length === 0) {
      outlet.innerHTML = messageCardTemplate({
        title: "No orders yet",
        message: "When you place an order, it will appear here.",
        icon: "fa-receipt",
        tone: "neutral",
        action: { href: "#/", label: "Start shopping" },
      });
      return;
    }

    // Collect every product id once; one batch call covers the whole history.
    const productIds = [];
    for (const order of orders) {
      if (!Array.isArray(order.items)) continue;
      for (const item of order.items) {
        let productId;
        try {
          productId = normalizeId(item.productId);
        } catch (error) {
          continue;
        }
        if (!productIds.includes(productId)) {
          productIds.push(productId);
        }
      }
    }

    let availabilityById = null;
    if (productIds.length > 0) {
      try {
        const products = await getProductsByIds(productIds);
        availabilityById = new Map();
        for (const product of products) {
          availabilityById.set(
            normalizeId(product.id),
            Number(product.stock) > 0,
          );
        }
      } catch (error) {
        // If only the availability check fails, keep showing the saved snapshots.
        console.warn("Could not check product availability for orders.", error);
        availabilityById = null;
      }
    }

    if (requestId !== latestRequest) return;

    const viewOrders = [];
    for (const order of orders) {
      const viewItems = [];
      for (const item of order.items || []) {
        let outOfStock = false;
        if (availabilityById) {
          const productId = normalizeId(item.productId);
          outOfStock = availabilityById.get(productId) !== true;
        }

        viewItems.push({
          productId: item.productId,
          title: item.title,
          unitPrice: item.unitPrice,
          quantity: item.quantity,
          outOfStock: outOfStock,
        });
      }

      viewOrders.push({
        id: order.id,
        userId: order.userId,
        totalAmount: order.totalAmount,
        items: viewItems,
      });
    }

    outlet.innerHTML = buyerOrdersTemplate({ orders: viewOrders });
  } catch (error) {
    if (requestId !== latestRequest) return;

    let message =
      "Something went wrong while loading your orders. Please try again.";
    if (error instanceof ApiError) {
      message =
        "Check that the API is running on http://localhost:3000 and try again.";
    } else if (error instanceof UnauthorizedActionError) {
      message = error.message;
    }

    outlet.innerHTML = messageCardTemplate({
      title: "Could not load orders",
      message: message,
      icon: "fa-triangle-exclamation",
      tone: "danger",
      action: { label: "Retry", action: "retry-buyer-orders" },
    });
  }
}

/**
 * Router entry for the buyer orders route (`#/orders`).
 *
 * Role: loads the current user's order history; protected by `requireAuth`.
 *
 * @returns {Promise<void>}
 */
export async function showBuyerOrders() {
  await loadBuyerOrders();
}

on(document, "click", '[data-action="retry-buyer-orders"]', function () {
  loadBuyerOrders();
});
