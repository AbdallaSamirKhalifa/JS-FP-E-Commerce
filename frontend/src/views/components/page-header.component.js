import { escapeHTML } from "../../utils/dom.helper.js";

/**
 * Renders a page heading with an optional subtitle and right-side actions.
 *
 * Role: shared top-of-page header used by catalog, orders, checkout, seller,
 * and admin pages.
 *
 * @param {Object} [options]
 * @param {string} [options.title=""] Page heading text.
 * @param {string} [options.subtitle=""] Optional supporting text.
 * @param {string} [options.actionsHtml=""] Trusted HTML for actions on the right.
 * @param {string} [options.styling=""] Extra trusted layout classes.
 * @returns {string} Page header HTML string.
 */
export function pageHeaderTemplate({
  title = "",
  subtitle = "",
  actionsHtml = "",
  styling = "",
} = {}) {
  return `<header class="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between ${styling}">
      <div>
        <h1 class="text-3xl font-bold text-gray-900">${escapeHTML(title)}</h1>
        ${
          subtitle
            ? `<p class="mt-2 text-sm text-gray-600">${escapeHTML(subtitle)}</p>`
            : ""
        }
      </div>

      ${
        actionsHtml
          ? `<div class="flex flex-wrap items-center gap-3">${actionsHtml}</div>`
          : ""
      }
    </header>`;
}
