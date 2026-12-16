import { normalizeId } from "../../utils/validation.helper.js";
import { ValidationError } from "../../errors/validation-error.js";

export class Order {
  #orderId;
  /**
   * The constructor throws an error in case any parameter does not match the required type.
   *
   * @param {Object} param0
   * @param {number|null} [param0.id=null]
   * @param {number} param0.userId
   * @param {Array<{productId: number, quantity: number}>} param0.items
   * @param {number} param0.totalAmount Greater than zero
   */
  constructor({ id = null, userId, items = [], totalAmount } = {}) {
    this.#orderId = id === null ? null : normalizeId(id);
    this.userId = normalizeId(userId);
    this.items = items.map((item) => ({
      productId: normalizeId(item.productId),
      quantity: item.quantity,
    }));
    this.totalAmount = totalAmount;
    this.validate();
  }

  set id(ordId) {
    this.#orderId = normalizeId(ordId);
  }
  get id() {
    return this.#orderId;
  }

  validate() {
    if (!Array.isArray(this.items) || this.items.length === 0) {
      throw new ValidationError("Order must contain at least one product.");
    }

    for (const item of this.items) {
      if (!Number.isInteger(item.quantity) || item.quantity <= 0) {
        throw new ValidationError(
          "Quantity must be a whole number greater than 0.",
        );
      }
    }

    const productIds = this.items.map((item) => item.productId);
    if (new Set(productIds).size !== productIds.length) {
      throw new ValidationError(
        "Each product can appear only once in an order.",
      );
    }

    if (
      typeof this.totalAmount !== "number" ||
      !Number.isFinite(this.totalAmount) ||
      this.totalAmount <= 0
    ) {
      throw new ValidationError("Total amount must be greater than 0.");
    }
  }

  toPayload() {
    return { ...this };
  }

  static createFrom({ items = [], userId } = {}) {
    if (!Array.isArray(items) || items.length === 0) {
      throw new ValidationError("Order must contain at least one product.");
    }

    const seenIds = [];
    let totalAmount = 0;

    const orderItems = items.map(({ product, quantity }) => {
      if (!product) throw new ValidationError("Product is required.");

      if (!Number.isInteger(quantity) || quantity <= 0) {
        throw new ValidationError(
          "Quantity must be a whole number greater than 0.",
        );
      }
      if (quantity > product.stock) {
        throw new ValidationError(
          `Only ${product.stock} item(s) left in stock for ${product.title}.`,
        );
      }
      if (seenIds.includes(product.id)) {
        throw new ValidationError(
          "Each product can appear only once in an order.",
        );
      }

      seenIds.push(product.id);
      totalAmount += product.price * quantity;

      return { productId: product.id, quantity };
    });

    return new Order({ userId, items: orderItems, totalAmount });
  }

  static fromPayload(payload) {
    return new Order(payload);
  }
}
