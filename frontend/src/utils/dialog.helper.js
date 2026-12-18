import { on } from "./dom.helper.js";

let lastFocusedElement = null;

/**
 * Returns focus to the element that opened the dialog.
 *
 * Role: shared close cleanup used after a native dialog closes. Does nothing
 * while another dialog is still open so switching dialogs cannot steal focus.
 *
 * @returns {void}
 */
function restoreFocus() {
  if (document.querySelector("dialog[open]")) return;

  const target = lastFocusedElement;
  lastFocusedElement = null;
  if (target && target.isConnected) {
    target.focus();
  }
}

/**
 * Opens one native modal dialog and remembers where focus came from.
 *
 * Role: shared dialog opener for confirm, order confirmation, and later
 * admin dialogs. Closes any other open dialog first so only one modal is ever
 * active, calls `showModal()`, and restores focus when that dialog closes
 * (including via Escape).
 *
 * @param {HTMLDialogElement|null} dialogEl Dialog element already in the DOM.
 * @returns {void}
 */
export function openDialog(dialogEl) {
  if (!dialogEl) return;

  const openDialogs = document.querySelectorAll("dialog[open]");
  openDialogs.forEach(function (dialog) {
    if (dialog !== dialogEl) closeDialog(dialog);
  });

  lastFocusedElement = document.activeElement;
  if (!dialogEl.open) {
    dialogEl.showModal();
  }
  dialogEl.addEventListener("close", restoreFocus, { once: true });
}

/**
 * Closes one native dialog if it is open.
 *
 * Role: shared close helper for Cancel, Close, successful submit, and overlay
 * cleanup. The dialog's `close` event restores focus.
 *
 * @param {HTMLDialogElement|null} dialogEl Dialog element to close.
 * @returns {void}
 */
export function closeDialog(dialogEl) {
  if (!dialogEl) return;
  if (dialogEl.open) {
    dialogEl.close();
  }
}

// Any button with data-action="close-dialog" closes its containing <dialog>.
on(
  document,
  "click",
  '[data-action="close-dialog"]',
  function (_event, button) {
    const dialog = button.closest("dialog");
    closeDialog(dialog);
  },
);
