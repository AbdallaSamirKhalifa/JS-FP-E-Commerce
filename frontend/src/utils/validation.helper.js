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
