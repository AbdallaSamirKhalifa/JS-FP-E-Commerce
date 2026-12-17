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

//user
export const createProduct = async (payload) => {
  authHelper.authorizeSeller();
  if (!payload) throw new ValidationError("Invalid product payload");

  payload["id"] = null;
  payload["sellerId"] = session.getLoggedInUserId();
  payload["status"] = PRODUCT_STATUS.PENDING;
  let product = new Product(payload);
  product = await repo.createProduct(product);
  return Product.fromPayload(product);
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

  prd = prd.clone();
  prd.update(changes);
  const product = await repo.updateProduct(prd.id, prd.getUpdatePayload());
  const updated = Product.fromPayload(product);
  updateCachedProduct(updated);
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
  const query = { ...filters, status: PRODUCT_STATUS.APPROVED };

  const products = await repo.searchProducts(query);
  const list = products?.map((product) => Product.fromPayload(product));
  rememberApprovedProducts(list || []);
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

  const filters = { status: PRODUCT_STATUS.APPROVED };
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
 * Role: product detail suggestion list. Memory first: same-category products
 * from `approvedById`, then any other cached products to fill the remaining
 * slots. Only when the cache still cannot fill the limit does it ask the
 * server for the same category page; those results are cached by the existing
 * catalog service for later visits. The current product is never suggested.
 *
 * @param {Product|Object} product Current product (needs `id` and `category`).
 * @param {number} [limit=4] Maximum number of suggestions to return.
 * @returns {Promise<Product[]>} Suggested approved products.
 */
export const getSuggestedProducts = async (product, limit = 4) => {
  const max = Number.isInteger(limit) && limit > 0 ? limit : 4;
  if (!product || product.id === null || product.id === undefined) return [];

  const currentId = normalizeId(product.id);
  const cachedProducts = Array.from(approvedById.values()).filter(
    (cached) => cached.id !== currentId,
  );

  const suggestions = [];

  for (const cached of cachedProducts) {
    if (suggestions.length >= max) break;
    if (product.id === cached.id) continue;

    suggestions.push(cached);
  }

  const remaining = max - suggestions.length;
  if (remaining > 1) {
    try {
      const { products } = await searchApprovedProductsPage({
        category: product.category,
        page: 1,
        limit: remaining,
      });

      for (const candidate of products) {
        if (suggestions.length >= max) break;
        if (product.id === candidate.id) continue;

        suggestions.push(candidate);
      }
    } catch (error) {
      console.warn("Could not load suggested products.", error);
    }
  }
  return suggestions;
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

export const searchOwnProducts = async (filters = {}) => {
  authHelper.authorizeSeller();

  filters["sellerId"] = session.getLoggedInUserId();
  const products = await repo.searchProducts(filters);
  return products?.map((product) => Product.fromPayload(product));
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
