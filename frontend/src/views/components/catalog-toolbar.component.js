import { CATEGORIES, SORT_OPTIONS } from "../../config.js";
import { buttonTemplate } from "./button.component.js";
import { formFieldTemplate } from "./form-field.component.js";

/**
 * Renders the catalog filter toolbar: search input, category select, price sort
 * select, and Search submit button.
 *
 * Role: the form that drives the catalog. The search field wrapper includes the
 * empty suggestion slot that the catalog controller fills from memory while typing.
 *
 * @param {Object} [options]
 * @param {string} [options.q=""] Current search text.
 * @param {string} [options.category=""] Selected category value.
 * @param {string} [options.sort=""] Selected sort value.
 * @param {string} [options.styling=""] Extra trusted classes for the form element.
 * @returns {string} Toolbar form HTML string.
 */
export function catalogToolbarTemplate({
  q = "",
  category = "",
  sort = "",
  styling = "",
} = {}) {
  const categoryOptions = [
    { value: "", label: "All categories" },
    ...CATEGORIES,
  ];

  return `<form data-catalog-form class="rounded-xl border border-gray-200 bg-gray-50 p-4 ${styling}" role="search" aria-label="Filter products">
      <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-[minmax(0,1fr)_200px_200px_auto] lg:items-end">
        <div class="relative sm:col-span-2 lg:col-span-1" data-catalog-search>
          ${formFieldTemplate({
            id: "catalog-search",
            name: "q",
            label: "Search",
            type: "search",
            value: q,
            placeholder: "Search products",
            autocomplete: "off",
          })}
          <div data-catalog-suggestions></div>
        </div>

        ${formFieldTemplate({
          id: "catalog-category",
          name: "category",
          label: "Category",
          options: categoryOptions,
          value: category,
        })}

        ${formFieldTemplate({
          id: "catalog-sort",
          name: "sort",
          label: "Sort by price",
          options: SORT_OPTIONS,
          value: sort,
        })}

        <div class="sm:col-span-2 lg:col-span-1">
          ${buttonTemplate(
            null,
            "Search",
            "inline-flex h-11 w-full items-center justify-center rounded-lg bg-blue-600 px-4 text-sm font-semibold text-white transition-colors hover:bg-blue-700",
            "",
            "submit",
          )}
        </div>
      </div>
    </form>`;
}
