import { escapeHTML } from "../../utils/dom.helper.js";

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

export function messageCardTemplate({
  title = "",
  message = "",
  icon = "fa-circle-exclamation",
  tone = "danger",
  action = null,
} = {}) {
  const colors = TONES[tone] || TONES.danger;

  let actionHtml = "";
  if (action && action.href && action.label) {
    actionHtml = `
      <a href="${escapeHTML(action.href)}"
         class="mt-6 inline-block rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-blue-700">
        ${escapeHTML(action.label)}
      </a>`;
  }

  return `
    <section class="mx-auto max-w-xl py-16">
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
