import * as repo from "../models/api/order.api.js";
import * as session from "./session.service.js";
import * as authHelper from "../utils/auth.helper.js";
import { Order } from "../models/entities/Order.js";
import * as productApi from "../models/api/product.api.js";

export const getAllOrders = async () => {
  authHelper.authorizeAdmin();

  const orders = await repo.getAllOrders();
  return orders?.map((order) => Order.fromPayload(order));
};

export const createOrder = async (product, quantity) => {
  authHelper.authorizeUser();

  let order = Order.createFrom({
    product: product,
    userId: session.getLoggedInUserId(),
    quantity,
  });
  order = await repo.createOrder(order);
  //TODO transaction required
  await productApi.updateProduct(product.id, {
    stock: product.stock - quantity,
  }); //temporary situation
  return Order.fromPayload(order);
};

/**
 *
 * @param {int} productId id for product you want to retrieve related orders
 * @param {function} authorize  authorization method in case custom authorization is required
 * @returns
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
