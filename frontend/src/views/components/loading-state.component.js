import { escapeHTML } from "../../utils/dom.helper.js";

/**
 * Renders a centered loading status message.
 *
 * Role: shared loading state shown while a page or data section waits for a
 * service request (catalog, orders, seller/admin pages).
 *
 * @param {Object} [options]
 * @param {string} [options.message="Loading."] Status text shown to the user.
 * @param {string} [options.styling=""] Extra trusted layout classes.
 * @returns {string} Loading state HTML string.
 */
export function loadingStateTemplate({
  message = "Loading…",
  styling = "",
} = {}) {
  return `<p class="py-16 text-center text-sm text-gray-600 ${styling}" role="status">${escapeHTML(message)}</p>`;
}
