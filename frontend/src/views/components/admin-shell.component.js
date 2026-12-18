import { buttonTemplate } from "./button.component.js";
import { navTemplate } from "./nav.component.js";
import { escapeHTML } from "../../utils/dom.helper.js";

// The admin area is one page; these are the sections its left menu switches between.
export const ADMIN_SECTIONS = [
  { id: "dashboard", label: "Dashboard" },
  { id: "users", label: "Users" },
  { id: "products", label: "Products" },
  { id: "orders", label: "Orders" },
];

const LOGOUT_STYLING =
  "block w-full rounded-lg px-3 py-2 text-left text-sm font-semibold text-gray-700 transition-colors hover:bg-gray-50 hover:text-blue-600";

/**
 * Builds one section button for the admin menu.
 *
 * Role: internal helper for `adminNavTemplate`. The active section is
 * highlighted and marked with `aria-current`. `data-admin-section` tells the
 * admin controller which section to show.
 *
 * @param {{id: string, label: string}} section Section id and label.
 * @param {string} activeSection Id of the section currently shown.
 * @returns {string} Section button HTML.
 */
function sectionButton(section, activeSection) {
  const active = section.id === activeSection;
  const colors = active
    ? "bg-blue-50 font-semibold text-blue-700"
    : "text-gray-700 hover:bg-gray-50 hover:text-blue-600";
  const current = active ? ' aria-current="page"' : "";

  return `<button type="button" data-admin-section="${escapeHTML(section.id)}"${current}
      class="block w-full cursor-pointer rounded-lg px-3 py-2 text-left text-sm transition-colors ${colors}"
    >${escapeHTML(section.label)}</button>`;
}

/**
 * Builds the admin section menu.
 *
 * Role: internal helper shared by the desktop sidebar and the mobile bottom
 * sheet, so both menus always show the same sections.
 *
 * @param {string} activeSection Id of the section currently shown.
 * @returns {string} Nav HTML.
 */
function adminNavTemplate(activeSection) {
  const items = [];
  for (const section of ADMIN_SECTIONS) {
    items.push(sectionButton(section, activeSection));
  }

  return navTemplate(
    "Admin sections",
    items.join(""),
    "flex flex-col gap-1",
  );
}

/**
 * Builds the admin Log out button handled by the shell's logout action.
 *
 * Role: internal helper used in both the desktop sidebar and mobile menu,
 * because the admin layout has no shop header with its own Log out link.
 *
 * @returns {string} Log out button HTML.
 */
function logoutButton() {
  return buttonTemplate("logout", "Log out", LOGOUT_STYLING);
}

/**
 * Wraps admin page content in the standalone admin layout.
 *
 * Role: layout for the single admin page. Desktop shows a full-height left
 * sidebar with the admin menu and Log out; phones show a top bar whose burger
 * button (same icon as the shop menu) opens the same menu in a bottom sheet
 * styled like the cart drawer. The controller only supplies the active
 * section and the HTML of that section.
 *
 * @param {Object} [options]
 * @param {string} [options.activeSection="dashboard"] Id of the section to highlight.
 * @param {string} [options.contentHtml=""] Trusted HTML of the active section.
 * @returns {string} Admin layout HTML string.
 */
export function adminShellTemplate({
  activeSection = "dashboard",
  contentHtml = "",
} = {}) {
  const menu = adminNavTemplate(activeSection);
  const brand = `<p class="text-lg font-bold text-blue-600">Sahla admin</p>`;

  // Desktop: full-height sidebar fixed in the left column.
  const desktopSidebar = `<aside class="sticky top-0 hidden h-screen w-60 shrink-0 flex-col overflow-y-auto border-r border-gray-200 bg-white px-4 py-6 md:flex">
      ${brand}
      <div class="mt-6 flex-1">${menu}</div>
      <div class="mt-4 border-t border-gray-200 pt-4">${logoutButton()}</div>
    </aside>`;

  // Phones: same burger icon as the shop header opens the section menu.
  const mobileBar = `<div class="sticky top-0 z-20 flex items-center justify-between border-b border-gray-200 bg-white px-4 py-3 md:hidden">
      ${brand}
      ${buttonTemplate(
        "open-admin-menu",
        '<i class="fa-solid fa-bars" aria-hidden="true"></i>',
        "text-lg text-gray-700 transition-colors hover:text-blue-600",
        "Open admin menu",
      )}
    </div>`;

  // Phones: bottom sheet styled like the cart drawer (overlay + rounded top panel).
  const mobileDrawer = `<div id="admin-mobile-nav" class="fixed inset-0 z-50 hidden md:hidden">
      <div class="absolute inset-0 bg-gray-900/45 backdrop-blur-sm" data-action="close-admin-menu"></div>
      <aside class="absolute inset-x-0 bottom-0 flex max-h-[85vh] w-full flex-col rounded-t-xl bg-white shadow-xl">
        <header class="flex items-center justify-between border-b border-gray-200 px-5 py-4">
          <h2 class="text-lg font-bold text-gray-900">Sahla admin</h2>
          ${buttonTemplate(
            "close-admin-menu",
            '<i class="fa-solid fa-xmark" aria-hidden="true"></i>',
            "text-xl text-gray-500 transition-colors hover:text-blue-600",
            "Close admin menu",
          )}
        </header>
        <div class="flex-1 overflow-y-auto px-5 pb-5">
          <div class="mt-4">${menu}</div>
          <div class="mt-4 border-t border-gray-200 pt-4">${logoutButton()}</div>
        </div>
      </aside>
    </div>`;

  return `<div class="flex min-h-screen w-full flex-1">
      ${desktopSidebar}

      <div class="min-w-0 flex-1">
        ${mobileBar}
        <div class="mx-auto w-full max-w-5xl space-y-6 p-4 md:p-8">
          ${contentHtml}
        </div>
      </div>

      ${mobileDrawer}
    </div>`;
}
