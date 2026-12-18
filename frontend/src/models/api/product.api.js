import { API_URL, CATALOG_PAGE_SIZE } from "../../config.js";
import { getParameterString } from "../../utils/url.helper.js";
import { normalizeId, PRODUCT_STATUS } from "../../utils/validation.helper.js";
import { AJAX } from "./client.js";
const ENDPOINT = `${API_URL}/products`;

//any
export const getProductById = async (id, headers) =>
  await AJAX(`${ENDPOINT}/${normalizeId(id)}`, { headers });

//any
export const getProductsByIds = async (ids = [], headers) => {
  const normalizedIds = [];
  for (const id of ids) {
    normalizedIds.push(normalizeId(id));
  }
  if (normalizedIds.length === 0) return [];

  const query = getParameterString({
    id: normalizedIds,
    status: PRODUCT_STATUS.APPROVED,
    isDeleted: false,
  });
  return await AJAX(`${ENDPOINT}?${query}`, { headers });
};

//user|admin
export const createProduct = async (payload, headers) =>
  await AJAX(`${ENDPOINT}`, { method: "POST", headers, data: payload });

// user
export const updateProduct = async (id, changes, headers) =>
  await AJAX(`${ENDPOINT}/${normalizeId(id)}`, {
    headers,
    method: "PATCH",
    data: changes,
  });

/**
 * Soft-deletes a product by patching `isDeleted: true` (never an HTTP DELETE).
 *
 * Role: product API call used by the seller soft-delete flow and later admin
 * delete action. The product stays in the database for order history.
 *
 * @param {number|string} id Product id to hide.
 * @param {Object} [headers] Optional request headers.
 * @returns {Promise<Object>} Updated product payload.
 */
export const deleteProduct = async (id, headers) =>
  await AJAX(`${ENDPOINT}/${normalizeId(id)}`, {
    method: "PATCH",
    headers,
    data: { isDeleted: true },
  });

//admin
export const approveProduct = async (id, headers) =>
  await changeProductStatus(id, PRODUCT_STATUS.APPROVED, headers);

//admin
export const rejectProduct = async (id, headers) =>
  await changeProductStatus(id, PRODUCT_STATUS.REJECTED, headers);

//any
export const searchProducts = async (filters = {}) =>
  await AJAX(`${ENDPOINT}?${getParameterString(filters)}`);

export const searchProductsPage = async (
  filters = {},
  { page = 1, limit = CATALOG_PAGE_SIZE } = {},
) => {
  const params = {
    ...filters,
    _page: page,
    _limit: limit,
  };
  const response = await AJAX(`${ENDPOINT}?${getParameterString(params)}`, {
    includeHeaders: true,
  });

  const totalHeader = response?.headers?.get("X-Total-Count");
  const total = Number(totalHeader);

  return {
    data: Array.isArray(response?.data) ? response.data : [],
    total: Number.isFinite(total) ? total : (response?.data?.length ?? 0),
  };
};

async function changeProductStatus(id, status, headers) {
  return await AJAX(`${ENDPOINT}/${normalizeId(id)}`, {
    method: "PATCH",
    headers,
    data: { status: status },
  });
}
