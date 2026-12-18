import {
  clearSession,
  getSession,
  isLoggedIn,
} from "../services/session.service.js";
import {
  getRout,
  navigate,
  redirectTo,
  redirectToLogin,
} from "../utils/navigation.helper.js";
import { showToast } from "../utils/toast.helper.js";

/**
 * Allows only guests; sends a logged-in user back to the shop.
 *
 * Role: route guard for `#/login` and `#/register`.
 *
 * @returns {boolean} True when the page may render, false when a redirect was triggered.
 */
export function guestOnly() {
  if (isLoggedIn()) {
    // Admins only use the dashboard, so send them there instead of the shop.
    if (getSession().isAdmin) {
      navigate("/admin");
    } else {
      navigate("/");
    }
    return false;
  }
  return true;
}

/**
 * Requires an active logged-in user.
 *
 * Role: route guard for protected pages. Guests are sent to login with the
 * current route saved so they return after logging in. A restored inactive
 * (banned) session is cleared and also sent to login.
 *
 * @returns {boolean} True when the page may render, false when a redirect was triggered.
 */
export function requireAuth() {
  const session = getSession();

  if (session.id === -1) {
    redirectTo(getRout());
    redirectToLogin();
    return false;
  }

  if (session.isActive === false) {
    clearSession();
    document.dispatchEvent(new Event("app:refresh"));
    redirectToLogin();
    return false;
  }

  return true;
}

/**
 * Allows guests and normal users, but sends a logged-in admin to the dashboard.
 *
 * Role: route guard for the public shop routes (`/`, `/products/:id`) because
 * admin accounts cannot open the shop.
 *
 * @returns {boolean} True when the page may render, false when a redirect was triggered.
 */
export function shopOnly() {
  const session = getSession();
  if (session.id !== -1 && session.isAdmin) {
    navigate("/admin");
    return false;
  }
  return true;
}

/**
 * Requires an active logged-in non-admin user.
 *
 * Role: route guard for customer/seller pages (checkout, orders, seller
 * products). Runs `requireAuth` first, then redirects admins to the dashboard.
 *
 * @returns {boolean} True when the page may render, false when a redirect was triggered.
 */
export function requireCustomer() {
  if (!requireAuth()) return false;
  return shopOnly();
}

/**
 * Requires an active admin user.
 *
 * Role: route guard for admin pages. Runs `requireAuth` first, then sends a
 * logged-in non-admin back to the shop with a short toast.
 *
 * @returns {boolean} True when the page may render, false when a redirect was triggered.
 */
export function requireAdmin() {
  if (!requireAuth()) return false;

  const session = getSession();
  if (!session.isAdmin) {
    showToast("You can't open that page.", "danger");
    navigate("/");
    return false;
  }

  return true;
}
