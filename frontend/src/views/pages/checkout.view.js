import { escapeHTML } from "../../utils/dom.helper.js";
import { formatPrice } from "../../utils/format.helper.js";
import { cartItemRowTemplate } from "../components/cart-item-row.component.js";
import { formMessageTemplate } from "../components/form-message.component.js";
import { pageHeaderTemplate } from "../components/page-header.component.js";
import { summaryCardTemplate } from "../components/summary-card.component.js";

/**
 * Renders the checkout page content.
 *
 * Role: pure view for `#/checkout`. Shows the demo notice, optional inline
 * error message, editable cart line rows, and the order summary card with the
 * Place order action. Empty-cart and auth behavior live in the controller/guard.
 *
 * @param {Object} [options]
 * @param {Array<Object>} [options.items=[]] Cart items to review.
 * @param {number} [options.count=0] Total quantity of items.
 * @param {number} [options.total=0] Cart total.
 * @param {string} [options.message=""] Inline error message shown above the layout.
 * @param {"danger"|"success"|"info"} [options.messageTone="danger"] Inline message tone.
 * @param {boolean} [options.isPlacingOrder=false] Whether an order request is in progress.
 * @returns {string} Checkout page HTML string.
 */
export function checkoutTemplate({
  items = [],
  count = 0,
  total = 0,
  message = "",
  messageTone = "danger",
  isPlacingOrder = false,
} = {}) {
  const safeItems = Array.isArray(items) ? items : [];

  const rowsHtml = [];
  for (const item of safeItems) {
    rowsHtml.push(cartItemRowTemplate({ item: item, mode: "checkout" }));
  }

  const buttonLabel = isPlacingOrder ? "Placing order…" : "Place order";
  const disabledAttr = isPlacingOrder ? " disabled" : "";

  const actionHtml = `
    <button type="button"
            data-action="place-order"
            class="inline-flex h-11 w-full cursor-pointer items-center justify-center rounded-lg bg-blue-600 px-6 text-sm font-semibold text-white transition-colors hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-gray-300 disabled:text-gray-500"
            ${disabledAttr}>
      ${escapeHTML(buttonLabel)}
    </button>
    <p class="text-center text-xs text-gray-500">You will confirm the mock payment in the next step.</p>`;

  const summaryHtml = summaryCardTemplate({
    title: "Order summary",
    rows: [
      { label: "Items", value: count },
      { label: "Delivery", value: "Free" },
    ],
    total: { label: "Total", value: formatPrice(total) },
    actionHtml: actionHtml,
    styling: "h-fit lg:sticky lg:top-24",
  });

  return `<section class="space-y-6">
      ${pageHeaderTemplate({
        title: "Checkout",
        subtitle: "Review your items and place your order.",
      })}

      ${formMessageTemplate({
        message:
          "Delivery address and payment are skipped — this is a demo checkout.",
        tone: "info",
      })}

      <div data-checkout-message>
        ${formMessageTemplate({ message: message, tone: messageTone })}
      </div>

      <div class="grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <section class="rounded-xl border border-gray-200 bg-white px-5 shadow-sm">
          <h2 class="border-b border-gray-200 py-4 text-lg font-bold text-gray-900">
            Items (${escapeHTML(count)})
          </h2>
          <div class="divide-y divide-gray-200">${rowsHtml.join("")}</div>
        </section>

        ${summaryHtml}
      </div>
    </section>`;
}
