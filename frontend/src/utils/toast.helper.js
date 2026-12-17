import { toastTemplate } from "../views/components/toast.component.js";
import { $ } from "./dom.helper.js";

const TOAST_DURATION_MS = 3000;
const MAX_TOASTS = 4;

/**
 * Shows a temporary toast message in the `#toasts` container.
 *
 * Role: shared UI feedback helper (add-to-cart, auth, seller/admin actions).
 * Appends the toast HTML, removes the oldest toast when the stack is full,
 * and removes it automatically after a few seconds.
 *
 * @param {string} message Message text to show.
 * @param {"success"|"danger"|"info"} [tone="info"] Toast color meaning.
 * @param {number} [durationMs=3000] Time before the toast disappears.
 * @returns {void}
 */
export function showToast(
  message,
  tone = "info",
  durationMs = TOAST_DURATION_MS,
) {
  const container = $("#toasts");
  if (!container) return;

  // Let the browser parse the HTML string into a real element to append.
  const wrapper = document.createElement("div");
  wrapper.innerHTML = toastTemplate({ message, tone });
  const toast = wrapper.firstElementChild;
  if (!toast) return;

  while (container.children.length >= MAX_TOASTS) {
    container.removeChild(container.firstElementChild);
  }

  container.appendChild(toast);
  setTimeout(function () {
    if (toast.isConnected) toast.remove();
  }, durationMs);
}
