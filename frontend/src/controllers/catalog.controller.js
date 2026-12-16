import { CATALOG_PAGE_SIZE, CATEGORIES, SORT_OPTIONS } from "../config.js";
import { on } from "../utils/dom.helper.js";
import { getQuery, getRout, navigate } from "../utils/navigation.helper.js";
import { getParameterString } from "../utils/url.helper.js";
import { ApiError } from "../errors/api-error.js";
import {
  searchApprovedProductsPage,
  suggestApprovedProducts,
} from "../services/product.service.js";
import { catalogTemplate } from "../views/pages/catalog.view.js";
import { loadingStateTemplate } from "../views/components/loading-state.component.js";
import { messageCardTemplate } from "../views/components/message-card.component.js";
import { searchSuggestionsTemplate } from "../views/components/search-suggestions.component.js";

const CATEGORY_VALUES = CATEGORIES.map((item) => item.value);
const SORT_VALUES = SORT_OPTIONS.map((item) => item.value);

let currentState = { q: "", category: "", sort: "", page: 1 };

let latestRequest = 0;

/**
 * Reads and cleans catalog filters from a URL query object.
 *
 * Role: validates query values so unknown categories or sorts fall back to
 * empty, trims the search text, and turns an invalid page into page 1.
 *
 * @param {Object} [query={}] Parsed hash query (`q`, `category`, `sort`, `page`).
 * @returns {{q: string, category: string, sort: string, page: number}} Clean catalog state.
 */
function readState(query = {}) {
  const q = typeof query.q === "string" ? query.q.trim() : "";

  const rawCategory = typeof query.category === "string" ? query.category : "";
  const category = CATEGORY_VALUES.includes(rawCategory) ? rawCategory : "";

  const rawSort = typeof query.sort === "string" ? query.sort : "";
  const sort = SORT_VALUES.includes(rawSort) ? rawSort : "";

  const parsedPage = Number.parseInt(query.page, 10);
  const page = Number.isInteger(parsedPage) && parsedPage > 0 ? parsedPage : 1;

  return { q, category, sort, page };
}

/**
 * Builds the catalog hash path for a catalog state.
 *
 * Role: single place that turns state into a URL path, leaving out empty
 * filters and `page=1` so catalog URLs stay short.
 *
 * @param {{q: string, category: string, sort: string, page: number}} state Catalog state.
 * @returns {string} Hash path such as `"/?q=watch&page=2"` or `"/"`.
 */
function catalogPath(state) {
  const params = {};
  if (state.q) params.q = state.q;
  if (state.category) params.category = state.category;
  if (state.sort) params.sort = state.sort;
  if (Number(state.page) > 1) params.page = state.page;

  const query = getParameterString(params);
  return query ? `/?${query}` : "/";
}

/**
 * Checks whether the user has any active catalog filters.
 *
 * Role: decides whether the empty state should offer the "Clear filters" action.
 *
 * @param {{q: string, category: string, sort: string}} state Catalog state.
 * @returns {boolean} True when search, category, or sort is set.
 */
function hasActiveFilters(state) {
  return Boolean(state.q || state.category || state.sort);
}

/**
 * Empties every catalog suggestions slot in the page.
 *
 * Role: closes the memory-backed search suggestion dropdown after submit,
 * suggestion click, Escape, or outside click.
 *
 * @returns {void}
 */
function clearSuggestions() {
  document.querySelectorAll("[data-catalog-suggestions]").forEach((slot) => {
    slot.innerHTML = "";
  });
}

/**
 * Sends the browser to the catalog URL for a state, or reloads directly when
 * the URL would not change.
 *
 * Role: navigation helper used by search submit, category/sort changes,
 * pagination clicks, and the empty-state clear action.
 *
 * @param {{q: string, category: string, sort: string, page: number}} state Target catalog state.
 * @returns {void}
 */
function goToCatalog(state) {
  const path = catalogPath(state);

  if (path === getRout()) {
    loadCatalog(state);
    return;
  }

  navigate(path);
}

/**
 * Loads one catalog page and paints `#app`: loading -> grid, empty, or error.
 *
 * Role: central catalog loader. Calls the memory-first service, ignores stale
 * responses, redirects out-of-range pages to the last valid page, renders the
 * empty/error states, and remembers the state for Retry and pagination.
 *
 * @param {{q: string, category: string, sort: string, page: number}} state Catalog state to load.
 * @returns {Promise<void>}
 */
async function loadCatalog(state) {
  const outlet = document.querySelector("#app");
  if (!outlet) return;

  const requestId = ++latestRequest;
  currentState = state;

  clearSuggestions();
  outlet.innerHTML = loadingStateTemplate({ message: "Loading products…" });

  try {
    const result = await searchApprovedProductsPage({
      q: state.q,
      category: state.category,
      sort: state.sort,
      page: state.page,
      limit: CATALOG_PAGE_SIZE,
    });

    if (requestId !== latestRequest) return;

    if (
      result.products.length === 0 &&
      result.total > 0 &&
      state.page > result.totalPages
    ) {
      goToCatalog({ ...state, page: result.totalPages });
      return;
    }

    if (result.products.length === 0) {
      outlet.innerHTML = messageCardTemplate({
        title: "No products found",
        message: hasActiveFilters(state)
          ? "No products match these filters. Try another search or clear the filters."
          : "There are no products in the shop yet. Please check back soon.",
        icon: "fa-box-open",
        tone: "neutral",
        action: hasActiveFilters(state)
          ? { label: "Clear filters", action: "clear-catalog-filters" }
          : null,
      });
      return;
    }

    outlet.innerHTML = catalogTemplate({
      products: result.products,
      total: result.total,
      pagination: { currentPage: result.page, limit: result.limit },
      filters: state,
    });
  } catch (error) {
    if (requestId !== latestRequest) return;

    outlet.innerHTML = messageCardTemplate({
      title: "Could not load products",
      message:
        error instanceof ApiError
          ? "Check that the API is running on http://localhost:3000 and try again."
          : "Something went wrong while loading products. Please try again.",
      icon: "fa-triangle-exclamation",
      tone: "danger",
      action: { label: "Retry", action: "retry-catalog" },
    });
  }
}

/**
 * Reads the current values of the catalog toolbar controls.
 *
 * Role: turns the search, category, and sort fields into a clean catalog state
 * and always resets the page to 1 when filters change.
 *
 * @param {HTMLFormElement} form Catalog toolbar form containing `q`, `category`, and `sort` fields.
 * @returns {{q: string, category: string, sort: string, page: number}} Clean catalog state.
 */
function readToolbarForm(form) {
  return readState({
    q: form.elements.q ? form.elements.q.value : "",
    category: form.elements.category ? form.elements.category.value : "",
    sort: form.elements.sort ? form.elements.sort.value : "",
    page: 1,
  });
}

/**
 * Router entry for the catalog route (`#/`).
 *
 * Role: reads the route query (or the current hash query), loads the matching
 * catalog page, and renders it through `loadCatalog`.
 *
 * @param {{query?: Object}} [context={}] Route context supplied by the router.
 * @returns {Promise<void>}
 */
export async function showCatalog(context = {}) {
  const state = readState(context.query || getQuery());
  await loadCatalog(state);
}

on(document, "submit", "[data-catalog-form]", function (event, form) {
  event.preventDefault();
  clearSuggestions();
  goToCatalog(readToolbarForm(form));
});

on(document, "change", "[data-catalog-form] select", function (_event, select) {
  const form = select.closest("[data-catalog-form]");
  if (form) goToCatalog(readToolbarForm(form));
});

on(
  document,
  "input",
  "[data-catalog-form] [name='q']",
  function (_event, input) {
    const form = input.closest("[data-catalog-form]");
    const slot = form?.querySelector("[data-catalog-suggestions]");
    if (!slot) return;

    const term = input.value.trim();
    slot.innerHTML = searchSuggestionsTemplate({
      term,
      suggestions: suggestApprovedProducts(term),
    });
  },
);

on(document, "click", "[data-catalog-suggestions] a", function () {
  clearSuggestions();
});

document.addEventListener("click", function (event) {
  const target = event.target;
  if (target instanceof Element && target.closest("[data-catalog-search]")) {
    return;
  }
  clearSuggestions();
});

on(
  document,
  "click",
  '[data-action="catalog-page"]',
  function (_event, button) {
    const page = Number.parseInt(button.dataset.page, 10);
    if (!Number.isInteger(page) || page < 1 || page === currentState.page)
      return;
    goToCatalog({ ...currentState, page });
  },
);

on(document, "click", '[data-action="retry-catalog"]', function () {
  loadCatalog(currentState);
});

on(document, "click", '[data-action="clear-catalog-filters"]', function () {
  goToCatalog({ q: "", category: "", sort: "", page: 1 });
});
