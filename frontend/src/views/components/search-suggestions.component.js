import { escapeHTML } from "../../utils/dom.helper.js";
import { formatPrice } from "../../utils/format.helper.js";
import { productThumbTemplate } from "./product-thumb.component.js";

/**
 * Renders the search suggestion dropdown shown under the catalog search input.
 *
 * Role: visual dropdown for memory-backed product suggestions. Each suggestion
 * links to `#/products/:id` (same destination as a product card); when there
 * are no matches it shows a hint telling the user to press Enter to search the shop.
 *
 * @param {Object} [options]
 * @param {string} [options.term=""] Current search text; empty hides the dropdown.
 * @param {Array<Object>} [options.suggestions=[]] Cached products matching the term.
 * @returns {string} Suggestions dropdown HTML string, or `""` when term is empty.
 */
export function searchSuggestionsTemplate({
  term = "",
  suggestions = [],
} = {}) {
  if (!term) return "";

  if (suggestions.length === 0) {
    return `<div class="absolute left-0 right-0 z-20 mt-1 rounded-lg border border-gray-200 bg-white px-4 py-3 text-sm text-gray-600 shadow-lg">
        No saved matches. Press Enter to search the shop.
      </div>`;
  }

  const items = suggestions
    .map((product) => {
      const href = `#/products/${escapeHTML(product.id)}`;

      return `<li>
          <a href="${href}" class="flex items-center gap-3 px-3 py-2 hover:bg-blue-50 focus:bg-blue-50 focus:outline-none">
            ${productThumbTemplate({
              src: product.image,
              alt: product.title,
              size: "sm",
            })}
            <span class="min-w-0 flex-1">
              <span class="block truncate text-sm font-semibold text-gray-900">${escapeHTML(product.title)}</span>
              <span class="block text-xs text-gray-500">${escapeHTML(formatPrice(product.price))}</span>
            </span>
          </a>
        </li>`;
    })
    .join("");

  return `<div class="absolute left-0 right-0 z-20 mt-1 overflow-hidden rounded-lg border border-gray-200 bg-white py-1 shadow-lg">
      <p class="px-3 pb-1 pt-1 text-xs font-medium text-gray-500">Suggestions</p>
      <ul>${items}</ul>
    </div>`;
}
