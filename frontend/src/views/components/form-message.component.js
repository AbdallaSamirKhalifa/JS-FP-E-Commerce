import { escapeHTML } from "../../utils/dom.helper.js";

const TONES = {
  danger: {
    box: "border-red-200 bg-red-50 text-red-800",
    icon: "fa-circle-exclamation text-red-600",
  },
  success: {
    box: "border-emerald-200 bg-emerald-50 text-emerald-800",
    icon: "fa-circle-check text-emerald-600",
  },
  info: {
    box: "border-blue-200 bg-blue-50 text-blue-800",
    icon: "fa-circle-info text-blue-600",
  },
};

/**
 * Renders an inline form alert message.
 *
 * Role: shared inline feedback used by auth, product, and checkout forms for
 * danger/success/info messages. Returns an empty string when the message is
 * empty so callers never render an empty alert box.
 *
 * @param {Object} [options]
 * @param {string} [options.message=""] Alert text; empty hides the alert.
 * @param {"danger"|"success"|"info"} [options.tone="danger"] Alert color meaning.
 * @param {string} [options.styling=""] Extra trusted layout classes.
 * @returns {string} Alert HTML string, or an empty string when there is no message.
 */
export function formMessageTemplate({
  message = "",
  tone = "danger",
  styling = "",
} = {}) {
  if (!message) return "";

  const colors = TONES[tone] || TONES.danger;
  let role = "status";
  if (tone === "danger") role = "alert";

  return `<div role="${role}" data-form-message class="flex items-start gap-2 rounded-lg border px-3 py-2.5 text-sm font-medium ${colors.box} ${styling}">
      <i class="fa-solid ${colors.icon} mt-0.5" aria-hidden="true"></i>
      <span>${escapeHTML(message)}</span>
    </div>`;
}
