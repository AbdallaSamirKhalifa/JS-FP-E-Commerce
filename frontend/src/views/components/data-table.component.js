import { escapeHTML } from "../../utils/dom.helper.js";

/**
 * Reads a row's stable key for the table/card markup.
 *
 * Role: internal helper for `dataTableTemplate`; accepts either a property
 * name or a function.
 *
 * @param {Object} row Table row data.
 * @param {string|Function} rowKey Property name or key function.
 * @returns {string|number} Row key value.
 */
function resolveRowKey(row, rowKey) {
  if (typeof rowKey === "function") return rowKey(row);
  if (!row || rowKey === undefined || rowKey === null) return "";
  return row[rowKey];
}

/**
 * Renders a responsive data table with a desktop table and mobile cards.
 *
 * Role: shared listing component for buyer orders and later seller/admin
 * tables. Desktop shows a real table; small screens show stacked cards so
 * there is never horizontal scrolling. Column render functions return trusted
 * HTML and are responsible for escaping their own dynamic text.
 *
 * @param {Object} [options]
 * @param {Array<{label: string, render: Function}>} [options.columns=[]] Column definitions.
 * @param {Array<Object>} [options.rows=[]] Rows to render; returns an empty string when there are no rows.
 * @param {string|Function} [options.rowKey="id"] Row key property name or function.
 * @param {Function|null} [options.cardTitle=null] Optional `(row) => string` plain-text mobile card title.
 * @param {Function|null} [options.cardSubtitle=null] Optional `(row) => string` plain-text mobile card subtitle.
 * @param {Function|null} [options.mobileCard=null] Optional `(row) => string` trusted inner HTML for a custom mobile card body; overrides the default stacked fields.
 * @param {string} [options.styling=""] Extra trusted classes for the desktop wrapper.
 * @returns {string} Responsive table HTML string.
 */
export function dataTableTemplate({
  columns = [],
  rows = [],
  rowKey = "id",
  cardTitle = null,
  cardSubtitle = null,
  mobileCard = null,
  styling = "",
} = {}) {
  if (!Array.isArray(columns) || columns.length === 0) return "";
  if (!Array.isArray(rows) || rows.length === 0) return "";

  const headerCells = [];
  for (const column of columns) {
    headerCells.push(
      `<th scope="col" class="px-4 py-3 font-semibold">${escapeHTML(column.label)}</th>`,
    );
  }

  const desktopRows = [];
  for (const row of rows) {
    const key = resolveRowKey(row, rowKey);
    const cells = [];
    for (const column of columns) {
      let cellHtml = "";
      if (typeof column.render === "function") {
        cellHtml = column.render(row);
      }
      cells.push(`<td class="px-4 py-4 align-top text-gray-800">${cellHtml}</td>`);
    }
    desktopRows.push(
      `<tr data-row-key="${escapeHTML(key)}">${cells.join("")}</tr>`,
    );
  }

  const mobileCards = [];
  for (const row of rows) {
    const key = resolveRowKey(row, rowKey);

    if (typeof mobileCard === "function") {
      mobileCards.push(`<article data-row-key="${escapeHTML(key)}" class="rounded-xl border border-gray-200 bg-white p-4">
        ${mobileCard(row)}
      </article>`);
      continue;
    }

    let headerHtml = "";
    const title =
      typeof cardTitle === "function" ? cardTitle(row) : cardTitle || "";
    const subtitle =
      typeof cardSubtitle === "function" ? cardSubtitle(row) : cardSubtitle || "";
    if (title || subtitle) {
      headerHtml = `<div class="mb-3">
          ${title ? `<h2 class="text-base font-semibold text-gray-900">${escapeHTML(title)}</h2>` : ""}
          ${subtitle ? `<p class="mt-1 text-sm text-gray-600">${escapeHTML(subtitle)}</p>` : ""}
        </div>`;
    }

    const fields = [];
    for (const column of columns) {
      let contentHtml = "";
      if (typeof column.render === "function") {
        contentHtml = column.render(row);
      }
      fields.push(`<div>
          <dt class="text-xs font-semibold uppercase tracking-wide text-gray-500">
            ${escapeHTML(column.label)}
          </dt>
          <dd class="mt-1 text-sm text-gray-800">${contentHtml}</dd>
        </div>`);
    }

    mobileCards.push(`<article data-row-key="${escapeHTML(key)}" class="rounded-xl border border-gray-200 bg-white p-4">
        ${headerHtml}
        <dl class="space-y-3">${fields.join("")}</dl>
      </article>`);
  }

  return `<div class="space-y-3 md:hidden">${mobileCards.join("")}</div>
    <div class="hidden overflow-hidden rounded-xl border border-gray-200 bg-white md:block ${styling}">
      <table class="w-full text-left text-sm">
        <thead class="border-b border-gray-200 bg-gray-50 text-xs uppercase tracking-wide text-gray-500">
          <tr>${headerCells.join("")}</tr>
        </thead>
        <tbody class="divide-y divide-gray-200">${desktopRows.join("")}</tbody>
      </table>
    </div>`;
}
