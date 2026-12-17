import { escapeHTML } from "../../utils/dom.helper.js";

const TONES = {
  success: {
    box: "border-emerald-200 bg-emerald-50 text-emerald-800",
    icon: "fa-circle-check text-emerald-600",
  },
  danger: {
    box: "border-red-200 bg-red-50 text-red-800",
    icon: "fa-circle-exclamation text-red-600",
  },
  info: {
    box: "border-blue-200 bg-blue-50 text-blue-800",
    icon: "fa-circle-info text-blue-600",
  },
};

/**
 * Renders one toast notification.
 *
 * Role: shared feedback bubble appended by `utils/toast.helper.js` for
 * add-to-cart, auth, and seller/admin action messages.
 *
 * @param {Object} [options]
 * @param {string} [options.message=""] Message text shown inside the toast.
 * @param {"success"|"danger"|"info"} [options.tone="info"] Toast color meaning.
 * @param {string} [options.styling=""] Extra trusted layout classes.
 * @returns {string} Toast HTML string.
 */
export function toastTemplate({
  message = "",
  tone = "info",
  styling = "",
} = {}) {
  const colors = TONES[tone] || TONES.info;
  let role = "status";
  if (tone === "danger") role = "alert";

  return `<div role="${role}" class="flex max-w-xs items-start gap-2 rounded-lg border px-4 py-3 text-sm font-medium shadow-sm sm:max-w-sm ${colors.box} ${styling}">
      <i class="fa-solid ${colors.icon} mt-0.5" aria-hidden="true"></i>
      <span>${escapeHTML(message)}</span>
    </div>`;
}
