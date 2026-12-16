import { buttonTemplate } from "./button.component.js";

function cartIconTemplate(cartCount) {
  return `<span class="relative inline-flex">
      <i class="fa-solid fa-cart-shopping text-lg" aria-hidden="true"></i>
      <span data-cart-count class="absolute -right-2 -top-2 min-w-4 rounded-full bg-blue-600 px-1 text-center text-[10px] font-semibold leading-4 text-white">${cartCount}</span>
    </span>`;
}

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
