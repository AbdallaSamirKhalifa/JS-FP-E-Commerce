import { CATEGORIES } from "../../config.js";
import { escapeHTML } from "../../utils/dom.helper.js";
import { formatPrice } from "../../utils/format.helper.js";
import { PRODUCT_STATUS } from "../../utils/validation.helper.js";
import { badgeTemplate } from "../components/badge.component.js";
import { buttonTemplate } from "../components/button.component.js";
import { dataTableTemplate } from "../components/data-table.component.js";
import { loadingStateTemplate } from "../components/loading-state.component.js";
import { messageCardTemplate } from "../components/message-card.component.js";
import { pageHeaderTemplate } from "../components/page-header.component.js";
import { productThumbTemplate } from "../components/product-thumb.component.js";

/**
 * Returns the visible label for a product category value.
 *
 * Role: internal display helper for the seller products table.
 *
 * @param {string} value Category value such as `"electronics"`.
 * @returns {string} Display label, or the raw value when unknown.
 */
function categoryLabel(value) {
  for (const category of CATEGORIES) {
    if (category.value === value) return category.label;
  }
  return value || "—";
}

/**
 * Renders the product status badge, giving Deleted priority over status.
 *
 * Role: internal seller table cell helper. Soft-deleted products show a
 * `Deleted` badge even if their original status was approved or rejected.
 *
 * @param {Object} product Product entity from the seller list.
 * @returns {string} Badge HTML string.
 */
function productStatusBadge(product) {
  if (product.isDeleted) {
    return badgeTemplate({ label: "Deleted", tone: "danger" });
  }
  if (product.status === PRODUCT_STATUS.APPROVED) {
    return badgeTemplate({ label: "Approved", tone: "success" });
  }
  if (product.status === PRODUCT_STATUS.PENDING) {
    return badgeTemplate({ label: "Pending", tone: "warning" });
  }
  if (product.status === PRODUCT_STATUS.REJECTED) {
    return badgeTemplate({ label: "Rejected", tone: "danger" });
  }
  return badgeTemplate({ label: product.status || "Unknown", tone: "neutral" });
}

/**
 * Renders product row actions.
 *
 * Role: internal seller table action cell builder. Every product gets a
 * "Show orders" button (including deleted products, for view-only order
 * history); Edit and Delete appear only for active products.
 *
 * @param {Object} product Product entity from the seller list.
 * @returns {string} Action buttons HTML.
 */
function productActions(product) {
  const showOrdersButton = buttonTemplate(
    "show-orders",
    "Show orders",
    "inline-flex h-9 items-center justify-center rounded-lg border border-blue-200 bg-blue-50 px-3 text-sm font-semibold text-blue-700 transition-colors hover:bg-blue-100",
    `Show orders for ${product.title}`,
  );

  if (product.isDeleted) {
    return `<div class="flex flex-wrap items-center gap-2">${showOrdersButton}</div>`;
  }

  return `<div class="flex flex-wrap items-center gap-2">
      ${showOrdersButton}
      ${buttonTemplate(
        "edit-product",
        "Edit",
        "inline-flex h-9 items-center justify-center rounded-lg border border-gray-300 bg-white px-3 text-sm font-semibold text-gray-700 transition-colors hover:bg-gray-50",
        `Edit ${product.title}`,
      )}
      ${buttonTemplate(
        "delete-product",
        "Delete",
        "inline-flex h-9 items-center justify-center rounded-lg border border-red-200 bg-red-50 px-3 text-sm font-semibold text-red-700 transition-colors hover:bg-red-100",
        `Delete ${product.title}`,
      )}
    </div>`;
}

/**
 * Renders the seller "My products" page for all load states.
 *
 * Role: pure view for `#/seller/products`. Shows the header, then loading,
 * error, empty, or the responsive products table. Each action cell stores
 * `data-product-id` so delegated Show orders/Edit/Delete handlers can find
 * the selected own product.
 *
 * @param {Object} [options]
 * @param {Array<Object>} [options.products=[]] Seller's own products, including soft-deleted ones.
 * @param {boolean} [options.isLoading=false] True while fetching the product list.
 * @param {string} [options.errorMessage=""] Load error text; shows the Retry card when non-empty.
 * @returns {string} Seller products page HTML string.
 */
export function sellerProductsTemplate({
  products = [],
  isLoading = false,
  errorMessage = "",
} = {}) {
  const columns = [
    {
      label: "Product",
      render: function (product) {
        return `<div class="flex items-center gap-3">
            ${productThumbTemplate({
              src: product.image,
              alt: product.title,
              size: "sm",
            })}
            <div class="min-w-0">
              <p class="font-medium text-gray-900">${escapeHTML(product.title)}</p>
              <p class="mt-0.5 text-xs text-gray-500">${escapeHTML(categoryLabel(product.category))}</p>
            </div>
          </div>`;
      },
    },
    {
      label: "Price",
      render: function (product) {
        return `<span class="whitespace-nowrap">${escapeHTML(formatPrice(product.price))}</span>`;
      },
    },
    {
      label: "Stock",
      render: function (product) {
        return `<span>${escapeHTML(product.stock)}</span>`;
      },
    },
    {
      label: "Status",
      render: function (product) {
        return productStatusBadge(product);
      },
    },
    {
      label: "Actions",
      render: function (product) {
        return `<div data-product-id="${escapeHTML(product.id)}">${productActions(product)}</div>`;
      },
    },
  ];

  const addButton = buttonTemplate(
    "add-product",
    "Add product",
    "inline-flex h-10 items-center justify-center rounded-lg bg-blue-600 px-4 text-sm font-semibold text-white transition-colors hover:bg-blue-700",
  );

  let contentHtml = "";
  if (isLoading) {
    contentHtml = loadingStateTemplate({ message: "Loading your products…" });
  } else if (errorMessage) {
    contentHtml = messageCardTemplate({
      title: "Could not load your products",
      message: errorMessage,
      icon: "fa-triangle-exclamation",
      tone: "danger",
      action: { label: "Retry", action: "retry-seller-products" },
    });
  } else if (!Array.isArray(products) || products.length === 0) {
    contentHtml = messageCardTemplate({
      title: "You have no products yet",
      message: "Add your first product to start selling on Sahla.",
      icon: "fa-box-open",
      tone: "neutral",
      action: { action: "add-product", label: "Add product" },
    });
  } else {
    contentHtml = dataTableTemplate({
      columns: columns,
      rows: products,
      rowKey: "id",
      mobileCard: function (product) {
        return `<div class="flex gap-3">
            <div class="shrink-0">
              ${productThumbTemplate({
                src: product.image,
                alt: product.title,
                size: "sm",
              })}
            </div>

            <div class="min-w-0 flex-1">
              <div class="flex items-start justify-between gap-3">
                <div class="min-w-0">
                  <h3 class="truncate text-sm font-semibold text-gray-900">
                    ${escapeHTML(product.title)}
                  </h3>
                  <p class="mt-0.5 text-xs text-gray-600">
                    ${escapeHTML(categoryLabel(product.category))}
                  </p>
                </div>
                <span class="shrink-0 text-sm font-bold text-gray-900">
                  ${escapeHTML(formatPrice(product.price))}
                </span>
              </div>

              <div class="mt-2 flex flex-wrap items-center gap-2 text-xs text-gray-600">
                <span>Stock: ${escapeHTML(product.stock)}</span>
                ${productStatusBadge(product)}
              </div>

              <div data-product-id="${escapeHTML(product.id)}" class="mt-3">
                ${productActions(product)}
              </div>
            </div>
          </div>`;
      },
    });
  }

  return `<section class="space-y-6">
      ${pageHeaderTemplate({
        title: "My products",
        subtitle: "Manage the products you sell on Sahla.",
        actionsHtml: addButton,
      })}

      ${contentHtml}
    </section>`;
}
