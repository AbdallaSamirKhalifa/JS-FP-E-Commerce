/**
 * Renders a minus / number input / plus quantity control.
 *
 * Role: shared quantity picker used by the product detail page and later by
 * cart/checkout rows. Buttons use generic `data-action` names handled once by
 * a delegated listener, and the input is the single source of the value.
 *
 * @param {Object} [options]
 * @param {number} [options.value=1] Initial quantity.
 * @param {number} [options.min=1] Smallest allowed quantity.
 * @param {number} [options.max=1] Largest allowed quantity (usually product stock).
 * @param {boolean} [options.disabled=false] Disables every control in the stepper.
 * @param {string} [options.styling=""] Extra trusted layout classes.
 * @returns {string} Quantity stepper HTML string.
 */
export function quantityStepperTemplate({
  value = 1,
  min = 1,
  max = 1,
  disabled = false,
  styling = "",
} = {}) {
  const safeMin = Math.max(1, min);
  let safeMax = Math.max(1, max);
  if (safeMax < safeMin) safeMax = safeMin;

  let current = Number.parseInt(value, 10);
  if (!Number.isInteger(current)) current = safeMin;
  if (current < safeMin) current = safeMin;
  if (current > safeMax) current = safeMax;

  const isDisabled = Boolean(disabled);
  const minusDisabled = isDisabled || current <= safeMin;
  const plusDisabled = isDisabled || current >= safeMax;

  const minusDisabledAttr = minusDisabled ? " disabled" : "";
  const plusDisabledAttr = plusDisabled ? " disabled" : "";
  const inputDisabledAttr = isDisabled ? " disabled" : "";

  const buttonClass =
    "cursor-pointer px-3 py-2 text-gray-700 transition-colors hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40";

  return `<div class="inline-flex w-fit shrink-0 items-center rounded-lg border border-gray-300 bg-white ${styling}" data-quantity-stepper data-min="${safeMin}" data-max="${safeMax}">
      <button type="button" data-action="decrease-quantity" aria-label="Decrease quantity" class="${buttonClass}"${minusDisabledAttr}>
        <i class="fa-solid fa-minus text-xs" aria-hidden="true"></i>
      </button>

      <input type="number"
             data-quantity-input
             value="${current}"
             min="${safeMin}"
             max="${safeMax}"
             aria-label="Quantity"
             class="w-14 border-x border-gray-200 bg-transparent py-2 text-center text-sm font-semibold text-gray-900 focus:outline-none disabled:cursor-not-allowed disabled:opacity-60"
             ${inputDisabledAttr} />

      <button type="button" data-action="increase-quantity" aria-label="Increase quantity" class="${buttonClass}"${plusDisabledAttr}>
        <i class="fa-solid fa-plus text-xs" aria-hidden="true"></i>
      </button>
    </div>`;
}
