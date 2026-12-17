import { buttonTemplate } from "../components/button.component.js";
import { formCardTemplate } from "../components/form-card.component.js";
import { formFieldTemplate } from "../components/form-field.component.js";
import { formMessageTemplate } from "../components/form-message.component.js";

/**
 * Renders the registration page form card.
 *
 * Role: pure view for `#/register`. Shows full name, email, password, and
 * confirm password fields, an inline form message, a submit button, and a link
 * to the login page. Entered text values are kept on error, but passwords are
 * never re-rendered.
 *
 * @param {Object} [options]
 * @param {{name?: string, email?: string}} [options.values={}] Entered values kept after a validation error.
 * @param {{name?: string, email?: string, password?: string, confirmPassword?: string}} [options.errors={}] Field error messages.
 * @param {string} [options.message=""] Form-level alert message.
 * @param {"danger"|"success"|"info"} [options.messageTone="danger"] Form alert tone.
 * @returns {string} Register page HTML string.
 */
export function registerTemplate({
  values = {},
  errors = {},
  message = "",
  messageTone = "danger",
} = {}) {
  const bodyHtml = `
    <form data-register-form novalidate class="space-y-4">
      ${formMessageTemplate({
        message: message,
        tone: messageTone,
        styling: message ? "mb-4" : "",
      })}

      ${formFieldTemplate({
        id: "register-name",
        name: "name",
        label: "Full name",
        type: "text",
        value: values.name || "",
        placeholder: "Jane Doe",
        autocomplete: "name",
        required: true,
        error: errors.name || "",
      })}

      ${formFieldTemplate({
        id: "register-email",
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
        id: "register-password",
        name: "password",
        label: "Password",
        type: "password",
        hint: "At least 6 characters",
        autocomplete: "new-password",
        required: true,
        error: errors.password || "",
      })}

      ${formFieldTemplate({
        id: "register-confirm-password",
        name: "confirmPassword",
        label: "Confirm password",
        type: "password",
        autocomplete: "new-password",
        required: true,
        error: errors.confirmPassword || "",
      })}

      ${buttonTemplate(
        null,
        "Create account",
        "inline-flex h-11 w-full items-center justify-center rounded-lg bg-blue-600 px-6 text-sm font-semibold text-white transition-colors hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-gray-300",
        "",
        "submit",
      )}
    </form>`;

  const footerHtml = `Already have an account? <a href="#/login" class="font-semibold text-blue-600 hover:underline">Log in</a>`;

  return formCardTemplate({
    title: "Create an account",
    subtitle: "Join Sahla and start shopping.",
    bodyHtml: bodyHtml,
    footerHtml: footerHtml,
  });
}
