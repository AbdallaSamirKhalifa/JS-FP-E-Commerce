/**
 * Reads a JSON value from localStorage.
 *
 * Role: safe wrapper used by the cart and the session so callers get a
 * fallback value instead of an exception when data is missing or corrupted.
 *
 * @param {string} key localStorage key to read.
 * @param {*} [fallback=null] Value returned when the key is missing or invalid.
 * @returns {*} Parsed value, or the fallback.
 */
export function readStorage(key, fallback = null) {
  try {
    const raw = localStorage.getItem(key);
    if (raw === null) return fallback;

    const parsed = JSON.parse(raw);
    if (parsed === null || parsed === undefined) return fallback;
    return parsed;
  } catch (error) {
    console.warn(`Could not read "${key}" from localStorage.`, error);
    return fallback;
  }
}

/**
 * Saves a value to localStorage as JSON.
 *
 * Role: safe wrapper used by the cart and the session; returns a boolean so
 * callers can react when the browser refuses to store data.
 *
 * @param {string} key localStorage key to write.
 * @param {*} value Value to serialize as JSON.
 * @returns {boolean} True when the value was saved, false otherwise.
 */
export function writeStorage(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch (error) {
    console.warn(`Could not write "${key}" to localStorage.`, error);
    return false;
  }
}

/**
 * Removes a key from localStorage.
 *
 * Role: safe wrapper used when clearing the cart or the session.
 *
 * @param {string} key localStorage key to remove.
 * @returns {boolean} True when the key was removed, false otherwise.
 */
export function removeStorage(key) {
  try {
    localStorage.removeItem(key);
    return true;
  } catch (error) {
    console.warn(`Could not remove "${key}" from localStorage.`, error);
    return false;
  }
}
