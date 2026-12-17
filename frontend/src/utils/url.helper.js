/**
 * Builds a URL query string from a params object.
 *
 * Role: shared query builder for API calls and hash links. Array values are
 * appended once per entry so repeated keys work (e.g. `id=1&id=2`, which
 * json-server uses to match any of those ids). Empty values are skipped.
 *
 * @param {Object.<string, *>} [params={}] Query params to encode.
 * @returns {string} Encoded query string without the leading `?`.
 */
export const getParameterString = (params = {}) => {
  const search = new URLSearchParams();

  Object.entries(params).forEach(([key, value]) => {
    if (Array.isArray(value)) {
      value.forEach((entry) => {
        if (entry !== undefined && entry !== null && entry !== "")
          search.append(key, entry);
      });
      return;
    }

    if (value !== undefined && value !== null && value !== "") {
      search.set(key, value);
    }
  });

  return search.toString();
};
