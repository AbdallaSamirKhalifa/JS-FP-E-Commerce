import { escapeHTML } from "../../utils/dom.helper.js";

/**
 * Renders a centered narrow card shell for auth and simple forms.
 *
 * Role: shared wrapper used by the login and register pages. It centers a
 * max-width card in the page, renders the title/subtitle, trusted body HTML
 * (the form), and an optional trusted footer HTML block.
 *
 * @param {Object} [options]
 * @param {string} [options.title=""] Card heading text.
 * @param {string} [options.subtitle=""] Optional supporting text under the heading.
 * @param {string} [options.bodyHtml=""] Trusted HTML for the card body.
 * @param {string} [options.footerHtml=""] Trusted HTML for the footer block; hidden when empty.
 * @param {string} [options.styling=""] Extra trusted layout classes for the outer section.
 * @returns {string} Form card HTML string.
 */
export function formCardTemplate({
  title = "",
  subtitle = "",
  bodyHtml = "",
  footerHtml = "",
  styling = "",
} = {}) {
  const subtitleHtml = subtitle
    ? `<p class="mt-2 text-sm text-gray-600">${escapeHTML(subtitle)}</p>`
    : "";
  const footer = footerHtml
    ? `<div class="mt-6 border-t border-gray-200 pt-5 text-center text-sm text-gray-600">${footerHtml}</div>`
    : "";

  return `<section class="mx-auto flex w-full max-w-md flex-1 items-center py-8 ${styling}">
      <div class="w-full rounded-xl border border-gray-200 bg-white p-6 shadow-sm sm:p-8">
        <h1 class="text-2xl font-bold text-gray-900">${escapeHTML(title)}</h1>
        ${subtitleHtml}

        <div class="mt-6">${bodyHtml}</div>

        ${footer}
      </div>
    </section>`;
}
