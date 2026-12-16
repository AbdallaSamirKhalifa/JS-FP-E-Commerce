import { CATALOG_PAGE_SIZE } from "../../config.js";
import { escapeHTML } from "../../utils/dom.helper.js";
import { pageHeaderTemplate } from "../components/page-header.component.js";
import { catalogToolbarTemplate } from "../components/catalog-toolbar.component.js";
import { productCardTemplate } from "../components/product-card.component.js";
import { paginationTemplate } from "../components/pagination.component.js";

export function catalogTemplate({
  products = [],
  total = 0,
  pagination = { currentPage: 1, limit: CATALOG_PAGE_SIZE },
  filters = {},
} = {}) {
  const count = Number.isFinite(total) ? total : products.length;
  const productWord = count === 1 ? "product" : "products";
  const currentPage = pagination.currentPage || 1;
  const limit = pagination.limit || CATALOG_PAGE_SIZE;

  // Show which slice of the total results is on screen, e.g. "Showing 1–10 of 16 products".
  const start = count > 0 ? (currentPage - 1) * limit + 1 : 0;
  const end = count > 0 ? start + products.length - 1 : 0;
  const countLabel =
    products.length > 0
      ? `Showing ${start}–${end} of ${count} ${productWord}`
      : `${count} ${productWord}`;

  const cards = products
    .map((product) =>
      productCardTemplate({
        product,
        href: `#/products/${product.id}`,
      }),
    )
    .join("");

  return `<section class="space-y-6">
      ${pageHeaderTemplate({
        title: "Browse products",
        subtitle: "Find something you like in the Sahla shop.",
      })}

      ${catalogToolbarTemplate({
        q: filters.q || "",
        category: filters.category || "",
        sort: filters.sort || "",
      })}

      <p class="text-sm text-gray-600" data-catalog-count>${escapeHTML(countLabel)}</p>

      <div class="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        ${cards}
      </div>

      ${paginationTemplate({
        total: count,
        pagination: { currentPage, limit },
        action: "catalog-page",
      })}
    </section>`;
}
