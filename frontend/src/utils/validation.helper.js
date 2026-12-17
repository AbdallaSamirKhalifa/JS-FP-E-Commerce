import { ValidationError } from "../errors/validation-error.js";

export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const IMAGE_RE = /^data:image\/(png|jpe?g|gif|webp|svg\+xml);base64,/i;

export const PRODUCT_STATUS = {
  PENDING: "pending",
  APPROVED: "approved",
  REJECTED: "rejected",
};
export const PRODUCT_STATUSES = Object.values(PRODUCT_STATUS);
export const EDITABLE = [
  "title",
  "description",
  "category",
  "image",
  "price",
  "stock",
];
export const USER_SELF_EDITABLE = ["name", "email", "password"];
export const normalizeId = function (id) {
  if (!id || (typeof id === "string" && id.trim() === ""))
    throw new Error("Invalid Id: Value is missing");
  const num = Number(id);
  if (!Number.isFinite(num)) throw new Error("Invalid Id: Must be numeric");
  return num;
};

export const isSameId = function (first, second) {
  return normalizeId(first) === normalizeId(second);
};

/**
 * Cleans one order item and keeps its optional snapshot fields.
 *
 * Role: shared item normalizer for saved orders. New orders created on the
 * client send only `productId` and `quantity`; the backend fills `title` and
 * `unitPrice` when saving, and loaded orders preserve those display fields.
 *
 * @param {Object} item Raw order item from the client or API.
 * @returns {{productId: number, quantity: number, title?: string, unitPrice?: number}} Clean order item.
 * @throws {ValidationError} When a supplied snapshot field has an invalid type.
 */
export function normalizeItem(item = {}) {
  const normalized = {
    productId: normalizeId(item.productId),
    quantity: item.quantity,
  };

  if (item.title !== undefined && item.title !== null) {
    if (typeof item.title !== "string" || item.title.trim() === "") {
      throw new ValidationError("Order item title must be a non-empty string.");
    }
    normalized.title = item.title;
  }

  if (item.unitPrice !== undefined && item.unitPrice !== null) {
    if (
      typeof item.unitPrice !== "number" ||
      !Number.isFinite(item.unitPrice) ||
      item.unitPrice <= 0
    ) {
      throw new ValidationError("Order item unit price must greater than 0.");
    }
    normalized.unitPrice = item.unitPrice;
  }

  return normalized;
}
