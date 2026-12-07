import ApiError from "./api-error.js";

export default class NotFoundError extends ApiError {
  constructor(message = "Not Found") {
    super(message, 404);
    this.name = "NotFoundError";
  }
}
