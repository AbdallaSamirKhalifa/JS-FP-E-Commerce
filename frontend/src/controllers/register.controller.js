import { ApiError } from "../errors/api-error.js";
import { ValidationError } from "../errors/validation-error.js";
import { register } from "../services/user.service.js";
import { $, on } from "../utils/dom.helper.js";
import { navigate } from "../utils/navigation.helper.js";
import { showToast } from "../utils/toast.helper.js";
import { EMAIL_RE } from "../utils/validation.helper.js";
import { registerTemplate } from "../views/pages/register.view.js";

let isSubmitting = false;

/**
 * Paints the registration page into `#app`.
 *
 * Role: shared renderer for the initial page and validation/error re-renders.
 * Password values are never stored or passed back to the template.
 *
 * @param {Object} [state={}]
 * @param {{name?: string, email?: string}} [state.values={}] Kept field values after an error.
 * @param {Object.<string, string>} [state.errors={}] Field error messages.
 * @param {string} [state.message=""] Form-level alert message.
 * @param {"danger"|"success"|"info"} [state.messageTone="danger"] Form alert tone.
 * @returns {void}
 */
function renderRegister({
  values = {},
  errors = {},
  message = "",
  messageTone = "danger",
} = {}) {
  const outlet = $("#app");
  if (!outlet) return;

  outlet.innerHTML = registerTemplate({
    values: values,
    errors: errors,
    message: message,
    messageTone: messageTone,
  });
}

/**
 * Reads and validates the registration form fields.
 *
 * Role: keeps client-side checks in one place before calling the service.
 *
 * @param {HTMLFormElement} form Register form element.
 * @returns {{name: string, email: string, password: string, errors: Object.<string, string>}} Clean values and field errors.
 */
function readRegisterForm(form) {
  const name = form.elements.name ? form.elements.name.value.trim() : "";
  const email = form.elements.email
    ? form.elements.email.value.trim().toLowerCase()
    : "";
  const password = form.elements.password ? form.elements.password.value : "";
  const confirmPassword = form.elements.confirmPassword
    ? form.elements.confirmPassword.value
    : "";
  const errors = {};

  if (!name) errors.name = "Full name is required.";

  if (!email) {
    errors.email = "Email is required.";
  } else if (!EMAIL_RE.test(email)) {
    errors.email = "Enter a valid email address.";
  }

  if (!password) {
    errors.password = "Password is required.";
  } else if (password.length < 6) {
    errors.password = "Password must be at least 6 characters.";
  }

  if (!confirmPassword) {
    errors.confirmPassword = "Please confirm your password.";
  } else if (confirmPassword !== password) {
    errors.confirmPassword = "Passwords do not match.";
  }

  return {
    name: name,
    email: email,
    password: password,
    errors: errors,
  };
}

/**
 * Router entry for the register route (`#/register`).
 *
 * Role: renders the empty registration form; the route uses the `guestOnly` guard.
 *
 * @returns {void}
 */
export function showRegister() {
  renderRegister();
}

on(document, "submit", "[data-register-form]", async function (event, form) {
  event.preventDefault();
  if (isSubmitting) return;

  const result = readRegisterForm(form);
  const keptValues = { name: result.name, email: result.email };
  if (Object.keys(result.errors).length > 0) {
    renderRegister({ values: keptValues, errors: result.errors });
    return;
  }

  isSubmitting = true;
  try {
    await register({
      name: result.name,
      email: result.email,
      password: result.password,
    });
    showToast("Account created. Please log in.", "success");
    navigate("/login");
  } catch (error) {
    let message = "Something went wrong. Please try again.";
    if (error instanceof ValidationError) {
      message = error.message;
    } else if (error instanceof ApiError) {
      message =
        "Check that the API is running on http://localhost:3000 and try again.";
    }

    renderRegister({ values: keptValues, message: message });
  } finally {
    isSubmitting = false;
  }
});
