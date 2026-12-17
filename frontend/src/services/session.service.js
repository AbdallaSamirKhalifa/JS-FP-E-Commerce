import { STORAGE_KEY } from "../config.js";
import { ValidationError } from "../errors/validation-error.js";
import {
  readStorage,
  writeStorage,
  removeStorage,
} from "../utils/storage.helper.js";

const GUEST_SESSION = {
  id: -1,
  name: "",
  email: "",
  role: "",
  isActive: false,
  isAdmin: false,
};

let current = createGuestSession();

/**
 * Creates a fresh guest session object.
 *
 * Role: single source for the guest session shape so clearing/resetting the
 * session always produces the same fields.
 *
 * @returns {{id: number, name: string, email: string, role: string, isActive: boolean, isAdmin: boolean}} Guest session.
 */
function createGuestSession() {
  return { ...GUEST_SESSION };
}

/**
 * Returns the currently logged-in user or throws when nobody is logged in.
 *
 * Role: service-side session accessor used after authorization checks.
 *
 * @returns {{id: number, name: string, email: string, role: string, isActive: boolean, isAdmin: boolean}} Logged-in session.
 * @throws {Error} When there is no logged-in user.
 */
export const getLoggedInUser = () => {
  const session = getSession();
  if (session.id === -1) throw new Error("No logged in user");

  return session;
};

/**
 * Returns the logged-in user's id.
 *
 * Role: shortcut used by order and product services after authorization.
 *
 * @returns {number} Logged-in user id.
 * @throws {Error} When there is no logged-in user.
 */
export const getLoggedInUserId = () => getLoggedInUser().id;

/**
 * Reads the saved session and hydrates the in-memory session copy.
 *
 * Role: single session hydration point. Missing or malformed stored values
 * fall back to a clean guest session instead of throwing.
 *
 * @returns {{id: number, name: string, email: string, role: string, isActive: boolean, isAdmin: boolean}} Active session.
 */
export const getSession = () => {
  const stored = readStorage(STORAGE_KEY, null);
  if (!stored || typeof stored !== "object" || Array.isArray(stored)) {
    current = createGuestSession();
    return current;
  }

  current = { ...createGuestSession(), ...stored };
  return current;
};

/**
 * Tells whether an active user is logged in.
 *
 * Role: guard/shell check used by navigation and services. Stored inactive
 * (banned) sessions are treated as logged out until a guard clears them.
 *
 * @returns {boolean} True when a non-guest, active session is stored.
 */
export const isLoggedIn = () => {
  const session = getSession();
  return session.id !== -1 && session.isActive !== false;
};

/**
 * Tells whether the logged-in user has the admin role.
 *
 * Role: permission check used by guards and service authorization.
 *
 * @returns {boolean} True for a logged-in admin, false otherwise.
 */
export const isAdmin = () => {
  const session = getSession();
  return session.id !== -1 && Boolean(session.isAdmin);
};

/**
 * Saves a safe user payload as the active session.
 *
 * Role: called by `user.service.login`; rejects payloads that still contain a
 * password and mirrors the safe session to localStorage.
 *
 * @param {Object} user Safe user/session payload.
 * @returns {void}
 * @throws {ValidationError} When the payload is invalid or contains a password.
 */
export const setSession = (user) => {
  if (!user || typeof user !== "object" || Array.isArray(user)) {
    throw new ValidationError("User session is invalid.");
  }
  if ("password" in user) {
    throw new ValidationError("User should not contain password");
  }

  current = { ...createGuestSession(), ...user };
  writeStorage(STORAGE_KEY, current);
};

/**
 * Clears the stored session and resets memory to the clean guest state.
 *
 * Role: called on logout and when a stale banned session is rejected.
 *
 * @returns {void}
 */
export const clearSession = () => {
  removeStorage(STORAGE_KEY);
  current = createGuestSession();
};
