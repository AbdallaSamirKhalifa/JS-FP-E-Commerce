import { normalizeId, EMAIL_RE } from "../../utils/validation.helper.js";
import {ValidationError} from "../../errors/validation-error.js";
export class User {
  #id;

  /**
   * The constructor throws an error in case any parameter does not match the required type.
   * @param {Object} param0
   * @param {number|null} [param0.id=null]
   * @param {string} param0.name
   * @param {string} param0.email
   * @param {string} param0.password
   * @param {string} param0.role
   * @param {boolean} param0.isActive
   */
  constructor({
    id = null,
    name = null,
    email = null,
    password = null,
    role = null,
    isActive = true,
  } = {}) {
    this.#id = id === null ? null : normalizeId(id);
    this.name = name;
    this.email = email;
    this.password = password;
    this.role = role;
    this.isActive = isActive;
    this.validate();
  }

  get id() {
    return this.#id;
  }

  set id(userId) {
    this.#id = userId === null ? null : normalizeId(userId);
  }

  isAdmin() {
    return this.role === "admin";
  }

  canLogin() {
    return this.isActive;
  }

  validate() {
    if (typeof this.name !== "string" || this.name.trim() === "")
      throw new ValidationError("Name is required.");

    if (typeof this.email !== "string" || !EMAIL_RE.test(this.email))
      throw new ValidationError("A valid email is required.");

    if (this.password !== null && this.password !== undefined)
      if (typeof this.password !== "string" || this.password.length < 6)
        throw new ValidationError("Password must be at least 6 characters.");

    if (this.role !== "user" && this.role !== "admin")
      throw new ValidationError('Role must be "user" or "admin".');

    if (typeof this.isActive !== "boolean")
      throw new ValidationError("Account status must be true or false.");
  }

  toSafeJSON() {
    return {
      id: this.#id,
      name: this.name,
      email: this.email,
      role: this.role,
      isActive: this.isActive,
      isAdmin: this.isAdmin(),
    };
  }

  toSessionEntity() {
    return { ...this.toSafeJSON() };
  }

  static fromPayload(payload) {
    return new User(payload);
  }
}
