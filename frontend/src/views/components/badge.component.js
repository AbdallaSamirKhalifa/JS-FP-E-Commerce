import { escapeHTML } from "../../utils/dom.helper.js";

const TONES = {
  success: "bg-emerald-50 text-emerald-700",
  warning: "bg-amber-50 text-amber-700",
  danger: "bg-red-50 text-red-700",
  info: "bg-blue-50 text-blue-700",
  neutral: "bg-gray-100 text-gray-700",
};

/**
 * Renders a small rounded status badge.
 *
 * Role: shared status label for stock ("In stock", "Out of stock"), product
 * status, and user role/status inside cards and tables.
 *
 * @param {Object} [options]
 * @param {string} [options.label=""] Text shown inside the badge.
 * @param {"success"|"warning"|"danger"|"info"|"neutral"} [options.tone="neutral"] Badge color meaning.
 * @param {string} [options.styling=""] Extra trusted layout classes.
 * @returns {string} Badge HTML string.
 */
export function badgeTemplate({
  label = "",
  tone = "neutral",
  styling = "",
} = {}) {
  const colors = TONES[tone] || TONES.neutral;

  return `<span class="inline-flex shrink-0 items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${colors} ${styling}">${escapeHTML(label)}</span>`;
}
