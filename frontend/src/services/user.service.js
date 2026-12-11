import * as repo from "../models/api/user.api.js";
import { User } from "../models/entities/User.js";
import * as authHelper from "../utils/auth.helper.js";
import { getUserOrders } from "./order.service.js";
import * as session from "./session.service.js";
import { UnauthorizedError } from "../errors/unauthorized-error.js";
import { normalizeId, USER_SELF_EDITABLE } from "../utils/validation.helper.js";
import { UnauthorizedActionError } from "../errors/unauthorized-action.js";
import { NotFoundError } from "../errors/not-found-error.js";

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
 */
export const updateUser = async (userId, changes) => {
  authHelper.authorizeUser();

  const isAdmin = session.isAdmin();

  if (!isAdmin && normalizeId(userId) !== session.getLoggedInUserId())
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
//password is not used (intended action)
export const login = async (email, password) => {
  let user = await getUserByEmail(email);
  if (!user)
    throw new UnauthorizedError("User is not authenticated (Not found)");
  user = User.fromPayload(user);
  if (!user.canLogin()) throw new UnauthorizedError("This account is banned!");

  session.setSession(user.toSessionEntity());
  return user.toSafeJSON();
};

export const register = async (user) => {
  user["role"] = "user";
  user["isActive"] = true;
  const created = await repo.createUser(user);
  if (!created) throw new Error("User was not created");

  return User.fromPayload(created).toSafeJSON();
};

//Admin only
async function changeUserActivation(userId, isActive) {
  authHelper.authorizeAdmin();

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
