import { escapeHTML } from "../../utils/dom.helper.js";

/**
 * Renders one label/value summary row.
 *
 * Role: shared row used by summary cards and the cart drawer for delivery,
 * item count, and total lines. When `emphasis` is true the row uses stronger
 * text for the final total.
 *
 * @param {Object} [options]
 * @param {string} [options.label=""] Left-side label text.
 * @param {string|number} [options.value=""] Right-side value text.
 * @param {boolean} [options.emphasis=false] Whether to emphasize the row as a total.
 * @param {string} [options.styling=""] Extra trusted layout classes.
 * @returns {string} Summary row HTML string.
 */
export function summaryRowTemplate({
  label = "",
  value = "",
  emphasis = false,
  styling = "",
} = {}) {
  const labelClass = emphasis
    ? "text-base font-semibold text-gray-900"
    : "text-sm text-gray-600";
  const valueClass = emphasis
    ? "text-base font-bold text-gray-900"
    : "text-sm font-semibold text-gray-900";

  return `<div class="flex items-center justify-between gap-4 ${styling}">
      <span class="${labelClass}">${escapeHTML(label)}</span>
      <span class="${valueClass}">${escapeHTML(value)}</span>
    </div>`;
}
