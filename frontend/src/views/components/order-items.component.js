import { escapeHTML } from "../../utils/dom.helper.js";
import { formatPrice } from "../../utils/format.helper.js";
import { badgeTemplate } from "./badge.component.js";

/**
 * Renders an order's saved item list.
 *
 * Role: shared order-items view used by buyer history, order confirmation, and
 * later seller/admin order screens. Each line shows the saved snapshot title
 * (falling back to `Product #id`), unit price, quantity, line total, and an
 * optional "Out of stock" badge when the controller marks it unavailable.
 *
 * @param {Object} [options]
 * @param {Array<{productId: number, title?: string, unitPrice?: number, quantity: number, outOfStock?: boolean}>} [options.items=[]] Order items to render.
 * @param {string} [options.styling=""] Extra trusted classes for the list.
 * @returns {string} Order items HTML string.
 */
export function orderItemsTemplate({ items = [], styling = "" } = {}) {
  if (!Array.isArray(items) || items.length === 0) {
    return `<p class="text-sm text-gray-500">No items.</p>`;
  }

  const rowsHtml = [];
  for (const item of items) {
    let title = `Product #${item.productId}`;
    if (typeof item.title === "string" && item.title.trim() !== "") {
      title = item.title;
    }

    const quantity = Number(item.quantity) || 0;
    const hasPrice =
      item.unitPrice !== undefined &&
      item.unitPrice !== null &&
      Number.isFinite(Number(item.unitPrice));
    const unitPrice = hasPrice ? Number(item.unitPrice) : 0;
    const priceText = hasPrice ? formatPrice(unitPrice) : "—";
    const lineTotalText = hasPrice
      ? formatPrice(Math.round(unitPrice * quantity * 100) / 100)
      : "—";

    const stockBadge =
      item.outOfStock === true
        ? badgeTemplate({
            label: "Out of stock",
            tone: "danger",
            styling: "mt-1.5",
          })
        : "";

    rowsHtml.push(`<li class="flex items-start justify-between gap-3">
        <div class="min-w-0">
          <p class="font-medium text-gray-900">${escapeHTML(title)}</p>
          <p class="mt-0.5 text-xs text-gray-600">
            ${escapeHTML(quantity)} &times; ${escapeHTML(priceText)}
          </p>
          ${stockBadge}
        </div>
        <span class="shrink-0 text-sm font-semibold text-gray-900">
          ${escapeHTML(lineTotalText)}
        </span>
      </li>`);
  }

  return `<ul class="space-y-3 ${styling}" data-order-items>
      ${rowsHtml.join("")}
    </ul>`;
}
