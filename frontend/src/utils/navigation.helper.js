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

export const redirectTo = function (path) {
  sessionStorage.setItem("REDIRECT_AFTER_LOGIN", path);
};

export const consumeRedirect = function () {
  const path = sessionStorage.getItem("REDIRECT_AFTER_LOGIN");
  sessionStorage.removeItem("REDIRECT_AFTER_LOGIN");
  navigate(path);
};

export const redirectToLogin = function () {
  navigate("/login");
};
