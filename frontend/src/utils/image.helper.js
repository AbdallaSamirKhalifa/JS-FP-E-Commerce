import { ValidationError } from "../errors/validation-error.js";
import { IMAGE_RE } from "./validation.helper.js";

export const IMAGE_ACCEPT =
  "image/png,image/jpeg,image/gif,image/webp,image/svg+xml";
export const MAX_IMAGE_SIZE_BYTES = 2 * 1024 * 1024;

const ALLOWED_IMAGE_TYPES = [
  "image/png",
  "image/jpeg",
  "image/gif",
  "image/webp",
  "image/svg+xml",
];

/**
 * Validates a chosen image file and converts it into a Base64 data URL.
 *
 * Role: seller product form image input helper. Only accepts PNG, JPG, GIF,
 * WEBP, or SVG files up to 2 MB; errors are `ValidationError` so the form can
 * show them inline. There is no remote URL option.
 *
 * @param {File} file File chosen from an `<input type="file">`.
 * @returns {Promise<string>} Base64 image data URL.
 * @throws {ValidationError} When the file is missing, has an unsupported type, is too large, or cannot be read.
 */
export async function readImageFile(file) {
  if (!file) {
    throw new ValidationError("Choose an image file.");
  }

  if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
    throw new ValidationError(
      "Image must be a PNG, JPG, GIF, WEBP, or SVG file.",
    );
  }

  if (file.size > MAX_IMAGE_SIZE_BYTES) {
    throw new ValidationError("Image must be 2 MB or smaller.");
  }

  return await new Promise(function (resolve, reject) {
    const reader = new FileReader();

    reader.onload = function () {
      const dataUrl = typeof reader.result === "string" ? reader.result : "";
      if (!IMAGE_RE.test(dataUrl)) {
        reject(
          new ValidationError(
            "Image must be a PNG, JPG, GIF, WEBP, or SVG file.",
          ),
        );
        return;
      }
      resolve(dataUrl);
    };

    reader.onerror = function () {
      reject(new ValidationError("Could not read the image file."));
    };

    reader.readAsDataURL(file);
  });
}
