export const navigate = function (path) {
  location.hash = `#${path}`;
};

export const getRout = function () {
  return location.hash.slice(1) || "/";
};
export const getPathName = function () {
  return getRout().split("?")[0] || "/";
};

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
