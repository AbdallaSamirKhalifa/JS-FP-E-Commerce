import { ValidationError } from "../errors/validation-error.js";
import * as repo from "../models/api/product.api.js";
import { Product } from "../models/entities/Product.js";
import * as session from "./session.service.js";
import * as authHelper from "../utils/auth.helper.js";
import { getProductOrders as getOrders } from "./order.service.js";
import { UnauthorizedActionError } from "../errors/unauthorized-action.js";
import { NotFoundError } from "../errors/not-found-error.js";
import { ApiError } from "../errors/api-error.js";
import { normalizeId, PRODUCT_STATUS } from "../utils/validation.helper.js";
import { CATALOG_PAGE_SIZE, SEARCH_SUGGESTION_LIMIT } from "../config.js";

const approvedById = new Map();
const catalogPages = new Map();
const ownProductsBySeller = new Map();

/**
 * Stores an own product clone in the per-seller in-memory cache.
 *
 * Role: internal cache helper for own product reads and mutations. Keyed by
 * seller id so switching accounts cannot reuse another seller's products;
 * deleted own products stay cached because sellers can still view their orders.
 *
 * @param {Product} product Product entity to remember.
 * @returns {void}
 */
function rememberOwnProduct(product) {
  let cache = ownProductsBySeller.get(product.sellerId);
  if (!cache) {
    cache = new Map();
    ownProductsBySeller.set(product.sellerId, cache);
  }
  cache.set(product.id, product.clone());
}

function updateCachedProduct(product) {
  if (!product) return;

  const id = normalizeId(product.id);
  const isApproved =
    product.status === PRODUCT_STATUS.APPROVED && !product.isDeleted;

  if (isApproved) approvedById.set(id, product.clone());
  else approvedById.delete(id);

  catalogPages.forEach((cachedPage) => {
    const index = cachedPage.products.findIndex(
      (item) => normalizeId(item.id) === id,
    );
    if (index === -1) return;

    if (isApproved) {
      cachedPage.products[index] = product.clone();
    } else {
      cachedPage.products.splice(index, 1);
      cachedPage.total = Math.max(0, cachedPage.total - 1);
    }
  });
}

function rememberApprovedProducts(products = []) {
  products.forEach((product) => {
    if (product.status === PRODUCT_STATUS.APPROVED && !product.isDeleted) {
      approvedById.set(normalizeId(product.id), product.clone());
    }
  });
}

function catalogCacheKey({ q, category, sort, page, limit }) {
  return JSON.stringify({ q, category, sort, page, limit });
}

function toPageResult(products, total, page, limit) {
  return {
    products,
    total,
    page,
    limit,
    totalPages: Math.max(1, Math.ceil(total / limit)),
  };
}

export const getProductById = async (id) => {
  const productId = normalizeId(id);
  const cached = approvedById.get(productId);
  if (cached && !cached.isDeleted) return cached.clone();
  if (cached) approvedById.delete(productId);

  let rawProduct;
  try {
    rawProduct = await repo.getProductById(id);
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) {
      throw new NotFoundError("Product not found");
    }
    throw error;
  }

  const product = Product.fromPayload(rawProduct);
  const viewer = session.isLoggedIn() ? session.getLoggedInUser() : null;

  if (!product.isVisibleTo(viewer))
    throw new NotFoundError("Product not found");

  if (product.status === PRODUCT_STATUS.APPROVED) {
    rememberApprovedProducts([product]);
  }

  return product;
};

/**
 * Loads fresh approved products for a list of ids in one request.
 *
 * Role: checkout validation and order-history availability checks. Always
 * re-fetches so price, stock, and approval are current. Returns `[]` for an
 * empty id list so it can never trigger an unfiltered product request.
 *
 * @param {Array<number|string>} [ids=[]] Product ids to load.
 * @returns {Promise<Product[]>} Approved products found, in response order.
 */
export const getProductsByIds = async (ids = []) => {
  const cleanIds = [];
  ids.forEach((id) => {
    const normalized = normalizeId(id);
    if (!cleanIds.includes(normalized)) cleanIds.push(normalized);
  });
  if (cleanIds.length === 0) return [];

  const rawProducts = await repo.getProductsByIds(cleanIds);
  let products = [];

  if (Array.isArray(rawProducts))
    products = rawProducts.map((raw) => Product.fromPayload(raw));

  rememberApprovedProducts(products);
  return products;
};

//user
export const createProduct = async (payload) => {
  authHelper.authorizeSeller();
  if (!payload) throw new ValidationError("Invalid product payload");

  payload["id"] = null;
  payload["sellerId"] = session.getLoggedInUserId();
  payload["status"] = PRODUCT_STATUS.PENDING;
  let product = new Product(payload);
  product = await repo.createProduct(product);
  const created = Product.fromPayload(product);
  rememberOwnProduct(created);
  return created;
};

/**
 *
 * @param {Product} prd the product you need to update
 * @param {*} changes changes that may apply
 * @returns product with the updated entries
 */
export const updateProduct = async (prd, changes) => {
  authHelper.authorizeSeller();

  if (!prd || !(prd instanceof Product))
    throw new ValidationError("Invalid product.");

  if (!prd.canManage(session.getLoggedInUser()))
    throw new UnauthorizedActionError(
      "You are not authorized to perform this action.",
    );

  if (prd.isDeleted)
    throw new ValidationError("Deleted products cannot be edited.");

  prd = prd.clone();
  prd.update(changes);
  const product = await repo.updateProduct(prd.id, prd.getUpdatePayload());
  const updated = Product.fromPayload(product);
  updateCachedProduct(updated);
  rememberOwnProduct(updated);
  return updated;
};

/**
 * Soft-deletes a seller's own product by patching `isDeleted: true`.
 *
 * Role: seller product delete flow (also usable by admins because
 * `canManage` allows them). Ownership is checked in the service, so a
 * tampered button id cannot delete someone else's product. Deleted products
 * stay in the database and in the seller's own list, but leave catalog caches.
 *
 * @param {Product} product Product entity selected from the seller's own list.
 * @returns {Promise<Product>} Updated deleted product.
 * @throws {ValidationError} When the product argument is not a Product.
 * @throws {UnauthorizedActionError} When the current user does not own the product.
 */
export const deleteProduct = async (product) => {
  authHelper.authorizeSeller();

  if (!product || !(product instanceof Product))
    throw new ValidationError("Invalid product.");

  if (!product.canManage(session.getLoggedInUser()))
    throw new UnauthorizedActionError(
      "You are not authorized to perform this action.",
    );

  const deleted = await repo.deleteProduct(product.id);
  const updated = Product.fromPayload(deleted);
  updateCachedProduct(updated);
  rememberOwnProduct(updated);
  return updated;
};

export const approveProduct = async (id) => {
  authHelper.authorizeAdmin();

  const product = await repo.approveProduct(id);
  const updated = Product.fromPayload(product);
  updateCachedProduct(updated);
  return updated;
};

export const rejectProduct = async (id) => {
  authHelper.authorizeAdmin();

  const product = await repo.rejectProduct(id);
  const updated = Product.fromPayload(product);
  updateCachedProduct(updated);
  return updated;
};

export const searchApprovedProducts = async (filters = {}) => {
  const query = {
    ...filters,
    status: PRODUCT_STATUS.APPROVED,
    isDeleted: false,
  };

  const products = await repo.searchProducts(query);
  const list = (products || []).map((product) => Product.fromPayload(product));
  rememberApprovedProducts(list);
  return list;
};

export const searchApprovedProductsPage = async ({
  q = "",
  category = "",
  sort = "",
  page = 1,
  limit = CATALOG_PAGE_SIZE,
} = {}) => {
  const cleanQ = typeof q === "string" ? q.trim() : "";
  const cleanCategory = typeof category === "string" ? category : "";
  const cleanSort = typeof sort === "string" ? sort : "";

  const parsedPage = Number.parseInt(page, 10);
  const safePage =
    Number.isInteger(parsedPage) && parsedPage > 0 ? parsedPage : 1;

  const safeLimit = Math.min(
    CATALOG_PAGE_SIZE,
    Number.isInteger(limit) && limit > 1 ? limit : CATALOG_PAGE_SIZE,
  );

  const key = catalogCacheKey({
    q: cleanQ,
    category: cleanCategory,
    sort: cleanSort,
    page: safePage,
    limit: safeLimit,
  });
  const cached = catalogPages.get(key);

  if (cached) {
    return toPageResult(
      cached.products.map((product) => product.clone()),
      cached.total,
      safePage,
      safeLimit,
    );
  }

  const filters = { status: PRODUCT_STATUS.APPROVED, isDeleted: false };
  if (cleanQ) filters.q = cleanQ;
  if (cleanCategory) filters.category = cleanCategory;

  if (cleanSort === "price-asc") {
    filters._sort = "price";
    filters._order = "asc";
  } else if (cleanSort === "price-desc") {
    filters._sort = "price";
    filters._order = "desc";
  }

  const { data, total } = await repo.searchProductsPage(filters, {
    page: safePage,
    limit: safeLimit,
  });
  const products = (data || []).map((product) => Product.fromPayload(product));

  rememberApprovedProducts(products);
  catalogPages.set(key, {
    products: products.map((product) => product.clone()),
    total,
  });

  return toPageResult(products, total, safePage, safeLimit);
};

/**
 * Returns a few approved products to show as "You may also like".
 *
 * Role: product detail suggestion list. Uses cached approved products first,
 * then fills any remaining slots from the approved products page. Suggestions
 * may come from any category, exclude the current product, and never repeat a
 * product.
 *
 * @param {Product|Object} product Current product (needs `id`).
 * @param {number} [limit=4] Maximum number of suggestions to return.
 * @returns {Promise<Product[]>} Suggested approved products.
 */
export const getSuggestedProducts = async (product, limit = 4) => {
  const max = Number.isInteger(limit) && limit > 0 ? limit : 4;
  if (!product || product.id === null || product.id === undefined) return [];

  const currentId = normalizeId(product.id);
  const suggestions = new Map();

  for (const cached of approvedById.values()) {
    if (suggestions.size >= max) break;
    if (cached.id === currentId) continue;

    suggestions.set(cached.id, cached);
  }

  const remaining = max - suggestions.size;
  if (remaining > 0) {
    try {
      // Ask for one extra item so the current product or a cached duplicate
      // can be skipped without leaving a suggestion slot empty.
      const { products } = await searchApprovedProductsPage({
        page: 1,
        limit: max + 1,
      });

      for (const candidate of products) {
        if (suggestions.size >= max) break;
        if (candidate.id === currentId) continue;
        if (candidate.isDeleted || suggestions.has(candidate.id)) continue;

        suggestions.set(candidate.id, candidate);
      }
    } catch (error) {
      console.warn("Could not load suggested products.", error);
    }
  }

  return Array.from(suggestions.values());
};

export const suggestApprovedProducts = (
  term = "",
  limit = SEARCH_SUGGESTION_LIMIT,
) => {
  const needle = String(term ?? "")
    .trim()
    .toLowerCase();
  if (!needle) return [];

  const max =
    Number.isInteger(limit) && limit > 0 ? limit : SEARCH_SUGGESTION_LIMIT;
  const matches = [];

  for (const product of approvedById.values()) {
    if (
      String(product.title || "")
        .toLowerCase()
        .includes(needle)
    ) {
      matches.push(product.clone());
      if (matches.length >= max) break;
    }
  }

  return matches;
};

export const searchProductsForAdmin = async (filters = {}) => {
  authHelper.authorizeAdmin();

  const products = await repo.searchProducts(filters);
  return products?.map((product) => Product.fromPayload(product));
};

/**
 * Returns the logged-in user's own products, including soft-deleted ones.
 *
 * Role: single own-products lookup for both the seller list and the product
 * orders page. Forces `sellerId` to the session user and intentionally sends
 * no `isDeleted` filter so deleted own products remain visible; every returned
 * product is remembered in the per-seller cache. When `filters` is `{ id }`
 * and that product is cached for the current seller, returns the cached clone
 * array immediately without an API request; a cache miss falls back to the
 * normal filtered request.
 *
 * @param {Object} [filters={}] Optional JSON Server filters such as `{ id }`.
 * @returns {Promise<Product[]>} Own products as Product entities.
 */
export const searchOwnProducts = async (filters = {}) => {
  authHelper.authorizeSeller();

  const sellerId = session.getLoggedInUserId();
  const filterKeys = Object.keys(filters);
  if (filterKeys.length === 1 && filterKeys[0] === "id") {
    const normalizedId = normalizeId(filters.id);
    const cached = ownProductsBySeller.get(sellerId);
    if (cached && cached.has(normalizedId)) {
      return [cached.get(normalizedId).clone()];
    }
    filters["id"] = normalizedId;
  }

  filters["sellerId"] = sellerId;
  const products = await repo.searchProducts(filters);
  const list = (products || []).map((product) => Product.fromPayload(product));
  for (const product of list) rememberOwnProduct(product);
  return list;
};

export const getProductOrders = async (product) => {
  authHelper.authorizeSeller();

  if (!product || !(product instanceof Product))
    throw new ValidationError("Invalid product.");

  if (!product.canManage(session.getLoggedInUser()))
    throw new UnauthorizedActionError(
      "You are not authorized to perform this action",
    );

  return getOrders(product.id);
};
