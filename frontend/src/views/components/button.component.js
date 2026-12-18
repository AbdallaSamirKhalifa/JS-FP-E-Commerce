import { escapeHTML } from "../../utils/dom.helper.js";

/**
 * Renders a single `<button>` element.
 *
 * Role: shared button builder used by the navbar, forms, dialogs, empty/error
 * cards, and page actions. When `action` is provided it becomes `data-action`
 * so a delegated listener can handle the click.
 *
 * @param {string|null} action Value for `data-action`, or `null` when no action is needed.
 * @param {string} content Trusted inner HTML for the button.
 * @param {string} styling Trusted CSS classes for the button.
 * @param {string} [ariaLabel=""] Accessible label; rendered only when non-empty.
 * @param {"button"|"submit"|"reset"} [type="button"] Native button type.
 * @param {boolean} [disabled=false] Whether the button starts disabled, e.g. while a request is in flight.
 * @returns {string} Button HTML string.
 */
export function buttonTemplate(
  action,
  content,
  styling,
  ariaLabel = "",
  type = "button",
  disabled = false,
) {
  const label = ariaLabel ? ` aria-label="${escapeHTML(ariaLabel)}"` : "";
  const actionAttr = action ? ` data-action="${escapeHTML(action)}"` : "";
  const disabledAttr = disabled ? " disabled" : "";

  return `<button type="${escapeHTML(type)}"${actionAttr}${label}${disabledAttr} class="cursor-pointer ${styling}">${content}</button>`;
}
