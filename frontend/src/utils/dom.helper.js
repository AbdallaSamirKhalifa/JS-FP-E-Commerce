export const escapeHTML = (value) =>
  String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");

export const $ = (selector, root = document) => root.querySelector(selector);

export const $$ = (selector, root = document) =>
  root.querySelectorAll(selector);

/**
 *
 * @param {HTMLElement} root the parent to apply event delegation
 * @param {Event} eventName name of the event
 * @param {HTMLElement} selector selector for the target element
 * @param {function} handler event handler
 */
export const on = function (
  root = document.body,
  eventName,
  selector,
  handler,
) {
  root.addEventListener(eventName, function (event) {
    const target = event.target.closest?.(selector);
    if (target && root.contains(target)) handler(event, target);
  });
};
