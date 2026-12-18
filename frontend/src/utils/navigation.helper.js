export const navigate = function (path) {
  location.hash = `#${path}`;
};

export const getRout = function () {
  return location.hash.slice(1) || "/";
};
export const getPathName = function () {
  return getRout().split("?")[0] || "/";
};

/**
 * Splits a path into non-empty segments.
 *
 * Role: shared path helper so `/` and `/products/1` compare segment by segment
 * without worrying about leading or trailing slashes.
 *
 * @param {string} path Hash path such as `"/products/1"`.
 * @returns {string[]} Path segments.
 */
export function splitPath(path) {
  const segments = [];
  for (const segment of String(path || "").split("/")) {
    if (segment !== "") segments.push(segment);
  }
  return segments;
}

export const getQuery = function () {
  const query = getRout().split("?")[1] || "";
  return Object.fromEntries(new URLSearchParams(query));
};

/**
 * Saves the path to return to after a successful login.
 *
 * Role: used by guards and guest checkout links before sending the user to
 * the login/register pages.
 *
 * @param {string} path Hash path such as `"/checkout"`.
 * @returns {void}
 */
export const redirectTo = function (path) {
  sessionStorage.setItem("REDIRECT_AFTER_LOGIN", path);
};

/**
 * Removes any saved post-login path without navigating.
 *
 * Role: used when the login should go to a fixed route (admins always go to
 * the dashboard) so an old saved redirect cannot fire on a later login.
 *
 * @returns {void}
 */
export const clearRedirect = function () {
  sessionStorage.removeItem("REDIRECT_AFTER_LOGIN");
};

/**
 * Navigates to the saved post-login path and clears it.
 *
 * Role: one-shot redirect used after successful login. Falls back to the home
 * page when no redirect was stored so it can never navigate to `#undefined`.
 *
 * @returns {void}
 */
export const consumeRedirect = function () {
  const path = sessionStorage.getItem("REDIRECT_AFTER_LOGIN");
  sessionStorage.removeItem("REDIRECT_AFTER_LOGIN");
  const target = path || "/";
  navigate(target);
};

export const redirectToLogin = function () {
  navigate("/login");
};
