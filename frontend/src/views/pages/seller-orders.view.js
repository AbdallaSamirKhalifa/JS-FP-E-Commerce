import { escapeHTML } from "../../utils/dom.helper.js";
import { formatPrice } from "../../utils/format.helper.js";
import { dataTableTemplate } from "../components/data-table.component.js";
import { loadingStateTemplate } from "../components/loading-state.component.js";
import { messageCardTemplate } from "../components/message-card.component.js";
import { pageHeaderTemplate } from "../components/page-header.component.js";
import { productThumbTemplate } from "../components/product-thumb.component.js";

/**
 * Formats one seller order line total.
 *
 * Role: internal view helper. Uses the saved item unit price snapshot first
 * and falls back to the current product price when an old order has no
 * snapshot. Quantity is multiplied before formatting.
 *
 * @param {Object} row Seller order row with `item` and `product`.
 * @returns {string} Formatted line total text.
 */
function lineTotalText(row) {
  const item = row.item || {};
  const product = row.product || {};
  let unitPrice = item.unitPrice;

  if (unitPrice === undefined || unitPrice === null) {
    unitPrice = product.price;
  }

  const quantity = Number(item.quantity);
  const total = Number(unitPrice) * (Number.isFinite(quantity) ? quantity : 0);
  return formatPrice(total);
}

/**
 * Returns the display title for one order row product.
 *
 * Role: internal view helper shared by the desktop product column and mobile card.
 *
 * @param {Object} row Seller order row.
 * @returns {string} Product title, snapshot fallback, or Product #id.
 */
function rowProductTitle(row) {
  const item = row.item || {};
  const product = row.product || {};
  if (typeof product.title === "string" && product.title) return product.title;
  if (typeof item.title === "string" && item.title) return item.title;
  return `Product #${item.productId}`;
}

/**
 * Returns the display buyer name for one order row.
 *
 * Role: internal view helper shared by the desktop buyer column and mobile card.
 *
 * @param {Object} row Seller order row.
 * @returns {string} Buyer name or User #id fallback.
 */
function rowBuyerName(row) {
  return row.buyerName || `User #${row.order.userId}`;
}

/**
 * Renders the product-specific seller orders page for all load states.
 *
 * Role: pure view for `#/seller/orders?productId=:id`. Shows a header with a
 * Back to my products link, then loading, not-found, error, empty, or the
 * reusable responsive table with Product, Buyer, Quantity, and Total columns.
 * No Date column is shown.
 *
 * @param {Object} [options]
 * @param {string} [options.productTitle=""] Selected product title shown in the subtitle.
 * @param {Array<{order: Object, item: Object, product: Object, buyerName: string}>} [options.rows=[]] Order line rows for the selected product.
 * @param {boolean} [options.isLoading=false] True while fetching the product orders.
 * @param {string} [options.errorMessage=""] Load error text; shows the Retry card when non-empty.
 * @param {boolean} [options.notFound=false] True when the product id is missing or not owned by the seller.
 * @returns {string} Product orders page HTML string.
 */
export function sellerOrdersTemplate({
  productTitle = "",
  rows = [],
  isLoading = false,
  errorMessage = "",
  notFound = false,
} = {}) {
  const columns = [
    {
      label: "Product",
      render: function (row) {
        const product = row.product || {};
        const title = rowProductTitle(row);
        const image = typeof product.image === "string" ? product.image : "";

        return `<div class="flex items-center gap-3">
            ${productThumbTemplate({ src: image, alt: title, size: "sm" })}
            <p class="min-w-0 font-medium text-gray-900">${escapeHTML(title)}</p>
          </div>`;
      },
    },
    {
      label: "Buyer",
      render: function (row) {
        return `<span>${escapeHTML(rowBuyerName(row))}</span>`;
      },
    },
    {
      label: "Quantity",
      render: function (row) {
        return `<span>${escapeHTML(row.item.quantity)}</span>`;
      },
    },
    {
      label: "Total",
      render: function (row) {
        return `<span class="whitespace-nowrap font-semibold text-gray-900">${escapeHTML(lineTotalText(row))}</span>`;
      },
    },
  ];

  const backLink = `<a href="#/seller/products" class="inline-flex h-10 items-center justify-center rounded-lg border border-gray-300 bg-white px-4 text-sm font-semibold text-gray-700 transition-colors hover:bg-gray-50">Back to my products</a>`;
  const subtitle = productTitle
    ? `Orders containing ${productTitle}.`
    : "Orders containing this product.";

  let contentHtml = "";
  if (isLoading) {
    contentHtml = loadingStateTemplate({
      message: "Loading orders for this product…",
    });
  } else if (notFound) {
    contentHtml = messageCardTemplate({
      title: "Product not found",
      message: "This product does not exist or is not yours.",
      icon: "fa-triangle-exclamation",
      tone: "neutral",
      action: { href: "#/seller/products", label: "Back to my products" },
    });
  } else if (errorMessage) {
    contentHtml = messageCardTemplate({
      title: "Could not load product orders",
      message: errorMessage,
      icon: "fa-triangle-exclamation",
      tone: "danger",
      action: { label: "Retry", action: "retry-seller-orders" },
    });
  } else if (!Array.isArray(rows) || rows.length === 0) {
    contentHtml = messageCardTemplate({
      title: "No orders on this product yet",
      message: "When buyers order this product, they will appear here.",
      icon: "fa-receipt",
      tone: "neutral",
    });
  } else {
    contentHtml = dataTableTemplate({
      columns: columns,
      rows: rows,
      rowKey: function (row) {
        return `${row.order.id}-${row.product.id}`;
      },
      mobileCard: function (row) {
        const product = row.product || {};
        const title = rowProductTitle(row);
        const image = typeof product.image === "string" ? product.image : "";

        return `<div class="flex gap-3">
            <div class="shrink-0">
              ${productThumbTemplate({ src: image, alt: title, size: "sm" })}
            </div>

            <div class="min-w-0 flex-1">
              <h3 class="truncate text-sm font-semibold text-gray-900">
                ${escapeHTML(title)}
              </h3>
              <p class="mt-0.5 text-xs text-gray-600">
                Buyer: ${escapeHTML(rowBuyerName(row))}
              </p>
              <div class="mt-2 flex items-center justify-between gap-2 text-sm">
                <span class="text-xs text-gray-600">
                  Quantity: ${escapeHTML(row.item.quantity)}
                </span>
                <span class="shrink-0 font-bold text-gray-900">
                  ${escapeHTML(lineTotalText(row))}
                </span>
              </div>
            </div>
          </div>`;
      },
    });
  }

  return `<section class="space-y-6">
      ${pageHeaderTemplate({
        title: "Product orders",
        subtitle: subtitle,
        actionsHtml: backLink,
      })}

      ${contentHtml}
    </section>`;
}
