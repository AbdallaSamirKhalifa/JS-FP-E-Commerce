import { CATEGORIES } from "../../config.js";
import { escapeHTML } from "../../utils/dom.helper.js";
import { formatPrice } from "../../utils/format.helper.js";
import { badgeTemplate } from "../components/badge.component.js";
import { productCardTemplate } from "../components/product-card.component.js";
import { productThumbTemplate } from "../components/product-thumb.component.js";
import { quantityStepperTemplate } from "../components/quantity-stepper.component.js";
import { stockStatus } from "../components/product-card.component.js";

/**
 * Turns a product category value into its readable label.
 *
 * Role: small display helper so the detail page never shows a raw category key
 * when a label exists in `CATEGORIES`.
 *
 * @param {string} category Category value such as `"electronics"`.
 * @returns {string} Readable category label.
 */
function categoryLabel(category) {
  for (const item of CATEGORIES) {
    if (item.value === category) return item.label;
  }
  return String(category || "");
}

/**
 * Renders the product detail page content.
 *
 * Role: pure view for `#/products/:id`. Shows the breadcrumb, image, category,
 * title, price, stock badge, description, and the quantity stepper +
 * add-to-cart button (available to guests and logged-in users), plus a
 * "You may also like" row of suggested products. Seller details are never
 * shown on buyer-facing pages.
 *
 * @param {Object} options
 * @param {Object} options.product Product data to display.
 * @param {Object[]} [options.suggestedProducts=[]] Approved products to show in the suggestions row.
 * @returns {string} Product detail HTML string.
 */
export function productDetailTemplate({
  product,
  suggestedProducts = [],
} = {}) {
  const category = categoryLabel(product.category);
  const categoryHref = `#/?category=${encodeURIComponent(product.category)}`;
  const stockCount = Number(product.stock);
  const inStock = Number.isFinite(stockCount) && stockCount > 0;
  const stock = stockStatus(inStock ? stockCount : 0);

  const addDisabledAttr = inStock ? "" : " disabled";
  const maxLabel = inStock
    ? `<span class="text-xs text-gray-500">Max ${stockCount}</span>`
    : "";

  const actionsHtml = `
      <div class="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
        ${quantityStepperTemplate({
          value: 1,
          min: 1,
          max: inStock ? stockCount : 1,
          disabled: !inStock,
        })}
        <button type="button"
                data-action="add-to-cart"
                class="inline-flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-blue-600 px-6 text-sm font-semibold text-white transition-colors hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-gray-300 disabled:text-gray-500 sm:w-auto"
                ${addDisabledAttr}>
          <i class="fa-solid fa-cart-plus" aria-hidden="true"></i>
          Add to cart
        </button>
        <button type="button"
                data-action="buy-now"
                class="inline-flex h-11 w-full cursor-pointer items-center justify-center rounded-lg border border-blue-600 bg-white px-6 text-sm font-semibold text-blue-600 transition-colors hover:bg-blue-50 disabled:cursor-not-allowed disabled:border-gray-300 disabled:bg-gray-100 disabled:text-gray-400 sm:w-auto"
                ${addDisabledAttr}>
          Buy now
        </button>
      </div>
      ${maxLabel}`;

  let suggestedHtml = "";
  if (suggestedProducts.length > 0) {
    const suggestedCards = [];
    for (const suggested of suggestedProducts) {
      suggestedCards.push(
        productCardTemplate({
          product: suggested,
          href: `#/products/${suggested.id}`,
        }),
      );
    }
    let suggestedSize = suggestedCards.length;
    suggestedHtml = `<section class="border-t border-gray-200 pt-6" data-suggested-products aria-labelledby="suggested-heading">
        <h2 id="suggested-heading" class="text-xl font-bold text-gray-900">You may also like</h2>
        <div class="mt-4 grid gap-6 justify-items-around sm:grid-cols-2 lg:grid-cols-4">
          ${suggestedCards.join("")}
        </div>
      </section>`;
  }

  return `<section class="flex flex-1 scroll-mt-24 flex-col gap-6" data-product-detail>
      <nav aria-label="Breadcrumb" class="text-sm text-gray-600">
        <a href="#/" class="text-blue-600 hover:underline">Shop</a>
        <span class="mx-2 text-gray-400" aria-hidden="true">/</span>
        <a href="${escapeHTML(categoryHref)}" class="text-blue-600 hover:underline">${escapeHTML(category)}</a>
        <span class="mx-2 text-gray-400" aria-hidden="true">/</span>
        <span class="text-gray-900">${escapeHTML(product.title)}</span>
      </nav>

      <div class="grid flex-1 items-stretch gap-8 md:grid-cols-2">
        <div class="min-h-56">
          ${productThumbTemplate({
            src: product.image,
            alt: product.title,
            size: "lg",
            styling: "h-full rounded-xl border border-gray-200",
          })}
        </div>

        <div class="flex flex-col justify-center gap-4">
          <div class="flex flex-wrap items-center gap-2">
            ${badgeTemplate({ label: category, tone: "info" })}
            ${badgeTemplate({ label: stock.label, tone: stock.tone })}
          </div>

          <h1 class="text-3xl font-bold text-gray-900">${escapeHTML(product.title)}</h1>

          <p class="text-2xl font-bold text-blue-600">${escapeHTML(formatPrice(product.price))}</p>

          <p class="whitespace-pre-line text-base leading-7 text-gray-700">${escapeHTML(product.description)}</p>

          <div class="mt-2 flex flex-col gap-3 border-t border-gray-200 pt-6">
            ${actionsHtml}
          </div>
        </div>
      </div>

      ${suggestedHtml}
    </section>`;
}
