import { CATEGORIES } from "../../config.js";
import { escapeHTML } from "../../utils/dom.helper.js";
import { IMAGE_ACCEPT } from "../../utils/image.helper.js";
import { buttonTemplate } from "./button.component.js";
import { dialogTemplate } from "./dialog.component.js";
import { formFieldTemplate } from "./form-field.component.js";
import { formMessageTemplate } from "./form-message.component.js";
import { productThumbTemplate } from "./product-thumb.component.js";

/**
 * Converts a stored form value into an input string.
 *
 * Role: internal helper so `0` stock values still render as `"0"` instead of
 * disappearing from the reused form field component.
 *
 * @param {string|number|null|undefined} value Value to display in a control.
 * @returns {string} Safe string value for the input.
 */
function toInputValue(value) {
  if (value === undefined || value === null) return "";
  return String(value);
}

/**
 * Renders the add/edit product form body.
 *
 * Role: pure form builder used inside `productFormDialogTemplate`. The
 * controller re-renders this body into the open dialog when validation,
 * image, saving, or request errors change, so entered text and the current
 * image preview are kept without closing the modal. Values are rendered as
 * strings; all dynamic values are escaped by the shared field components.
 *
 * @param {Object} [options]
 * @param {{title?: string, description?: string, category?: string, price?: string, stock?: string}} [options.values={}] Current field values.
 * @param {Object.<string, string>} [options.errors={}] Field errors keyed by field name.
 * @param {string} [options.message=""] Form-level message text.
 * @param {"danger"|"success"|"info"} [options.messageTone="danger"] Form-level message tone.
 * @param {string} [options.image=""] Current image preview data URL.
 * @param {boolean} [options.isEdit=false] True for edit mode; false for create mode.
 * @param {boolean} [options.isSaving=false] True while a save request is in flight.
 * @returns {string} Product form HTML string.
 */
export function productFormBodyTemplate({
  values = {},
  errors = {},
  message = "",
  messageTone = "danger",
  image = "",
  isEdit = false,
  isSaving = false,
} = {}) {
  const categoryOptions = [{ value: "", label: "Select a category" }].concat(
    CATEGORIES,
  );
  let saveLabel = "Add product";
  if (isSaving) {
    saveLabel = "Saving…";
  } else if (isEdit) {
    saveLabel = "Save changes";
  }
  const imageHint = isEdit
    ? "Choose a new file to replace the current image. PNG, JPG, GIF, WEBP, or SVG up to 2 MB."
    : "PNG, JPG, GIF, WEBP, or SVG up to 2 MB.";

  return `<form data-product-form novalidate class="space-y-4">
      ${formMessageTemplate({ message: message, tone: messageTone })}

      ${formFieldTemplate({
        id: "product-title",
        name: "title",
        label: "Title",
        type: "text",
        value: toInputValue(values.title),
        placeholder: "e.g. Smart Watch",
        required: true,
        error: errors.title || "",
      })}

      ${formFieldTemplate({
        id: "product-description",
        name: "description",
        label: "Description",
        type: "textarea",
        value: toInputValue(values.description),
        placeholder: "Describe what makes this product useful.",
        rows: 3,
        required: true,
        error: errors.description || "",
      })}

      ${formFieldTemplate({
        id: "product-category",
        name: "category",
        label: "Category",
        value: toInputValue(values.category),
        options: categoryOptions,
        required: true,
        error: errors.category || "",
      })}

      <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
        ${formFieldTemplate({
          id: "product-price",
          name: "price",
          label: "Price (USD)",
          type: "number",
          value: toInputValue(values.price),
          placeholder: "0.00",
          min: 0.01,
          step: 0.01,
          required: true,
          error: errors.price || "",
        })}

        ${formFieldTemplate({
          id: "product-stock",
          name: "stock",
          label: "Stock",
          type: "number",
          value: toInputValue(values.stock),
          placeholder: "0",
          step: 1,
          required: true,
          error: errors.stock || "",
        })}
      </div>

      ${formFieldTemplate({
        id: "product-image",
        name: "image",
        label: "Product image",
        type: "file",
        accept: IMAGE_ACCEPT,
        hint: imageHint,
        required: !isEdit,
        error: errors.image || "",
      })}

      <div data-product-preview class="max-w-xs">
        ${productThumbTemplate({
          src: image,
          alt: "Product image preview",
          size: "md",
          styling: "rounded-lg",
        })}
      </div>

      ${
        isEdit
          ? ""
          : formMessageTemplate({
              message:
                "New products stay pending until an admin approves them.",
              tone: "info",
            })
      }

      <div class="mt-6 flex flex-wrap justify-end gap-3">
        ${buttonTemplate(
          "close-dialog",
          "Cancel",
          "inline-flex h-10 items-center justify-center rounded-lg border border-gray-300 bg-white px-4 text-sm font-semibold text-gray-700 transition-colors hover:bg-gray-50",
        )}
        ${buttonTemplate(
          null,
          escapeHTML(saveLabel),
          "inline-flex h-10 items-center justify-center rounded-lg bg-blue-600 px-4 text-sm font-semibold text-white transition-colors hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-gray-300",
          "",
          "submit",
          isSaving,
        )}
      </div>
    </form>`;
}

/**
 * Renders the native product form dialog shell with its form body slot.
 *
 * Role: shared add/edit product modal for the seller area (also reusable by
 * admin screens). The controller mounts this in `#dialog-root` and opens it
 * with `utils/dialog.helper.js`; later updates replace only
 * `[data-product-form-body]` so the open dialog and focus lifecycle stay intact.
 *
 * @param {Object} [options] Same options as `productFormBodyTemplate`.
 * @returns {string} Dialog HTML string.
 */
export function productFormDialogTemplate(options = {}) {
  const isEdit = options.isEdit === true;

  return dialogTemplate({
    id: "app-dialog",
    title: isEdit ? "Edit product" : "Add product",
    bodyHtml: `<div data-product-form-body>${productFormBodyTemplate(options)}</div>`,
    size: "max-w-lg",
  });
}
