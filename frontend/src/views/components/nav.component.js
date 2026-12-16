/**
 * Renders a `<nav>` wrapper with an accessible label and optional id.
 *
 * Role: shared navigation landmark used by the desktop and mobile navbar and by
 * future page/sidebar navigation groups.
 *
 * @param {string} label Trusted aria-label for the nav landmark.
 * @param {string} content Trusted inner navigation HTML.
 * @param {string} styling Trusted CSS classes for the nav.
 * @param {string} [id=""] Optional id used by shell selectors (e.g. `"nav-main"`).
 * @returns {string} Nav HTML string.
 */
export function navTemplate(label, content, styling, id = "") {
  const idAttr = id ? ` id="${id}"` : "";
  return `<nav${idAttr} class="${styling}" aria-label="${label}">${content}</nav>`;
}
