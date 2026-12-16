export function navTemplate(label, content, styling, id = "") {
  const idAttr = id ? ` id="${id}"` : "";
  return `<nav${idAttr} class="${styling}" aria-label="${label}">${content}</nav>`;
}
