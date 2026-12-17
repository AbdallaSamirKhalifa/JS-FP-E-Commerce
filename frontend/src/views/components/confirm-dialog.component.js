import { escapeHTML } from "../../utils/dom.helper.js";
import { buttonTemplate } from "./button.component.js";
import { dialogTemplate } from "./dialog.component.js";

const TONES = {
  primary: "bg-blue-600 text-white hover:bg-blue-700",
  danger: "bg-red-600 text-white hover:bg-red-700",
};

/**
 * Renders a reusable confirmation dialog with Cancel and confirm actions.
 *
 * Role: shared confirm modal first used for the mock-payment step in checkout
 * and reused later for admin ban/delete confirmations. The confirm button uses
 * `data-action` so the owning controller can handle the actual action; Cancel
 * and the close icon use the shared `close-dialog` action.
 *
 * @param {Object} [options]
 * @param {string} [options.title="Confirm action"] Dialog heading text.
 * @param {string} [options.message=""] Confirmation message text.
 * @param {string} [options.confirmLabel="Confirm"] Confirm button label.
 * @param {string} [options.cancelLabel="Cancel"] Cancel button label.
 * @param {string} [options.confirmAction="confirm-dialog"] Value for the confirm button's `data-action`.
 * @param {"primary"|"danger"} [options.tone="primary"] Confirm button color meaning.
 * @param {string} [options.dialogId="app-dialog"] Dialog element id.
 * @returns {string} Confirmation dialog HTML string.
 */
export function confirmDialogTemplate({
  title = "Confirm action",
  message = "",
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  confirmAction = "confirm-dialog",
  tone = "primary",
  dialogId = "app-dialog",
} = {}) {
  const confirmColors = TONES[tone] || TONES.primary;

  const actionsHtml = `
    ${buttonTemplate(
      "close-dialog",
      escapeHTML(cancelLabel),
      "inline-flex h-10 items-center justify-center rounded-lg border border-gray-300 bg-white px-4 text-sm font-semibold text-gray-700 transition-colors hover:bg-gray-50",
    )}
    ${buttonTemplate(
      confirmAction,
      escapeHTML(confirmLabel),
      `inline-flex h-10 items-center justify-center rounded-lg px-4 text-sm font-semibold transition-colors ${confirmColors}`,
    )}`;

  return dialogTemplate({
    id: dialogId,
    title: title,
    bodyHtml: `<p>${escapeHTML(message)}</p>`,
    actionsHtml: actionsHtml,
    size: "max-w-md",
  });
}
