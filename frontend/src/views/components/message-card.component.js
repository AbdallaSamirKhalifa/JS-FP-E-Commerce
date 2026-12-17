import { escapeHTML } from "../../utils/dom.helper.js";
import { buttonTemplate } from "./button.component.js";

const TONES = {
  danger: {
    card: "border-red-200 bg-red-50",
    icon: "bg-red-100 text-red-600",
    title: "text-red-900",
    message: "text-red-700",
  },
  info: {
    card: "border-blue-200 bg-blue-50",
    icon: "bg-blue-100 text-blue-600",
    title: "text-blue-900",
    message: "text-blue-700",
  },
  neutral: {
    card: "border-gray-200 bg-gray-50",
    icon: "bg-gray-200 text-gray-600",
    title: "text-gray-900",
    message: "text-gray-600",
  },
};

/**
 * Renders a centered message card for empty, error, and not-found states.
 *
 * Role: shared state card with an icon, title, message, and optional action
 * (either a link or a button handled by a delegated `data-action` listener, e.g.
 * Retry or Clear filters).
 *
 * @param {Object} [options]
 * @param {string} [options.title=""] Card heading.
 * @param {string} [options.message=""] Explanation text.
 * @param {string} [options.icon="fa-circle-exclamation"] Trusted Font Awesome icon suffix.
 * @param {"danger"|"info"|"neutral"} [options.tone="danger"] Card mood/colors.
 * @param {{href: string, label: string}|{action: string, label: string}|null} [options.action=null] Optional action link or button.
 * @returns {string} Message card HTML string.
 */
export function messageCardTemplate({
  title = "",
  message = "",
  icon = "fa-circle-exclamation",
  tone = "danger",
  action = null,
} = {}) {
  const colors = TONES[tone] || TONES.danger;

  let actionHtml = "";
  if (action && action.label) {
    if (action.href) {
      actionHtml = `
        <a href="${escapeHTML(action.href)}"
           class="mt-6 inline-block rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-blue-700">
          ${escapeHTML(action.label)}
        </a>`;
    } else if (action.action) {
      actionHtml = buttonTemplate(
        action.action,
        escapeHTML(action.label),
        "mt-6 inline-flex h-10 items-center justify-center rounded-lg bg-blue-600 px-4 text-sm font-semibold text-white transition-colors hover:bg-blue-700",
      );
    }
  }

  return `
    <section class="mx-auto w-full max-w-xl py-16">
      <div class="rounded-xl border px-6 py-10 text-center ${colors.card}">
        <span class="mx-auto flex h-14 w-14 items-center justify-center rounded-full ${colors.icon}">
          <i class="fa-solid ${icon} text-xl" aria-hidden="true"></i>
        </span>

        <h1 class="mt-4 text-2xl font-bold ${colors.title}">
          ${escapeHTML(title)}
        </h1>
        <p class="mt-2 text-sm ${colors.message}">
          ${escapeHTML(message)}
        </p>

        ${actionHtml}
      </div>
    </section>`;
}
