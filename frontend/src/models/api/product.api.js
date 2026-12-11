import { API_URL } from "../../config.js";
import { getParameterString } from "../../utils/url.helper.js";
import { normalizeId } from "../../utils/validation.helper.js";
import { AJAX } from "./client.js";
const ENDPOINT = `${API_URL}/products`;

//any
export const getProductById = async (id, headers) =>
  await AJAX(`${ENDPOINT}/${normalizeId(id)}`, { headers });

//user|admin
export const createProduct = async (payload, headers) =>
  await AJAX(`${ENDPOINT}`, { method: "POST", headers, data: payload });

//user
export const deleteProduct = async (id, headers) =>
  await AJAX(`${ENDPOINT}/${normalizeId(id)}`, { method: "DELETE", headers });

// user
export const updateProduct = async (id, changes, headers) =>
  await AJAX(`${ENDPOINT}/${normalizeId(id)}`, {
    headers,
    method: "PATCH",
    data: changes,
  });

//admin
export const approveProduct = async (id, headers) =>
  await changeProductApproval(id, true, headers);

//admin
export const rejectProduct = async (id, headers) =>
  await changeProductApproval(id, false, headers);

//any
export const searchProducts = async (filters = {}) =>
  await AJAX(`${ENDPOINT}?${getParameterString(filters)}`);

async function changeProductApproval(id, isApproved, headers) {
  return await AJAX(`${ENDPOINT}/${normalizeId(id)}`, {
    method: "PATCH",
    headers,
    data: { isApproved: isApproved },
  });
}
