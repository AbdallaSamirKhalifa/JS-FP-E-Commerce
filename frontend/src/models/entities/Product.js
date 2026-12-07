import {
  isSameId,
  normalizeId,
  IMAGE_RE,
  EDITABLE,
} from "../../utils/validation.helper.js";
import ValidationError from "../../errors/validation-error.js";
export class Product {
  #id;
  /**
   * The constructor throws an error if any of the fields does not follow the state
   * @param {Object} param0
   * @param {number|null} [param0.id=null]
   * @param {string} param0.title
   * @param {string} param0.description
   * @param {string} param0.category
   * @param {number} param0.sellerId
   * @param {number} param0.price
   * @param {number} param0.stock
   * @param {string} param0.image Base64 or URL string
   * @param {boolean} param0.isApproved
   */
  constructor({
    id = null,
    title = null,
    description = null,
    category = null,
    sellerId = null,
    price = null,
    stock = null,
    image = null,
    isApproved = false,
  } = {}) {
    this.#id = id === null ? null : normalizeId(id);
    this.title = title;
    this.description = description;
    this.category = category;
    this.image = image;
    this.sellerId = normalizeId(sellerId);
    this.price = price;
    this.stock = stock;
    this.isApproved = isApproved;
    this.validate();
  }

  set id(productId) {
    this.#id = normalizeId(productId);
  }
  get id() {
    return this.#id;
  }

  isVisibleTo(viewer) {
    if (this.isApproved) return true;

    return this.canManage(viewer);
  }

  canManage(user) {
    if (!user) return false;
    return user.role === "admin" || isSameId(this.sellerId, user.id);
  }
  validate() {
    if (typeof this.title !== "string" || this.title.trim() === "") {
      throw new ValidationError("Title is required.");
    }
    if (
      typeof this.description !== "string" ||
      this.description.trim() === ""
    ) {
      throw new ValidationError("Description is required.");
    }
    if (typeof this.category !== "string" || this.category.trim() === "") {
      throw new ValidationError("Category is required.");
    }
    if (typeof this.image !== "string" || !IMAGE_RE.test(this.image)) {
      throw new ValidationError("Image must be a Base64 data URL.");
    }
    if (
      typeof this.price !== "number" ||
      !Number.isFinite(this.price) ||
      this.price <= 0
    ) {
      throw new ValidationError("Price must be greater than 0.");
    }
    if (!Number.isInteger(this.stock) || this.stock < 0) {
      throw new ValidationError("Stock must be a whole number, 0 or more.");
    }
    if (typeof this.isApproved !== "boolean") {
      throw new ValidationError("Approval status must be true or false.");
    }
  }

  /**
   * The json payload does not include ID, so you can safely send it to the BE
   */
  toCreatePayload(session) {
    return {
      title: this.title,
      description: this.description,
      category: this.category,
      image: this.image,
      sellerId: normalizeId(session.id),
      price: this.price,
      stock: this.stock,
      isApproved: false,
    };
  }
  toUpdatePayload(updates = {}) {
    const obj = {};
    for (const key in updates)
      if (EDITABLE.includes(key)) obj[key] = updates[key];
    return obj;
  }
  update(changes) {
    const allowed = this.toUpdatePayload(changes);

    this.title = allowed.title ?? this.title;
    this.description = allowed.description ?? this.description;
    this.category = allowed.category ?? this.category;
    this.image = allowed.image ?? this.image;
    this.price = allowed.price ?? this.price;
    this.stock = allowed.stock ?? this.stock;
    this.validate();
  }
  approve(admin) {
    if (admin?.role !== "admin") {
      throw new ValidationError("Only an admin can approve products.");
    }
    this.isApproved = true;
  }

  reject(admin) {
    if (admin?.role !== "admin") {
      throw new ValidationError("Only an admin can reject products.");
    }
    this.isApproved = false;
  }

  toPayload() {
    return { ...this };
  }

  static fromPayload(payload) {
    return new Product(payload);
  }
}
