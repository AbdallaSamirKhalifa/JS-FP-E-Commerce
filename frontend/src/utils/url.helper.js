export const getParameterString = (params = {}) =>
  new URLSearchParams(params).toString();
