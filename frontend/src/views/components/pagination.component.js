import { escapeHTML } from "../../utils/dom.helper.js";
import { CATALOG_PAGE_SIZE } from "../../config.js";

const BUTTON_CLASS =
  "inline-flex h-10 cursor-pointer items-center justify-center rounded-lg border border-gray-300 bg-white px-3 text-sm font-medium text-gray-700 transition-colors hover:border-blue-300 hover:bg-blue-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500";
const DISABLED_CLASS =
  "inline-flex h-10 cursor-not-allowed items-center justify-center rounded-lg border border-gray-200 bg-gray-50 px-3 text-sm font-medium text-gray-400";

/**
 * Renders a simple pagination bar: Previous, "Page X of Y", Next.
 *
 * Role: shared page navigation for lists such as the catalog. Buttons carry
 * `data-action` and `data-page` so a page controller can handle clicks once.
 * The bar is hidden when everything fits on one page.
 *
 * @param {Object} [options]
 * @param {number} [options.total=0] Total number of matching items.
 * @param {{currentPage: number, limit: number}} [options.pagination] Current page info.
 * @param {string} [options.action="catalog-page"] `data-action` value for page buttons.
 * @param {string} [options.styling=""] Extra trusted layout classes.
 * @returns {string} Pagination HTML string, or `""` when only one page exists.
 */
export function paginationTemplate({
  total = 0,
  pagination = { currentPage: 1, limit: CATALOG_PAGE_SIZE },
  action = "catalog-page",
  styling = "",
} = {}) {
  const limit = Number(pagination.limit) || CATALOG_PAGE_SIZE;
  const currentPage = Number(pagination.currentPage) || 1;
  const totalPages = Math.max(1, Math.ceil(total / limit));

  if (totalPages <= 1) return "";

  const safeAction = escapeHTML(action);

  const previous =
    currentPage > 1
      ? `<button type="button" data-action="${safeAction}" data-page="${currentPage - 1}" class="${BUTTON_CLASS}">Previous</button>`
      : `<button type="button" class="${DISABLED_CLASS}" disabled>Previous</button>`;

  const next =
    currentPage < totalPages
      ? `<button type="button" data-action="${safeAction}" data-page="${currentPage + 1}" class="${BUTTON_CLASS}">Next</button>`
      : `<button type="button" class="${DISABLED_CLASS}" disabled>Next</button>`;

  return `<nav class="flex flex-wrap items-center justify-center gap-3 ${styling}" aria-label="Pagination">
      ${previous}
      <span class="text-sm text-gray-600">Page ${currentPage} of ${totalPages}</span>
      ${next}
    </nav>`;
}
