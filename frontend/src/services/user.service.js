import * as repo from "../models/api/user.api.js";
import { User } from "../models/entities/User.js";

//Admin only
export const getAllUsers = async () => {
  const users = await repo.getAllUsers();
  return users.map((user) => User.fromPayload(user));
};

//Admin | User
export const getUserById = async (userId) => {
  const response = await repo.getUserById(userId);

  return response ? User.fromPayload(response) : response;
};

export const getUserByEmail = async (email) => {
  const users = await repo.getUserByEmail(email);
  return users[0] ? User.fromPayload(users[0]) : null;
};

/**
 * Only Admin can access this method
 * @returns user with the newly updated entry
 */
export const activateUser = async (userId) => {
  const user = await changeUserActivation(userId, true);
  return User.fromPayload(user);
};

/**
 * Only Admin can access this method
 * @returns user with the newly updated entry
 */
export const deActivateUser = async (userId) => {
  const user = await changeUserActivation(userId, false);
  return User.fromPayload(user);
};

/**
 * Only user can access this method
 * @returns User with the newly updated Entries
 */
export const updateUser = async (userId, changes) => {
  try {
    const user = await repo.updateUser(userId, changes);
    return User.fromPayload(user);
  } catch (err) {
    err.message = `${err.message}\nCould not update the user.`;
  }
};

export const login = async (email, password) => {
  const user = await getUserByEmail(email);
  if (!user)
    throw new UnauthorizedError("User is not authenticated (Not found)");

  return User.fromPayload(user);
};

export const register = async (user) => {
  const created = await repo.createUser(user);
  if (!created) throw new Error("User was not created");

  return created;
};

//Admin only
async function changeUserActivation(userId, isActive) {
  try {
    return await repo.updateUser(userId, { isActive });
  } catch (err) {
    err.message = `${err.message}\nCould not change user activation`;
    throw err;
  }
}
