import { escapeHTML } from "../../utils/dom.helper.js";

const SIZES = {
  sm: "h-10 w-10 shrink-0 rounded-lg",
  md: "aspect-[3/2] w-full",
  lg: "aspect-[3/2] w-full",
};

/**
 * Renders a product image or a fallback placeholder.
 *
 * Role: shared product thumbnail used by catalog cards, search suggestions,
 * detail views, and order/cart rows.
 *
 * @param {Object} [options]
 * @param {string} [options.src=""] Product image URL or Base64 data URL.
 * @param {string} [options.alt=""] Accessible image description (usually the product title).
 * @param {"sm"|"md"|"lg"} [options.size="md"] Thumbnail size preset.
 * @param {string} [options.styling=""] Extra trusted classes for the image/placeholder.
 * @returns {string} Product image or fallback HTML string.
 */
export function productThumbTemplate({
  src = "",
  alt = "",
  size = "md",
  styling = "",
} = {}) {
  const sizeClass = SIZES[size] || SIZES.md;
  const base = `overflow-hidden bg-gray-100 ${sizeClass} ${styling}`;

  if (!src) {
    const iconSize = size === "sm" ? "text-sm" : "text-2xl";
    return `<div class="${base} flex items-center justify-center text-gray-400" role="img" aria-label="${escapeHTML(alt || "Product image")}">
        <i class="fa-solid fa-box-open ${iconSize}" aria-hidden="true"></i>
      </div>`;
  }

  return `<img src="${escapeHTML(src)}" alt="${escapeHTML(alt)}" class="${base} object-cover" loading="lazy" />`;
}
