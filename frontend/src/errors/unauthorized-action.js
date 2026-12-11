export class UnauthorizedActionError extends Error {
  constructor(message) {
    super(message);
    this.name = "UnauthorizedActionError";
  }
}
