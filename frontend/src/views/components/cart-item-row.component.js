import { escapeHTML } from "../../utils/dom.helper.js";
import { formatPrice } from "../../utils/format.helper.js";
import { buttonTemplate } from "./button.component.js";
import { productThumbTemplate } from "./product-thumb.component.js";
import { quantityStepperTemplate } from "./quantity-stepper.component.js";

/**
 * Renders one editable cart line with image, price, quantity stepper, and Remove.
 *
 * Role: shared cart row used by the cart drawer (`mode: "drawer"`) and checkout
 * (`mode: "checkout"`). The wrapper carries `data-cart-row` and
 * `data-product-id` so each owning controller can update the cart service.
 *
 * @param {Object} options
 * @param {Object} options.item Cart item snapshot (`productId`, `title`, `price`, `image`, `stock`, `quantity`).
 * @param {"drawer"|"checkout"} [options.mode="drawer"] Which surface renders the row.
 * @param {string} [options.styling=""] Extra trusted classes for the wrapper.
 * @returns {string} Cart item row HTML string.
 */
export function cartItemRowTemplate({
  item,
  mode = "drawer",
  styling = "",
} = {}) {
  const quantity = Number(item.quantity) || 0;
  const price = Number(item.price) || 0;
  const stock = Number(item.stock) || 0;
  const lineTotal = Math.round(price * quantity * 100) / 100;
  const isCheckout = mode === "checkout";
  const padding = isCheckout ? "py-3" : "py-4";

  const max = Math.max(1, stock, quantity);

  const productHref = `#/products/${item.productId}`;

  return `<div data-cart-row="${escapeHTML(mode)}"
       data-product-id="${escapeHTML(item.productId)}"
       class="flex gap-3 ${padding} ${styling}">
      <a href="${escapeHTML(productHref)}"
         data-action="close-cart"
         class="shrink-0 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2"
         aria-label="View ${escapeHTML(item.title)}">
        ${productThumbTemplate({
          src: item.image,
          alt: item.title,
          size: "sm",
        })}
      </a>

      <div class="min-w-0 flex-1">
        <div class="flex items-start justify-between gap-3">
          <div class="min-w-0">
            <h3 class="truncate text-sm font-semibold text-gray-900">
              <a href="${escapeHTML(productHref)}"
                 data-action="close-cart"
                 class="transition-colors hover:text-blue-600 hover:underline">
                ${escapeHTML(item.title)}
              </a>
            </h3>
            <p class="mt-0.5 text-xs text-gray-600">${escapeHTML(formatPrice(price))} each</p>
          </div>

          ${buttonTemplate(
            "remove-cart-item",
            'Remove <i class="fa-solid fa-trash-can" aria-hidden="true"></i>',
            "shrink-0 text-xs font-semibold text-gray-500 transition-colors hover:text-red-600",
            "Remove item",
          )}
        </div>

        <div class="mt-2 flex flex-wrap items-center justify-between gap-2">
          ${quantityStepperTemplate({
            value: quantity,
            min: 1,
            max: max,
            disabled: stock <= 0,
          })}
          <span class="text-sm font-bold text-gray-900">${escapeHTML(formatPrice(lineTotal))}</span>
        </div>
      </div>
    </div>`;
}
