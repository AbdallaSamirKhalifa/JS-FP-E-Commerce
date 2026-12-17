import { escapeHTML } from "../../utils/dom.helper.js";
import { formatPrice } from "../../utils/format.helper.js";
import { dialogTemplate } from "./dialog.component.js";
import { summaryRowTemplate } from "./summary-row.component.js";

/**
 * Renders the order-placed confirmation dialog.
 *
 * Role: checkout success dialog. Shows the saved order number, total item
 * quantity, and total amount, with links to order history or back to the shop.
 * Both links use the shared `close-dialog` action before navigating.
 *
 * @param {Object} [options]
 * @param {Object} [options.order={}] Saved order with `id`, `items`, and `totalAmount`.
 * @param {string} [options.dialogId="app-dialog"] Dialog element id.
 * @returns {string} Order confirmation dialog HTML string.
 */
export function orderConfirmationDialogTemplate({
  order = {},
  dialogId = "app-dialog",
} = {}) {
  let itemCount = 0;
  if (Array.isArray(order.items)) {
    for (const item of order.items) {
      const quantity = Number(item.quantity) || 0;
      itemCount += quantity;
    }
  }

  const orderLabel = order.id ?? "";
  const itemWord = itemCount === 1 ? "item" : "items";
  const totalText = formatPrice(order.totalAmount);

  const bodyHtml = `
    <div class="space-y-4">
      <div class="flex items-start gap-3">
        <span class="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
          <i class="fa-solid fa-check text-lg" aria-hidden="true"></i>
        </span>
        <div>
          <p class="text-base font-semibold text-gray-900">Thank you! Your order is confirmed.</p>
          <p class="mt-1 text-sm text-gray-600">Keep this order number for your records.</p>
        </div>
      </div>

      <div class="rounded-lg border border-gray-200 bg-gray-50 p-4">
        ${summaryRowTemplate({
          label: "Order",
          value: `#${orderLabel}`,
        })}
        ${summaryRowTemplate({
          label: "Items",
          value: `${itemCount} ${itemWord}`,
          styling: "mt-2",
        })}
        ${summaryRowTemplate({
          label: "Total",
          value: totalText,
          emphasis: true,
          styling: "mt-3 border-t border-gray-200 pt-3",
        })}
      </div>
    </div>`;

  const actionsHtml = `
    <a href="#/"
       data-action="close-dialog"
       class="inline-flex h-10 items-center justify-center rounded-lg border border-gray-300 bg-white px-4 text-sm font-semibold text-gray-700 transition-colors hover:bg-gray-50">
      Keep shopping
    </a>
    <a href="#/orders"
       data-action="close-dialog"
       class="inline-flex h-10 items-center justify-center rounded-lg bg-blue-600 px-4 text-sm font-semibold text-white transition-colors hover:bg-blue-700">
      View my orders
    </a>`;

  return dialogTemplate({
    id: dialogId,
    title: "Order placed",
    bodyHtml: bodyHtml,
    actionsHtml: actionsHtml,
    size: "max-w-md",
  });
}
