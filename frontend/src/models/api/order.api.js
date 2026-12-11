import { API_URL } from "../../config";
import { getParameterString } from "../../utils/url.helper";
import { normalizeId } from "../../utils/validation.helper";
import { AJAX } from "./client";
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
