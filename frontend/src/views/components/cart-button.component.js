import { buttonTemplate } from "./button.component.js";

/**
 * Renders the cart icon plus its count bubble.
 *
 * Role: internal visual piece used by `cartButtonTemplate`.
 *
 * @param {number|string} cartCount Number shown in the cart badge.
 * @returns {string} Icon and count markup.
 */
function cartIconTemplate(cartCount) {
  return `<span class="relative inline-flex">
      <i class="fa-solid fa-cart-shopping text-lg" aria-hidden="true"></i>
      <span data-cart-count class="absolute -right-2 -top-2 min-w-4 rounded-full bg-blue-600 px-1 text-center text-[10px] font-semibold leading-4 text-white">${cartCount}</span>
    </span>`;
}

/**
 * Renders a cart button that opens the cart drawer via the shell `open-cart` action.
 *
 * Role: reusable cart trigger for the desktop navbar, mobile bar, and mobile menu.
 *
 * @param {number|string} cartCount Number shown in the cart badge.
 * @param {string} styling Trusted layout/display classes.
 * @param {boolean} showLabel Whether to render the visible "Cart" label.
 * @returns {string} Cart button HTML string.
 */
export function cartButtonTemplate(cartCount, styling, showLabel) {
  let label = "";
  if (showLabel) {
    label = "<span>Cart</span>";
  }

  return buttonTemplate(
    "open-cart",
    cartIconTemplate(cartCount) + label,
    `${styling} text-gray-700 transition-colors hover:text-blue-600`,
    `Cart, ${cartCount} items`,
  );
}
