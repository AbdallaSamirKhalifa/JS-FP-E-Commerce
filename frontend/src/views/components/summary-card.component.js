import { escapeHTML } from "../../utils/dom.helper.js";
import { summaryRowTemplate } from "./summary-row.component.js";

/**
 * Renders a titled summary card with rows, a total, and optional actions.
 *
 * Role: shared order summary used by checkout and future seller/admin order
 * details. Rows are passed as `summaryRow` options; `total` renders with
 * emphasis above the optional trusted action HTML.
 *
 * @param {Object} [options]
 * @param {string} [options.title="Order summary"] Card heading text.
 * @param {Array<Object>} [options.rows=[]] Summary row options for `summaryRowTemplate`.
 * @param {{label: string, value: string|number}|null} [options.total=null] Final total row; hidden when null.
 * @param {string} [options.actionHtml=""] Trusted HTML for the action area; hidden when empty.
 * @param {string} [options.styling=""] Extra trusted classes for the card section.
 * @returns {string} Summary card HTML string.
 */
export function summaryCardTemplate({
  title = "Order summary",
  rows = [],
  total = null,
  actionHtml = "",
  styling = "",
} = {}) {
  const rowsHtml = [];
  for (const row of rows) {
    rowsHtml.push(summaryRowTemplate(row));
  }

  const totalHtml = total
    ? `<div class="mt-3 border-t border-gray-200 pt-3">
        ${summaryRowTemplate({
          label: total.label,
          value: total.value,
          emphasis: true,
        })}
      </div>`
    : "";

  const actions = actionHtml
    ? `<div class="mt-6 space-y-3">${actionHtml}</div>`
    : "";

  return `<section class="rounded-xl border border-gray-200 bg-white p-5 shadow-sm ${styling}">
      <h2 class="text-lg font-bold text-gray-900">${escapeHTML(title)}</h2>

      <div class="mt-4 space-y-2">${rowsHtml.join("")}</div>
      ${totalHtml}
      ${actions}
    </section>`;
}
