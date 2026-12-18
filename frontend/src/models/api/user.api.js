import { API_URL } from "../../config.js";
import { getParameterString } from "../../utils/url.helper.js";
import { normalizeId } from "../../utils/validation.helper.js";
import { AJAX } from "./client.js";
const ENDPOINT = `${API_URL}/users`;

export const getAllUsers = async (headers) =>
  await AJAX(ENDPOINT, { headers: headers });

export const getUserById = async (userId, headers) =>
  await AJAX(`${ENDPOINT}/${normalizeId(userId)}`, { headers: headers });

/**
 * Loads several users in one request using repeated `id` query parameters.
 *
 * Role: batch user lookup used by the seller orders page to resolve buyer
 * names without one request per buyer. Returns an empty array for an empty id
 * list so it never requests the full users collection.
 *
 * @param {Array<number|string>} [ids=[]] User ids to load.
 * @param {Object} [headers] Optional request headers.
 * @returns {Promise<Array<Object>>} Matching raw user payloads.
 */
export const getUsersByIds = async (ids = [], headers) => {
  const normalizedIds = [];
  for (const id of ids) {
    normalizedIds.push(normalizeId(id));
  }
  if (normalizedIds.length === 0) return [];

  const query = getParameterString({ id: normalizedIds });
  return await AJAX(`${ENDPOINT}?${query}`, { headers });
};

export const getUserByEmail = async (email, headers) =>
  await AJAX(`${ENDPOINT}?email=${encodeURIComponent(email)}`, {
    headers: headers,
  });

export const updateUser = async (userId, changes, headers) =>
  await AJAX(`${ENDPOINT}/${normalizeId(userId)}`, {
    data: changes,
    headers: headers,
    method: "PATCH",
  });
export const createUser = async (user, headers) => {
  return await AJAX(`${ENDPOINT}`, {
    data: user,
    method: "POST",
    headers,
  });
};
