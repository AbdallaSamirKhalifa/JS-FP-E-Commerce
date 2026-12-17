import { buttonTemplate } from "../components/button.component.js";
import { formCardTemplate } from "../components/form-card.component.js";
import { formFieldTemplate } from "../components/form-field.component.js";
import { formMessageTemplate } from "../components/form-message.component.js";

/**
 * Renders the login page form card.
 *
 * Role: pure view for `#/login`. Shows email and password fields, an inline
 * form message, a submit button, and a link to the register page. The password
 * is required by the form but intentionally not verified by the mock login
 * service.
 *
 * @param {Object} [options]
 * @param {{email?: string}} [options.values={}] Entered values kept after a validation error.
 * @param {{email?: string, password?: string}} [options.errors={}] Field error messages.
 * @param {string} [options.message=""] Form-level alert message.
 * @param {"danger"|"success"|"info"} [options.messageTone="danger"] Form alert tone.
 * @returns {string} Login page HTML string.
 */
export function loginTemplate({
  values = {},
  errors = {},
  message = "",
  messageTone = "danger",
} = {}) {
  const bodyHtml = `
    <form data-login-form novalidate class="space-y-4">
      ${formMessageTemplate({
        message: message,
        tone: messageTone,
        styling: message ? "mb-4" : "",
      })}

      ${formFieldTemplate({
        id: "login-email",
        name: "email",
        label: "Email",
        type: "email",
        value: values.email || "",
        placeholder: "you@example.com",
        autocomplete: "email",
        required: true,
        error: errors.email || "",
      })}

      ${formFieldTemplate({
        id: "login-password",
        name: "password",
        label: "Password",
        type: "password",
        autocomplete: "current-password",
        required: true,
        error: errors.password || "",
      })}

      ${buttonTemplate(
        null,
        "Log in",
        "inline-flex h-11 w-full items-center justify-center rounded-lg bg-blue-600 px-6 text-sm font-semibold text-white transition-colors hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-gray-300",
        "",
        "submit",
      )}
    </form>`;

  const footerHtml = `New to Sahla? <a href="#/register" class="font-semibold text-blue-600 hover:underline">Create an account</a>`;

  return formCardTemplate({
    title: "Welcome back",
    subtitle: "Log in to your Sahla account.",
    bodyHtml: bodyHtml,
    footerHtml: footerHtml,
  });
}
