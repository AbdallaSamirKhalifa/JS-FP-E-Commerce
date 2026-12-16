import { escapeHTML } from "../../utils/dom.helper.js";

const CONTROL_BASE =
  "w-full rounded-lg border border-gray-300 bg-white text-sm text-gray-900 placeholder:text-gray-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100";
const INPUT_CLASS = `h-11 px-3 ${CONTROL_BASE}`;
const SELECT_CLASS = `h-11 px-3 ${CONTROL_BASE}`;
const TEXTAREA_CLASS = `px-3 py-2 ${CONTROL_BASE}`;
const FILE_CLASS =
  "block w-full rounded-lg border border-gray-300 bg-white p-2 text-sm text-gray-600 file:mr-3 file:rounded-lg file:border-0 file:bg-blue-50 file:px-3 file:py-2 file:text-sm file:font-semibold file:text-blue-600 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100";

/**
 * Turns an attributes object into an HTML attribute string.
 *
 * Role: internal helper for `formFieldTemplate`.
 *
 * @param {Object.<string, string|number|boolean|null|undefined>} attributes Attributes to render.
 * @returns {string} Space-separated HTML attributes.
 */
function renderAttributes(attributes) {
  return Object.entries(attributes)
    .filter(([, value]) => Boolean(value))
    .map(([name, value]) =>
      value === true ? name : `${name}="${escapeHTML(value)}"`,
    )
    .join(" ");
}
/**
 * Renders a labeled form control with optional hint and error text.
 *
 * Role: shared field builder for auth, seller, checkout, and catalog forms.
 * Passing an `options` array renders a `<select>`; `type: "textarea"` renders a
 * textarea; any other type renders an `<input>`.
 *
 * @param {Object} options
 * @param {string} options.id Unique field id.
 * @param {string} [options.name=options.id] Form field name.
 * @param {string} [options.label=""] Visible label text.
 * @param {string} [options.type="text"] Input type, or `"textarea"` for a textarea.
 * @param {string|number} [options.value=""] Current value.
 * @param {string} [options.placeholder=""] Placeholder text (inputs/textarea).
 * @param {Array<{value: string, label: string}|string>|null} [options.options=null] Option list; when an array, renders a select.
 * @param {string} [options.hint=""] Small helper text under the control.
 * @param {string} [options.error=""] Error text under the control.
 * @param {boolean} [options.required=false] Marks the control required.
 * @param {boolean} [options.disabled=false] Disables the control.
 * @param {string} [options.styling=""] Extra trusted classes for the wrapper.
 * @param {number} [options.rows=4] Textarea rows.
 * @param {number|null} [options.min=null] Minimum value for number/date inputs.
 * @param {number|null} [options.max=null] Maximum value for number/date inputs.
 * @param {number|null} [options.step=null] Step value for number inputs.
 * @param {string} [options.accept=""] Accepted file types for file inputs.
 * @param {string} [options.autocomplete=""] Autocomplete hint.
 * @returns {string} Field HTML string.
 */
export function formFieldTemplate({
  id,
  name = id,
  label = "",
  type = "text",
  value = "",
  placeholder = "",
  options = null,
  hint = "",
  error = "",
  required = false,
  disabled = false,
  styling = "",
  rows = 4,
  min = null,
  max = null,
  step = null,
  accept = "",
  autocomplete = "",
} = {}) {
  const hintId = `${id}-hint`;
  const errorId = `${id}-error`;
  const describedBy = [hint ? hintId : "", error ? errorId : ""]
    .filter(Boolean)
    .join(" ");

  const common = {
    id,
    name,
    required,
    disabled,
    "aria-describedby": describedBy,
    "aria-invalid": error ? "true" : false,
  };

  let control = "";

  if (Array.isArray(options)) {
    const optionHtml = options
      .map((option) => {
        const item =
          typeof option === "string"
            ? { value: option, label: option }
            : option;
        const selected =
          String(item.value) === String(value) ? " selected" : "";
        return `<option value="${escapeHTML(item.value)}"${selected}>${escapeHTML(item.label)}</option>`;
      })
      .join("");

    control = `<select ${renderAttributes({ ...common, class: SELECT_CLASS })}>${optionHtml}</select>`;
  } else if (type === "textarea") {
    control = `<textarea ${renderAttributes({
      ...common,
      class: TEXTAREA_CLASS,
      rows,
      placeholder,
    })}>${escapeHTML(value)}</textarea>`;
  } else {
    const inputAttributes = {
      ...common,
      type,
      class: type === "file" ? FILE_CLASS : INPUT_CLASS,
      placeholder,
      value: type === "file" ? false : value,
      min,
      max,
      step,
      accept,
      autocomplete,
    };
    control = `<input ${renderAttributes(inputAttributes)} />`;
  }

  return `<div class="${styling}">
      <label for="${escapeHTML(id)}" class="mb-1.5 block text-sm font-medium text-gray-700">
        ${escapeHTML(label)}
      </label>

      ${control}

      ${
        hint
          ? `<p id="${escapeHTML(hintId)}" class="mt-1.5 text-xs text-gray-500">${escapeHTML(hint)}</p>`
          : ""
      }
      ${
        error
          ? `<p id="${escapeHTML(errorId)}" class="mt-1.5 text-xs text-red-600">${escapeHTML(error)}</p>`
          : ""
      }
    </div>`;
}
