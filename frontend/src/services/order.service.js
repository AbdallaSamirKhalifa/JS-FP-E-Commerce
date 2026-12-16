import * as repo from "../models/api/order.api.js";
import * as session from "./session.service.js";
import * as authHelper from "../utils/auth.helper.js";
import { Order } from "../models/entities/Order.js";

export const getAllOrders = async () => {
  authHelper.authorizeAdmin();

  const orders = await repo.getAllOrders();
  return orders?.map((order) => Order.fromPayload(order));
};

export const createOrder = async (items) => {
  authHelper.authorizeUser();

  const order = Order.createFrom({
    items,
    userId: session.getLoggedInUserId(),
  });

  const saved = await repo.createOrder(order);
  return Order.fromPayload(saved);
};

/**
 * Orders that contain the given product.
 * The backend filter runs through GET /orders?productId=...
 * @param {int} productId id for product you want to retrieve related orders
 * @param {function} authorize authorization method in case custom authorization is required
 * @returns {Order[]}
 */
export const getProductOrders = async (productId, authorize) => {
  if (authorize) authorize();

  const orders = await repo.getProductOrders(productId);
  return orders?.map((order) => Order.fromPayload(order));
};

/**
 *
 * @param {int} userId id for user you want to retrieve his orders
 * @param {function} authorize  authorization method in case custom authorization is required
 * @returns {Order[]}
 */
export const getUserOrders = async (userId, authorize) => {
  if (authorize) authorize();

  const orders = await repo.getUserOrders(userId);
  return orders?.map((order) => Order.fromPayload(order));
};
