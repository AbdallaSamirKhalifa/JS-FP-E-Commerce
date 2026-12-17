import { STORAGE_KEY } from "../config.js";
import { ValidationError } from "../errors/validation-error.js";
import {
  readStorage,
  writeStorage,
  removeStorage,
} from "../utils/storage.helper.js";

let current = {
  id: 1,
  name: "Abdullah",
  email: "abdullah@example.com",
  role: "user",
  isActive: true,
  isAdmin: false,
};
export const getLoggedInUser = () => {
  if (!current || current.id === -1) throw new Error("No logged in user");

  return current;
};
export const getLoggedInUserId = () => current.id;
export const getSession = () => {
  const temp = readStorage(STORAGE_KEY, null);
  if (!temp) return current;
  current = { ...temp };
  return current;
};
export const isLoggedIn = () => current && current.id !== -1;
export const isAdmin = () => current && current.id !== -1 && current.isAdmin;
export const setSession = (user) => {
  if (user.password)
    throw new ValidationError("User should not contain password");
  writeStorage(STORAGE_KEY, user);
  current = { ...user };
};
export const clearSession = () => {
  removeStorage(STORAGE_KEY);
  current.id = -1;
};
