import { normalizeId } from "../../utils/validation.helper.js";
import ValidationError from "../../errors/validation-error.js";
export class Order {
  #orderId;
  /**
   * The constructor throws an error in case any parameter does not match the required type.
   *
   *@param {Object} param0
   * @param {number|null} [param0.id=null]
   * @param {number} param0.productId
   * @param {number} param0.userId
   * @param {number} param0.quantity Greater than zero
   * @param {number} param0.totalAmount Greater than zero
   */
  constructor({ id = null, productId, userId, quantity, totalAmount } = {}) {
    this.#orderId = id === null ? null : normalizeId(id);
    this.productId = normalizeId(productId);
    this.userId = normalizeId(userId);
    this.quantity = quantity;
    this.totalAmount = totalAmount;
    this.validate();
  }

  set orderId(ordId) {
    this.#orderId = ordId;
  }
  get orderId() {
    return this.#orderId;
  }

  validate() {
    if (!Number.isInteger(this.quantity) || this.quantity <= 0) {
      throw new ValidationError(
        "Quantity must be a whole number greater than 0.",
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

  static createFrom({ product, userId, quantity } = {}) {
    if (!product) throw new ValidationError("Product is required.");
    if (!Number.isInteger(quantity) || quantity <= 0) {
      throw new ValidationError(
        "Quantity must be a whole number greater than 0.",
      );
    }
    if (quantity > product.stock) {
      throw new ValidationError(`Only ${product.stock} item(s) left in stock.`);
    }
    return new Order({
      productId: product.id,
      userId,
      quantity,
      totalAmount: product.price * quantity,
    });
  }

  static fromPayload(payload) {
    return new Order(payload);
  }
}
