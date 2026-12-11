import { API_URL } from "../../config.js";
import { getParameterString } from "../../utils/url.helper.js";
import { normalizeId } from "../../utils/validation.helper.js";
import { AJAX } from "./client.js";
const ENDPOINT = `${API_URL}/orders`;

export const getAllOrders = async (headers) =>
  await AJAX(`${ENDPOINT}`, { headers });

export const createOrder = async (payload, headers) =>
  await AJAX(`${ENDPOINT}`, { data: payload, method: "POST", headers });

export const getProductOrders = async (productId, headers) =>
  await AJAX(`${ENDPOINT}?${getParameterString({ productId })}`, {
    headers,
  });

export const getUserOrders = async (userId, headers) =>
  await AJAX(
    `${ENDPOINT}?${getParameterString({ userId: normalizeId(userId) })}`,
    { headers },
  );
