import ValidationError from "../errors/validation-error.js";
import * as repo from "../models/api/product.api.js";
import { Product } from "../models/entities/Product.js";
import * as session from "./session.service.js";
import * as authHelper from "../utils/auth.helper.js";
import { getProductOrders as getOrders } from "./order.service.js";
import { UnauthorizedActionError } from "../errors/unauthorized-action.js";
import { NotFoundError } from "../errors/not-found-error.js";

export const getProductById = async (id) => {
  authHelper.authorizeUser();

  let product = await repo.getProductById(id);
  const viewer = session.isLoggedIn() ? session.getLoggedInUser() : null;
  product = Product.fromPayload(product);

  if (!product.isVisibleTo(viewer))
    throw new NotFoundError("Product not found");

  return Product.fromPayload(product);
};

//user
export const createProduct = async (payload) => {
  authHelper.authorizeSeller();
  if (!payload) throw new ValidationError("Invalid product payload");

  payload["id"] = null;
  payload["sellerId"] = session.getLoggedInUserId();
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
  return Product.fromPayload(product);
};

/**
 *
 * @param {Product} prd the product you need to update
 */
export const deleteProduct = async (prd) => {
  authHelper.authorizeSeller();

  if (!prd || !(prd instanceof Product))
    throw new ValidationError("Invalid product.");

  if (!prd.canManage(session.getLoggedInUser()))
    throw new UnauthorizedActionError(
      "You are not authorized to perform this action.",
    );

  await repo.deleteProduct(prd.id);
};

export const approveProduct = async (id) => {
  authHelper.authorizeAdmin();

  const product = await repo.approveProduct(id);
  return Product.fromPayload(product);
};

export const rejectProduct = async (id) => {
  authHelper.authorizeAdmin();

  const product = await repo.rejectProduct(id);
  return Product.fromPayload(product);
};

export const searchApprovedProducts = async (filters = {}) => {
  filters["isApproved"] = true;

  const products = await repo.searchProducts(filters);
  return products?.map((product) => Product.fromPayload(product));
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

  return await getOrders(product.id);
};
