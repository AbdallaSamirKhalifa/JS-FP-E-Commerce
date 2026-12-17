import { CART_KEY } from "../config.js";
import { normalizeId } from "../utils/validation.helper.js";
import {
  readStorage,
  writeStorage,
  removeStorage,
} from "../utils/storage.helper.js";

/**
 * Validates and converts raw cart data into one clean cart item object.
 *
 * Role: single validation/conversion helper used by `readCart`, `addItem`,
 * and `updateQuantity`. Accepts either an incoming product (`id`) or a stored
 * cart item (`productId`), plus an optional quantity override.
 *
 * @param {Object} source Raw product or stored cart item.
 * @param {number|string} [quantity] Optional quantity override; defaults to `source.quantity`.
 * @returns {{productId: number, title: string, price: number, image: string, stock: number, quantity: number}|null} Clean cart item, or null when invalid.
 */
function parseCartItem(source, quantity) {
  if (!source) return null;
  if (quantity === undefined) quantity = source.quantity;

  const rawId = source.id !== undefined ? source.id : source.productId;

  let productId;
  try {
    productId = normalizeId(rawId);
  } catch (error) {
    return null;
  }

  const amount = Number.parseInt(quantity, 10);
  if (!Number.isInteger(amount) || amount <= 0) return null;

  const price = Number(source.price);
  const stock = Number(source.stock);

  return {
    productId: productId,
    title: String(source.title || ""),
    price: Number.isFinite(price) ? price : 0,
    image: typeof source.image === "string" ? source.image : "",
    stock: Number.isFinite(stock) ? stock : 0,
    quantity: amount,
  };
}

/**
 * Sets the quantity of the cart item at an index, clamped to its stock.
 *
 * Role: shared update helper used by the existing-line flow in `addItem` and
 * by `updateQuantity`. Saves the cart and returns the updated items.
 *
 * @param {Array<Object>} items Cart items (mutated).
 * @param {number} index Item index in `items`.
 * @param {number} quantity Requested positive quantity.
 * @returns {Array<Object>} Saved cart items.
 */
function updateQuantityByIndex(items, index, quantity) {
  const item = items[index];
  const max = item.stock > 0 ? item.stock : 1;
  item.quantity = Math.max(1, Math.min(quantity, max));
  writeStorage(CART_KEY, items);
  return items;
}

/**
 * Reads and cleans the cart items from localStorage.
 *
 * Role: single storage reader for the cart. Drops malformed entries so
 * corrupted localStorage values can never break the UI.
 *
 * @returns {Array<{productId: number, title: string, price: number, image: string, stock: number, quantity: number}>} Clean cart items.
 */
function readCart() {
  const stored = readStorage(CART_KEY, []);
  if (!Array.isArray(stored)) return [];

  const items = [];
  for (const storedItem of stored) {
    const item = parseCartItem(storedItem);
    if (item) items.push(item);
  }

  return items;
}

/**
 * Finds the index of a cart item by product id.
 *
 * Role: small lookup helper shared by add/update/remove so id comparison
 * always goes through normalizeId.
 *
 * @param {Array<{productId: number}>} items Cart items.
 * @param {number|string} productId Product id to find.
 * @returns {number} Index in the array, or -1 when not found.
 */
function findItemIndex(items, productId) {
  let targetId;
  try {
    targetId = normalizeId(productId);
  } catch (error) {
    return -1;
  }
  return items.findIndex((element) => element.productId === targetId);
}

/**
 * Returns a copy of the current cart items.
 *
 * Role: public read API used by checkout, the cart drawer, and count/total helpers.
 *
 * @returns {Array<{productId: number, title: string, price: number, image: string, stock: number, quantity: number}>} Cart items.
 */
export function getCart() {
  return readCart();
}

/**
 * Adds a product to the cart, merging with an existing line when needed.
 *
 * Role: cart write API used by the product detail "Add to cart" action.
 * The resulting quantity is capped at the product stock, and non-positive
 * quantities or out-of-stock products are ignored.
 *
 * @param {Object} product Product (or product-like object) with id, title, price, image, and stock.
 * @param {number|string} quantity Quantity to add.
 * @returns {Array<Object>} Updated cart items.
 */
export function addItem(product, quantity) {
  const items = readCart();
  const item = parseCartItem(product, quantity);
  if (!item || item.stock <= 0) return items;

  const { productId, quantity: amount, stock, title, price, image } = item;
  const index = findItemIndex(items, productId);

  if (index !== -1) {
    const existing = items[index];
    existing.title = title || existing.title;
    if (price > 0) existing.price = price;
    if (image) existing.image = image;
    existing.stock = stock;
    return updateQuantityByIndex(items, index, existing.quantity + amount);
  }

  item.quantity = Math.min(amount, stock);
  items.push(item);
  writeStorage(CART_KEY, items);
  return items;
}

/**
 * Changes the quantity of a product already in the cart.
 *
 * Role: cart write API used by quantity steppers in the detail/cart screens.
 * The value is clamped between 1 and the stored stock; zero or less removes
 * the item from the cart.
 *
 * @param {number|string} productId Product id to update.
 * @param {number|string} quantity New quantity.
 * @returns {Array<Object>} Updated cart items.
 */
export function updateQuantity(productId, quantity) {
  const items = readCart();
  const index = findItemIndex(items, productId);
  if (index === -1) return items;

  const parsed = parseCartItem(items[index], quantity);
  if (!parsed) {
    // Invalid or zero-or-less quantity removes the line.
    items.splice(index, 1);
    writeStorage(CART_KEY, items);
    return items;
  }

  return updateQuantityByIndex(items, index, parsed.quantity);
}

/**
 * Removes one product line from the cart.
 *
 * Role: cart write API used by the cart drawer/checkout "Remove" actions.
 *
 * @param {number|string} productId Product id to remove.
 * @returns {Array<Object>} Updated cart items.
 */
export function removeItem(productId) {
  const items = readCart();
  const index = findItemIndex(items, productId);
  if (index === -1) return items;

  items.splice(index, 1);
  writeStorage(CART_KEY, items);
  return items;
}

/**
 * Empties the cart completely.
 *
 * Role: cart write API called after a successful order.
 *
 * @returns {void}
 */
export function clearCart() {
  removeStorage(CART_KEY);
}

/**
 * Number of product items in the cart.
 *
 * Role: value shown in the navbar cart badge and cart drawer heading.
 * Counts cart lines, not the sum of quantities.
 *
 * @param {Array<Object>|null} [items=null] Already-read cart items to avoid a second storage read.
 * @returns {number} Number of cart lines.
 */
export function getCartCount(items = null) {
  const list = Array.isArray(items) ? items : readCart();
  return list.length;
}

/**
 * Calculates the cart total.
 *
 * Role: shared price calculation for the cart drawer and checkout summary.
 *
 * @param {Array<Object>|null} [items=null] Already-read cart items to avoid a second storage read.
 * @returns {number} Sum of price * quantity.
 */
export function getTotal(items = null) {
  const list = Array.isArray(items) ? items : readCart();
  let total = 0;
  list.forEach(function (item) {
    total += item.price * item.quantity;
  });
  return total;
}

/**
 * Refreshes the stored cart from freshly loaded products.
 *
 * Role: checkout helper. Updates each line's display snapshot (title, price,
 * image, stock), clamps quantities that exceed the fresh stock, and removes
 * lines whose product is missing/unapproved/deleted or has no stock left.
 * Writes the cart to storage once and logs invalid product ids.
 *
 * @param {Array<Object>} [products=[]] Fresh approved products.
 * @returns {{items: Array<Object>, updated: boolean, problem: string}} Updated items plus whether a problem changed the cart and its message.
 */
export function syncCart(products = []) {
  const items = readCart();
  const productsById = new Map();

  products.forEach(function (product) {
    if (!product) return;
    try {
      productsById.set(normalizeId(product.id), product);
    } catch (error) {
      console.error("Invalid product id in syncCart.", error);
    }
  });

  const keptItems = [];
  const removedTitles = [];
  const problems = [];
  let updated = false;

  items.forEach(function (item) {
    const fresh = productsById.get(item.productId);
    const freshStock = fresh ? Number(fresh.stock) : 0;

    if (
      !fresh ||
      fresh.isDeleted ||
      !Number.isFinite(freshStock) ||
      freshStock <= 0
    ) {
      removedTitles.push(item.title || `Product #${item.productId}`);
      updated = true;
      return;
    }

    if (typeof fresh.title === "string" && fresh.title) {
      item.title = fresh.title;
    }
    const freshPrice = Number(fresh.price);
    if (Number.isFinite(freshPrice) && freshPrice > 0) {
      item.price = freshPrice;
    }
    if (typeof fresh.image === "string" && fresh.image) {
      item.image = fresh.image;
    }
    item.stock = freshStock;

    if (item.quantity > item.stock) {
      problems.push(
        `Only ${item.stock} item(s) left in stock for ${item.title}. Your cart was updated.`,
      );
      item.quantity = item.stock;
      updated = true;
    }

    keptItems.push(item);
  });

  if (removedTitles.length > 0) {
    problems.unshift(
      `Unavailable items were removed from your cart: ${removedTitles.join(", ")}.`,
    );
  }

  writeStorage(CART_KEY, keptItems);
  return {
    items: keptItems,
    updated: updated,
    problem: problems.join(" "),
  };
}
