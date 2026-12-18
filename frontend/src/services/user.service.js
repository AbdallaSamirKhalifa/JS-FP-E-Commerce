import * as repo from "../models/api/user.api.js";
import { User } from "../models/entities/User.js";
import * as authHelper from "../utils/auth.helper.js";
import { getUserOrders } from "./order.service.js";
import * as session from "./session.service.js";
import { UnauthorizedError } from "../errors/unauthorized-error.js";
import {
  normalizeId,
  isSameId,
  USER_SELF_EDITABLE,
} from "../utils/validation.helper.js";
import { UnauthorizedActionError } from "../errors/unauthorized-action.js";
import { NotFoundError } from "../errors/not-found-error.js";
import { ValidationError } from "../errors/validation-error.js";

export const getAllUsers = async () => {
  authHelper.authorizeAdmin();

  const users = await repo.getAllUsers();
  return users.map((user) => User.fromPayload(user).toSafeJSON());
};

//Admin | User
export const getUserById = async (userId) => {
  authHelper.authorizeUser();

  try {
    const response = await repo.getUserById(userId);
    return response ? User.fromPayload(response).toSafeJSON() : null;
  } catch (err) {
    if (err["status"] && err["status"] === 404)
      throw new NotFoundError(`User not found`);
    throw err;
  }
};

/**
 * Loads safe user data for a list of ids in one batch request.
 *
 * Role: seller orders buyer-name lookup. Any logged-in user can call it
 * (same permission as `getUserById`); passwords are never returned. Duplicate
 * ids are removed and an empty list returns `[]` without a request.
 *
 * @param {Array<number|string>} [ids=[]] User ids to load.
 * @returns {Promise<Array<Object>>} Safe user JSON objects, in response order.
 */
export const getUsersByIds = async (ids = []) => {
  authHelper.authorizeUser();

  const cleanIds = [];
  ids.forEach((id) => {
    const normalized = normalizeId(id);
    if (!cleanIds.includes(normalized)) cleanIds.push(normalized);
  });

  if (cleanIds.length === 0) return [];

  const users = await repo.getUsersByIds(cleanIds);
  if (!Array.isArray(users)) return [];
  return users.map((user) => User.fromPayload(user).toSafeJSON());
};

export const getUserByEmail = async (email) => {
  const users = await repo.getUserByEmail(email);
  return users[0] ? User.fromPayload(users[0]).toSafeJSON() : null;
};

/**
 * Only Admin can access this method
 * @returns user with the newly updated entry
 */
export const activateUser = async (userId) => {
  authHelper.authorizeAdmin();

  const user = await changeUserActivation(userId, true);
  return User.fromPayload(user).toSafeJSON();
};

/**
 * Only Admin can access this method
 * @returns user with the newly updated entry
 */
export const banUser = async (userId) => {
  authHelper.authorizeAdmin();

  const user = await changeUserActivation(userId, false);
  return User.fromPayload(user).toSafeJSON();
};

/**
 * Only user can access this method
 * @returns User with the newly updated Entries
 * @throws {UnauthorizedActionError} When an admin tries to change their own account.
 */
export const updateUser = async (userId, changes) => {
  authHelper.authorizeUser();

  const isAdmin = session.isAdmin();
  const targetId = normalizeId(userId);

  // Admins manage other accounts only; this keeps them from changing their own role.
  if (isAdmin && isSameId(targetId, session.getLoggedInUserId()))
    throw new UnauthorizedActionError("You cannot change your own account.");

  if (!isAdmin && targetId !== session.getLoggedInUserId())
    throw new UnauthorizedActionError(
      "You are not permitted to perform this action.",
    );

  const allowed = {};
  for (const key in changes)
    if (isAdmin || USER_SELF_EDITABLE.includes(key))
      allowed[key] = changes[key];

  return User.fromPayload(await repo.updateUser(userId, allowed)).toSafeJSON();
};

export const upgradeUserToAdmin = async (userId, changes) => {
  authHelper.authorizeAdmin();

  changes["role"] = "admin";
  const user = await updateUser(userId, changes);
  return User.fromPayload(user).toSafeJSON();
};
/**
 * Logs in an existing active user with mock auth (password is not verified).
 *
 * Role: auth service used by the login controller. Unknown emails and banned
 * accounts throw `UnauthorizedError`; successful login stores the safe session.
 *
 * @param {string} email User email.
 * @param {string} password Entered password (intentionally unused).
 * @returns {Promise<Object>} Safe user JSON for the logged-in user.
 * @throws {UnauthorizedError} When the email is unknown or the account is banned.
 */
export const login = async (email, password) => {
  let user = await getUserByEmail(email);
  if (!user) throw new UnauthorizedError("Email or password is incorrect.");
  user = User.fromPayload(user);
  if (!user.canLogin()) throw new UnauthorizedError("This account is banned.");

  session.setSession(user.toSessionEntity());
  return user.toSafeJSON();
};

/**
 * Registers a new active normal user; duplicate emails are rejected.
 *
 * Role: auth service used by the register controller. Always forces the
 * `user` role and active status, then returns the safe created user.
 *
 * @param {{name: string, email: string, password: string}} user Registration details.
 * @returns {Promise<Object>} Safe JSON of the created user.
 * @throws {ValidationError} When the email is already registered.
 */
export const register = async (user) => {
  const existingUser = await getUserByEmail(user.email);
  if (existingUser) {
    throw new ValidationError("Email is already registered.");
  }

  user["role"] = "user";
  user["isActive"] = true;
  const created = await repo.createUser(user);
  if (!created) throw new Error("User was not created");

  return User.fromPayload(created).toSafeJSON();
};

//Admin only
async function changeUserActivation(userId, isActive) {
  authHelper.authorizeAdmin();

  // Never let an admin ban themselves, or they would be locked out.
  if (isSameId(userId, session.getLoggedInUserId()))
    throw new UnauthorizedActionError(
      "You cannot ban or ban/un-ban your own account.",
    );

  try {
    return await repo.updateUser(userId, { isActive });
  } catch (err) {
    err.message = `${err.message}\nCould not change user activation`;
    throw err;
  }
}

export const getOrderHistory = async () => {
  authHelper.authorizeUser();

  return await getUserOrders(session.getLoggedInUserId());
};
