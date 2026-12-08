import { API_URL } from "../../config.js";
import { normalizeId } from "../../utils/validation.helper.js";
import { AJAX } from "./client.js";
const ENDPOINT = `${API_URL}/users`;

export const getAllUsers = async (headers) =>
  await AJAX(ENDPOINT, { headers: headers });

export const getUserById = async (userId, headers) =>
  await AJAX(`${ENDPOINT}/${normalizeId(userId)}`, { headers: headers });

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
  const user = await AJAX(`${ENDPOINT}`, {
    data: user,
    method: "POST",
    headers,
  });
  return user;
};
