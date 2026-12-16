import { escapeHTML } from "../../utils/dom.helper.js";
import { formatPrice, truncate } from "../../utils/format.helper.js";
import { LOW_STOCK_LIMIT } from "../../config.js";
import { badgeTemplate } from "./badge.component.js";
import { productThumbTemplate } from "./product-thumb.component.js";

/**
 * Maps a product stock amount to a human label and badge tone.
 *
 * Role: shared stock status rule used by product cards (and future product
 * detail/seller views).
 *
 * @param {number} stock Product stock count.
 * @returns {{label: string, tone: "danger"|"warning"|"success"}} Badge label and tone.
 */
export function stockStatus(stock) {
  if (stock <= 0) return { label: "Out of stock", tone: "danger" };
  if (stock <= LOW_STOCK_LIMIT) {
    return { label: `Only ${stock} left`, tone: "warning" };
  }
  return { label: "In stock", tone: "success" };
}

/**
 * Renders one catalog product card.
 *
 * Role: product tile for the catalog grid. The whole card is a single link to
 * the product detail hash (`#/products/:id`), showing the image, title, short
 * description, price, stock badge, and a "View product" visual pill.
 *
 * @param {Object} [params]
 * @param {Object} params.product Product data to display.
 * @param {string} [params.href] Destination hash link for the whole card.
 * @param {string} [params.styling=""] Extra trusted classes for the card link.
 * @returns {string} Product card HTML string.
 */
export function productCardTemplate({
  product,
  href = `#/products/${product.id}`,
  styling = "",
} = {}) {
  const stock = stockStatus(product.stock);
  const description = truncate(product.description, 96);
  const safeHref = escapeHTML(href);

  return `<article class="h-full">
      <a href="${safeHref}"
         class="group flex h-full cursor-pointer flex-col overflow-hidden rounded-xl border border-gray-200 bg-white transition-colors hover:border-blue-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 ${styling}">
        ${productThumbTemplate({
          src: product.image,
          alt: product.title,
          size: "md",
        })}

        <div class="flex flex-1 flex-col gap-2 p-4">
          <div class="flex items-start justify-between gap-3">
            <h2 class="text-base font-semibold text-gray-900 transition-colors group-hover:text-blue-600">
              ${escapeHTML(product.title)}
            </h2>
            ${badgeTemplate({ label: stock.label, tone: stock.tone })}
          </div>

          <p class="text-sm text-gray-600">${escapeHTML(description)}</p>

          <div class="mt-auto flex items-center justify-between gap-3 pt-4">
            <span class="text-lg font-bold text-gray-900">${escapeHTML(formatPrice(product.price))}</span>
            <span class="inline-flex h-10 items-center justify-center rounded-lg bg-blue-600 px-4 text-sm font-semibold text-white transition-colors group-hover:bg-blue-700">
              View product
            </span>
          </div>
        </div>
      </a>
    </article>`;
}
