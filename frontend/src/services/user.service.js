import * as repo from "../models/api/user.api.js";
import { User } from "../models/entities/User.js";

export const getAllUsers = async () => {
  const users = await repo.getAllUsers();
  return users.map((user) => User.fromPayload(user));
};

export const getUserById = async (userId) => {
  const response = await repo.getUserById(userId);

  return response ? User.fromPayload(response) : response;
};

export const getUserByEmail = async (email) => {
  const users = await repo.getUserByEmail(email);
  return users[0] ? User.fromPayload(users[0]) : null;
};

export const activateUser = async (userId) =>
  await changeUserActivation(userId, true);

export const deActivateUser = async (userId) =>
  await changeUserActivation(userId, false);

async function changeUserActivation(userId, isActive) {
  return await repo.updateUser(userId, { isActive });
}
