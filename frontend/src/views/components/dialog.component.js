import { escapeHTML } from "../../utils/dom.helper.js";
import { buttonTemplate } from "./button.component.js";

/**
 * Renders a native `<dialog>` shell with a title, body, and action row.
 *
 * Role: shared modal shell used by confirm dialogs, order confirmation, and
 * later admin forms. The caller mounts the HTML in the dialog root and opens
 * the element with `utils/dialog.helper.js`; this component only builds HTML.
 *
 * @param {Object} [options]
 * @param {string} [options.id="app-dialog"] Dialog element id.
 * @param {string} [options.title=""] Dialog heading text.
 * @param {string} [options.bodyHtml=""] Trusted HTML for the dialog body.
 * @param {string} [options.actionsHtml=""] Trusted HTML for the footer actions; hidden when empty.
 * @param {string} [options.size="max-w-md"] Trusted max-width class for the dialog.
 * @param {string} [options.styling=""] Extra trusted classes for the dialog element.
 * @returns {string} Dialog HTML string.
 */
export function dialogTemplate({
  id = "app-dialog",
  title = "",
  bodyHtml = "",
  actionsHtml = "",
  size = "max-w-md",
  styling = "",
} = {}) {
  const actions = actionsHtml
    ? `<div class="mt-6 flex flex-wrap justify-end gap-3">${actionsHtml}</div>`
    : "";

  return `<dialog id="${escapeHTML(id)}" class="m-auto max-h-[90vh] w-[calc(100%-2rem)] overflow-y-auto rounded-xl border border-gray-200 bg-white p-0 text-left text-gray-900 shadow-xl ${size} ${styling}">
      <div class="p-6">
        <div class="flex items-start justify-between gap-4">
          <h2 class="text-xl font-bold text-gray-900">${escapeHTML(title)}</h2>
          ${buttonTemplate(
            "close-dialog",
            '<i class="fa-solid fa-xmark" aria-hidden="true"></i>',
            "text-lg text-gray-500 transition-colors hover:text-blue-600",
            "Close dialog",
          )}
        </div>

        <div class="mt-4 text-sm leading-6 text-gray-600">${bodyHtml}</div>

        ${actions}
      </div>
    </dialog>`;
}
