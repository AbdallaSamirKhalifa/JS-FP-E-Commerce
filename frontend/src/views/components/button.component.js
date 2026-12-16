import { escapeHTML } from "../../utils/dom.helper.js";

export function buttonTemplate(action, content, styling, ariaLabel = "") {
  const label = ariaLabel ? ` aria-label="${escapeHTML(ariaLabel)}"` : "";

  return `<button type="button" data-action="${action}"${label} class="cursor-pointer ${styling}">${content}</button>`;
}
