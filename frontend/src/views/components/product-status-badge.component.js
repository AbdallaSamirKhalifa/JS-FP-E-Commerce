import { PRODUCT_STATUS } from "../../utils/validation.helper.js";
import { badgeTemplate } from "./badge.component.js";

/**
 * Renders the product status badge, giving Deleted priority over status.
 *
 * Role: shared status cell for the seller products table and the admin
 * products table, so both always show the same badge for the same product.
 * Soft-deleted products show `Deleted` even when their original status was
 * approved or rejected.
 *
 * @param {Object} product Product entity with `status` and `isDeleted`.
 * @returns {string} Badge HTML string.
 */
export function productStatusBadgeTemplate(product) {
  if (product.isDeleted) {
    return badgeTemplate({ label: "Deleted", tone: "danger" });
  }
  if (product.status === PRODUCT_STATUS.APPROVED) {
    return badgeTemplate({ label: "Approved", tone: "success" });
  }
  if (product.status === PRODUCT_STATUS.PENDING) {
    return badgeTemplate({ label: "Pending", tone: "warning" });
  }
  if (product.status === PRODUCT_STATUS.REJECTED) {
    return badgeTemplate({ label: "Rejected", tone: "danger" });
  }
  return badgeTemplate({ label: product.status || "Unknown", tone: "neutral" });
}
