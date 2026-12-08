import { STORAGE_KEY } from "../config";
import ValidationError from "../errors/validation-error";

const current = {
  id: -1,
  name: "",
  email: "",
  role: "",
  isActive: false,
  isAdmin: false,
};
export const getSession = () => {
  current = { ...readStorage() };
  return current;
};
export const isLoggedIn = () => current && current.id != -1;
export const isAdmin = () => current && current.isAdmin;
export const setSession = (user) => {
  if (user.password)
    throw new ValidationError("User should not contain password");
  writeToStorage(user);
  current = { ...user };
};
export const clearSession = () => {
  localStorage.clear();
  current = null;
  current.id = -1;
};
function readStorage() {
  let value = localStorage.getItem(STORAGE_KEY);
  if (!value) return null;
  return JSON.parse(value);
}
function writeToStorage(user) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(user));
}
