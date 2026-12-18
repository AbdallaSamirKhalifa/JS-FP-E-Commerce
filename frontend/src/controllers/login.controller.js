import { ApiError } from "../errors/api-error.js";
import { UnauthorizedError } from "../errors/unauthorized-error.js";
import { login } from "../services/user.service.js";
import { $, on } from "../utils/dom.helper.js";
import {
  clearRedirect,
  consumeRedirect,
  navigate,
} from "../utils/navigation.helper.js";
import { showToast } from "../utils/toast.helper.js";
import { EMAIL_RE } from "../utils/validation.helper.js";
import { loginTemplate } from "../views/pages/login.view.js";

let isSubmitting = false;

/**
 * Paints the login page into `#app`.
 *
 * Role: shared renderer for the initial page and validation/error re-renders.
 * Re-rendering keeps values, field errors, and the form alert in one state.
 *
 * @param {Object} [state={}]
 * @param {{email?: string}} [state.values={}] Kept field values after an error.
 * @param {{email?: string, password?: string}} [state.errors={}] Field error messages.
 * @param {string} [state.message=""] Form-level alert message.
 * @param {"danger"|"success"|"info"} [state.messageTone="danger"] Form alert tone.
 * @returns {void}
 */
function renderLogin({
  values = {},
  errors = {},
  message = "",
  messageTone = "danger",
} = {}) {
  const outlet = $("#app");
  if (!outlet) return;

  outlet.innerHTML = loginTemplate({
    values: values,
    errors: errors,
    message: message,
    messageTone: messageTone,
  });
}

/**
 * Reads and validates the login form fields.
 *
 * Role: keeps client-side checks in one place before calling the service.
 *
 * @param {HTMLFormElement} form Login form element.
 * @returns {{email: string, password: string, errors: Object.<string, string>}} Clean values and field errors.
 */
function readLoginForm(form) {
  const email = form.elements.email
    ? form.elements.email.value.trim().toLowerCase()
    : "";
  const password = form.elements.password ? form.elements.password.value : "";
  const errors = {};

  if (!email) {
    errors.email = "Email is required.";
  } else if (!EMAIL_RE.test(email)) {
    errors.email = "Enter a valid email address.";
  }

  if (!password) {
    errors.password = "Password is required.";
  }

  return { email: email, password: password, errors: errors };
}

/**
 * Router entry for the login route (`#/login`).
 *
 * Role: renders the empty login form; the route uses the `guestOnly` guard.
 *
 * @returns {void}
 */
export function showLogin() {
  renderLogin();
}

on(document, "submit", "[data-login-form]", async function (event, form) {
  event.preventDefault();
  if (isSubmitting) return;

  const result = readLoginForm(form);
  if (Object.keys(result.errors).length > 0) {
    renderLogin({ values: { email: result.email }, errors: result.errors });
    return;
  }

  isSubmitting = true;
  try {
    const user = await login(result.email, result.password);
    showToast(`Welcome back, ${user.name}`, "success");
    document.dispatchEvent(new Event("app:refresh"));
    if (user.isAdmin) {
      clearRedirect();
      navigate("/admin");
    } else {
      consumeRedirect();
    }
  } catch (error) {
    let message = "Something went wrong. Please try again.";
    if (error instanceof UnauthorizedError) {
      message = error.message;
    } else if (error instanceof ApiError) {
      message =
        "Check that the API is running on http://localhost:3000 and try again.";
    }

    renderLogin({ values: { email: result.email }, message: message });
  } finally {
    isSubmitting = false;
  }
});
