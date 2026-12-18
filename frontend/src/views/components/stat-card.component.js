import { escapeHTML } from "../../utils/dom.helper.js";

/**
 * Renders one dashboard stat card.
 *
 * Role: shared card for the admin dashboard numbers (users, products,
 * orders, pending approvals): a small label, a big value, and a hint line.
 *
 * @param {Object} [options]
 * @param {string} [options.label=""] Short name of the number, e.g. `"Users"`.
 * @param {string|number} [options.value=""] The number or text to emphasize.
 * @param {string} [options.hint=""] Second line with extra detail.
 * @param {string} [options.icon="fa-chart-simple"] Trusted Font Awesome icon suffix.
 * @param {string} [options.styling=""] Extra trusted layout classes.
 * @returns {string} Stat card HTML string.
 */
export function statCardTemplate({
  label = "",
  value = "",
  hint = "",
  icon = "fa-chart-simple",
  styling = "",
} = {}) {
  return `<div class="rounded-xl border border-gray-200 bg-white p-5 ${styling}">
      <div class="flex items-center gap-3">
        <span class="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-blue-50 text-blue-600">
          <i class="fa-solid ${icon}" aria-hidden="true"></i>
        </span>
        <p class="text-sm font-medium text-gray-600">${escapeHTML(label)}</p>
      </div>
      <p class="mt-3 text-3xl font-bold text-gray-900">${escapeHTML(value)}</p>
      <p class="mt-1 text-xs text-gray-500">${escapeHTML(hint)}</p>
    </div>`;
}
