import { escapeHTML } from "../../utils/dom.helper.js";
import { formatPrice } from "../../utils/format.helper.js";
import { buttonTemplate } from "./button.component.js";
import { cartItemRowTemplate } from "./cart-item-row.component.js";
import { messageCardTemplate } from "./message-card.component.js";
import { summaryRowTemplate } from "./summary-row.component.js";

/**
 * Renders the cart drawer overlay (desktop right drawer, mobile bottom sheet).
 *
 * Role: pure, data-driven drawer HTML built by `app.js` from cart service data.
 * Logged-in users get an active "Go to checkout" link; guests get a disabled
 * checkout button plus Log in / Register links handled by the shell. Empty
 * carts show a neutral message card and hide the footer.
 *
 * @param {Object} [options]
 * @param {Array<Object>} [options.items=[]] Cart items to display.
 * @param {number} [options.count=0] Number of cart items shown in the heading.
 * @param {number} [options.total=0] Cart total.
 * @param {boolean} [options.isLoggedIn=false] Whether the viewer can check out directly.
 * @returns {string} Cart drawer HTML string.
 */
export function cartDrawerTemplate({
  items = [],
  count = 0,
  total = 0,
  isLoggedIn = false,
} = {}) {
  const safeItems = Array.isArray(items) ? items : [];

  let bodyHtml = "";
  if (safeItems.length === 0) {
    bodyHtml = messageCardTemplate({
      title: "Your cart is empty",
      message: "Browse the shop and add something you like.",
      icon: "fa-cart-shopping",
      tone: "neutral",
      action: { label: "Continue shopping", action: "close-cart" },
    });
  } else {
    const rowsHtml = [];
    for (const item of safeItems) {
      rowsHtml.push(cartItemRowTemplate({ item: item, mode: "drawer" }));
    }
    bodyHtml = `<div class="divide-y divide-gray-200">${rowsHtml.join("")}</div>`;
  }

  let footerHtml = "";
  if (safeItems.length > 0) {
    let actionHtml = "";
    if (isLoggedIn) {
      actionHtml = `
        <a href="#/checkout"
           data-action="close-cart"
           class="inline-flex h-11 w-full items-center justify-center rounded-lg bg-blue-600 px-6 text-sm font-semibold text-white transition-colors hover:bg-blue-700">
          Go to checkout
        </a>
        ${buttonTemplate(
          "close-cart",
          "Continue shopping",
          "inline-flex h-11 w-full items-center justify-center rounded-lg border border-gray-300 bg-white px-6 text-sm font-semibold text-gray-700 transition-colors hover:bg-gray-50",
        )}`;
    } else {
      actionHtml = `
        <button type="button"
                disabled
                class="inline-flex h-11 w-full cursor-not-allowed items-center justify-center rounded-lg bg-gray-200 px-6 text-sm font-semibold text-gray-500">
          Go to checkout
        </button>
        <p class="text-center text-sm text-gray-600">Log in or register to continue to checkout.</p>
        <div class="flex items-center justify-center gap-3 text-sm font-semibold">
          <a href="#/login" data-action="cart-login-checkout" class="text-blue-600 hover:underline">Log in</a>
          <span class="text-gray-300" aria-hidden="true">|</span>
          <a href="#/register" data-action="cart-register-checkout" class="text-blue-600 hover:underline">Register</a>
        </div>
        ${buttonTemplate(
          "close-cart",
          "Continue shopping",
          "inline-flex h-11 w-full items-center justify-center rounded-lg border border-gray-300 bg-white px-6 text-sm font-semibold text-gray-700 transition-colors hover:bg-gray-50",
        )}`;
    }

    footerHtml = `<div class="space-y-3 border-t border-gray-200 bg-gray-50 p-5">
        <p class="rounded-lg bg-blue-50 px-3 py-2 text-xs font-medium text-blue-700">
          Free delivery on every order.
        </p>
        ${summaryRowTemplate({
          label: "Total",
          value: formatPrice(total),
          emphasis: true,
        })}
        <div class="space-y-3">${actionHtml}</div>
      </div>`;
  }

  return `<div id="cart-drawer"
       data-cart-overlay
       role="dialog"
       aria-modal="true"
       aria-labelledby="cart-drawer-title"
       class="fixed inset-0 z-50 flex items-end bg-gray-900/45 backdrop-blur-sm md:items-stretch md:justify-end">
      <aside class="flex max-h-[85vh] w-full flex-col rounded-t-xl bg-white shadow-xl md:ml-auto md:h-full md:max-h-none md:max-w-sm md:rounded-none">
        <header class="flex items-center justify-between border-b border-gray-200 px-5 py-4">
          <h2 id="cart-drawer-title" class="text-lg font-bold text-gray-900">
            Your cart (${escapeHTML(count)})
          </h2>
          ${buttonTemplate(
            "close-cart",
            '<i class="fa-solid fa-xmark" aria-hidden="true"></i>',
            "text-xl text-gray-500 transition-colors hover:text-blue-600",
            "Close cart",
          )}
        </header>

        <div class="flex-1 overflow-y-auto px-5" data-cart-body>
          ${bodyHtml}
        </div>

        ${footerHtml}
      </aside>
    </div>`;
}
