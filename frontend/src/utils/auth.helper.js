import * as session from "../services/session.service.js";
import { UnauthorizedActionError } from "../errors/unauthorized-action.js";

export const authorizeAdmin = () => {
  if (!session.isAdmin())
    throw new UnauthorizedActionError(
      "You are not permitted to perform this action",
    );
};

export const authorizeSeller = () => {
  if (!session.isLoggedIn())
    throw new UnauthorizedActionError(
      "You are not permitted to perform this action",
    );
};

export const authorizeUser = () => {
  if (!session.isLoggedIn())
    throw new UnauthorizedActionError(
      "You are not permitted to perform this action",
    );
};
