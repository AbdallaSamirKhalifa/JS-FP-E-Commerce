import { CATEGORIES } from "../config.js";
import { ApiError } from "../errors/api-error.js";
import { NotFoundError } from "../errors/not-found-error.js";
import { UnauthorizedActionError } from "../errors/unauthorized-action.js";
import { ValidationError } from "../errors/validation-error.js";
import {
  createProduct,
  deleteProduct,
  searchOwnProducts,
  updateProduct,
} from "../services/product.service.js";
import { $, on } from "../utils/dom.helper.js";
import { closeDialog, openDialog } from "../utils/dialog.helper.js";
import { readImageFile } from "../utils/image.helper.js";
import { getPathName, navigate } from "../utils/navigation.helper.js";
import { showToast } from "../utils/toast.helper.js";
import { normalizeId } from "../utils/validation.helper.js";
import { confirmDialogTemplate } from "../views/components/confirm-dialog.component.js";
import {
  productFormBodyTemplate,
  productFormDialogTemplate,
} from "../views/components/product-form-dialog.component.js";
import { sellerProductsTemplate } from "../views/pages/seller-products.view.js";

let currentProducts = [];
let latestRequest = 0;
let formState = null;
let pendingDeleteProduct = null;
let isDeleting = false;

/**
 * Returns an empty set of product form values.
 *
 * Role: internal initial state for the create dialog; values stay strings so
 * the shared form fields can render them unchanged.
 *
 * @returns {{title: string, description: string, category: string, price: string, stock: string}} Empty form values.
 */
function emptyProductValues() {
  return { title: "", description: "", category: "", price: "", stock: "" };
}

/**
 * Converts a product entity into string form values for the edit dialog.
 *
 * Role: internal prefill helper for Edit product.
 *
 * @param {Object} product Product entity from the seller's own list.
 * @returns {{title: string, description: string, category: string, price: string, stock: string}} Prefilled string values.
 */
function valuesFromProduct(product) {
  return {
    title: product.title,
    description: product.description,
    category: product.category,
    price: String(product.price),
    stock: String(product.stock),
  };
}

/**
 * Reads the current product form controls into trimmed string values.
 *
 * Role: internal helper used before validation and before re-rendering the
 * form body on image/save updates so typed values are never lost.
 *
 * @param {HTMLFormElement} form Product form element.
 * @returns {{title: string, description: string, category: string, price: string, stock: string}} Current form values.
 */
function readProductForm(form) {
  return {
    title: form.elements.title ? form.elements.title.value.trim() : "",
    description: form.elements.description
      ? form.elements.description.value.trim()
      : "",
    category: form.elements.category ? form.elements.category.value : "",
    price: form.elements.price ? form.elements.price.value.trim() : "",
    stock: form.elements.stock ? form.elements.stock.value.trim() : "",
  };
}

/**
 * Validates product form values and returns field errors keyed by field name.
 *
 * Role: internal client-side validation for the add/edit dialog. Mirrors the
 * Product entity rules so mistakes show inline before any request is sent.
 *
 * @param {{title: string, description: string, category: string, price: string, stock: string}} values Entered values.
 * @param {string} image Current image data URL.
 * @returns {Object.<string, string>} Field errors; empty when valid.
 */
function validateProductValues(values, image) {
  const errors = {};

  if (!values.title) errors.title = "Title is required.";
  if (!values.description) errors.description = "Description is required.";

  let validCategory = false;
  for (const category of CATEGORIES) {
    if (category.value === values.category) validCategory = true;
  }
  if (!values.category) {
    errors.category = "Category is required.";
  } else if (!validCategory) {
    errors.category = "Choose a valid category.";
  }

  if (!values.price) {
    errors.price = "Price is required.";
  } else {
    const price = Number(values.price);
    if (!Number.isFinite(price) || price <= 0) {
      errors.price = "Price must be greater than 0.";
    }
  }

  if (!values.stock) {
    errors.stock = "Stock is required.";
  } else {
    const stock = Number(values.stock);
    if (!Number.isInteger(stock) || stock < 0) {
      errors.stock = "Stock must be a whole number, 0 or more.";
    }
  }

  if (!image) errors.image = "Product image is required.";

  return errors;
}

/**
 * Builds the editable product payload sent to create/update services.
 *
 * Role: internal payload builder; only editable fields are sent. `sellerId`,
 * `status`, and `isDeleted` are owned by the product service/entity.
 *
 * @param {{title: string, description: string, category: string, price: string, stock: string}} values Validated values.
 * @param {string} image Product image data URL.
 * @returns {{title: string, description: string, category: string, price: number, stock: number, image: string}} Clean payload.
 */
function buildProductPayload(values, image) {
  return {
    title: values.title,
    description: values.description,
    category: values.category,
    price: Number(values.price),
    stock: Number(values.stock),
    image: image,
  };
}

/**
 * Converts service/form errors into readable messages.
 *
 * Role: internal error mapper shared by load, save, and delete flows.
 *
 * @param {Error} error Thrown error.
 * @param {string} fallback Generic message used for unexpected errors.
 * @returns {string} User-facing message.
 */
function getErrorMessage(error, fallback) {
  if (error instanceof ApiError) {
    return "Check that the API is running on http://localhost:3000 and try again.";
  }
  if (
    error instanceof ValidationError ||
    error instanceof NotFoundError ||
    error instanceof UnauthorizedActionError
  ) {
    return error.message || fallback;
  }
  return fallback;
}

/**
 * Paints the seller products page in ready, loading, or error state.
 *
 * Role: internal single render entry for `#/seller/products`. The view keeps
 * the header visible in every state.
 *
 * @param {Object} [state={}]
 * @param {boolean} [state.isLoading=false] Show loading state.
 * @param {string} [state.errorMessage=""] Show error card when non-empty.
 * @returns {void}
 */
function renderSellerProducts({ isLoading = false, errorMessage = "" } = {}) {
  const outlet = $("#app");
  if (!outlet) return;

  outlet.innerHTML = sellerProductsTemplate({
    products: currentProducts,
    isLoading: isLoading,
    errorMessage: errorMessage,
  });
}

/**
 * Loads the logged-in seller's own products and renders loading, list, or error.
 *
 * Role: central loader for `#/seller/products`. Includes soft-deleted own
 * products because the seller list marks them with a Deleted badge. Ignores
 * stale responses using a request counter and path check.
 *
 * @returns {Promise<void>}
 */
async function loadSellerProducts() {
  const outlet = $("#app");
  if (!outlet) return;

  const requestId = ++latestRequest;
  renderSellerProducts({ isLoading: true });

  try {
    const products = await searchOwnProducts({});
    if (requestId !== latestRequest || getPathName() !== "/seller/products")
      return;

    currentProducts = Array.isArray(products) ? products : [];
    renderSellerProducts();
  } catch (error) {
    if (requestId !== latestRequest || getPathName() !== "/seller/products")
      return;

    renderSellerProducts({
      errorMessage: getErrorMessage(
        error,
        "Something went wrong while loading your products. Please try again.",
      ),
    });
  }
}

/**
 * Updates the open product dialog form body from the current form state.
 *
 * Role: internal partial renderer. Replaces only `[data-product-form-body]`
 * so the native dialog stays open and keeps its opener/focus lifecycle.
 *
 * @returns {void}
 */
function updateProductDialog() {
  if (!formState) return;

  const body = $("[data-product-form-body]");
  if (!body) return;

  body.innerHTML = productFormBodyTemplate({
    values: formState.values,
    errors: formState.errors,
    message: formState.message,
    messageTone: formState.messageTone,
    image: formState.image,
    isEdit: formState.product !== null,
    isSaving: formState.isSaving,
  });
}

/**
 * Opens the add/edit product dialog, prefilled when editing.
 *
 * Role: internal dialog opener for Add product and Edit actions. Resets the
 * single form state, mounts dialog HTML in `#dialog-root`, and opens it with
 * `openDialog` so Escape/focus restoration work natively.
 *
 * @param {Object|null} [product=null] Own product entity to edit, or null to create.
 * @returns {void}
 */
function openProductDialog(product = null) {
  const dialogRoot = $("#dialog-root");
  if (!dialogRoot) return;

  const isEdit = Boolean(product);
  formState = {
    product: product || null,
    values: product ? valuesFromProduct(product) : emptyProductValues(),
    errors: {},
    message: "",
    messageTone: "danger",
    image: product ? product.image || "" : "",
    isSaving: false,
    isReadingImage: false,
  };

  dialogRoot.innerHTML = productFormDialogTemplate({
    values: formState.values,
    errors: formState.errors,
    message: formState.message,
    messageTone: formState.messageTone,
    image: formState.image,
    isEdit: isEdit,
    isSaving: formState.isSaving,
  });
  openDialog($("#app-dialog"));
}

/**
 * Closes the product dialog and clears its form state.
 *
 * Role: internal close helper used after a successful save.
 *
 * @returns {void}
 */
function closeProductDialog() {
  closeDialog($("#app-dialog"));
  formState = null;
}

/**
 * Applies a saved product to the loaded seller list and repaints the page.
 *
 * Role: internal list updater after create/update/delete. The product service
 * already returns the saved entity, so updating in memory avoids an extra
 * full list request. New products are appended; updates and soft deletes
 * replace the matching row by id.
 *
 * @param {Object} savedProduct Product entity returned by the service.
 * @param {boolean} isNew True after create, false after update or delete.
 * @returns {void}
 */
function applySavedProduct(savedProduct, isNew) {
  if (!savedProduct) return;

  if (isNew) {
    currentProducts.push(savedProduct);
    renderSellerProducts();
    return;
  }

  for (let index = 0; index < currentProducts.length; index++) {
    if (currentProducts[index].id === savedProduct.id) {
      currentProducts[index] = savedProduct;
      break;
    }
  }
  renderSellerProducts();
}

/**
 * Validates and submits the product form for create or update.
 *
 * Role: internal submit flow for the product dialog. Prevents double submit,
 * keeps entered values and image preview on validation/request errors, shows
 * validation errors inline in the dialog, sends one create/update request with
 * editable fields only, then closes, shows the matching toast, and updates the
 * seller list in memory.
 *
 * @param {SubmitEvent} event Form submit event.
 * @param {HTMLFormElement} form Product form element.
 * @returns {Promise<void>}
 */
async function handleProductSubmit(event, form) {
  event.preventDefault();
  if (!formState || formState.isSaving) return;

  const state = formState;
  state.values = readProductForm(form);

  if (state.isReadingImage) {
    state.errors = {};
    state.message = "Please wait for the image to finish loading.";
    state.messageTone = "danger";
    updateProductDialog();
    return;
  }

  const errors = validateProductValues(state.values, state.image);
  if (Object.keys(errors).length > 0) {
    state.errors = errors;
    state.message = "";
    state.messageTone = "danger";
    updateProductDialog();
    return;
  }

  state.errors = {};
  state.message = "";
  state.messageTone = "danger";
  state.isSaving = true;
  updateProductDialog();

  const payload = buildProductPayload(state.values, state.image);
  const isEdit = state.product !== null;
  const product = state.product;

  try {
    let savedProduct;
    if (isEdit) {
      savedProduct = await updateProduct(product, payload);
    } else {
      savedProduct = await createProduct(payload);
    }

    if (formState === state) {
      closeProductDialog();
    }
    showToast(
      isEdit ? "Product updated." : "Product sent for approval.",
      "success",
    );

    if (getPathName() === "/seller/products") {
      applySavedProduct(savedProduct, !isEdit);
    }
  } catch (error) {
    if (formState !== state) return;

    state.isSaving = false;
    state.message = getErrorMessage(
      error,
      "Something went wrong. Please try again.",
    );
    state.messageTone = "danger";
    updateProductDialog();
  }
}

/**
 * Reads and validates a chosen image file, then updates the dialog preview.
 *
 * Role: internal file input change handler. Captures current text values first
 * so replacing the form body keeps typed fields. Uses `readImageFile` for the
 * file type/size check and Base64 conversion; a failed read shows an inline
 * image field error while keeping the previous image (edit mode).
 *
 * @param {Event} _event Change event.
 * @param {HTMLInputElement} input File input element inside the product form.
 * @returns {Promise<void>}
 */
async function handleProductImageChange(_event, input) {
  if (!formState || formState.isSaving) return;

  const state = formState;
  const form = input.closest("[data-product-form]");
  const file = input.files && input.files[0];
  if (!form || !file) return;

  state.values = readProductForm(form);
  state.isReadingImage = true;
  state.errors.image = "";
  state.message = "";

  try {
    const dataUrl = await readImageFile(file);
    const dialog = $("#app-dialog");
    if (formState !== state || !dialog || !dialog.open) return;

    state.image = dataUrl;
    state.isReadingImage = false;
    state.message = "";
    updateProductDialog();
  } catch (error) {
    const dialog = $("#app-dialog");
    if (formState !== state || !dialog || !dialog.open) return;

    state.isReadingImage = false;
    state.errors.image =
      error instanceof ValidationError
        ? error.message
        : "Could not read the image file.";
    updateProductDialog();
  }
}

/**
 * Opens the soft-delete confirmation dialog for one active own product.
 *
 * Role: internal Delete action step. Uses the shared confirm dialog with
 * danger tone; no request is sent until the confirm button is clicked.
 *
 * @param {Object} product Product entity selected from the seller's own list.
 * @returns {void}
 */
function openDeleteConfirmDialog(product) {
  const dialogRoot = $("#dialog-root");
  if (!dialogRoot) return;

  pendingDeleteProduct = product;
  dialogRoot.innerHTML = confirmDialogTemplate({
    title: "Delete product?",
    message: `Delete "${product.title}"? It will no longer be shown in the shop or be available to buy.`,
    confirmLabel: "Delete product",
    cancelLabel: "Cancel",
    confirmAction: "confirm-delete-product",
    tone: "danger",
  });
  openDialog($("#app-dialog"));
}

/**
 * Soft-deletes the product confirmed in the delete dialog.
 *
 * Role: internal delete flow. Closes the confirm dialog, calls the
 * ownership-checked service (PATCH `isDeleted: true`), shows a toast, and
 * replaces the row in memory so it stays visible with a Deleted badge.
 * Failures show a toast and leave the list unchanged.
 *
 * @returns {Promise<void>}
 */
async function confirmDeleteProduct() {
  if (isDeleting || !pendingDeleteProduct) return;

  const product = pendingDeleteProduct;
  pendingDeleteProduct = null;
  isDeleting = true;
  closeDialog($("#app-dialog"));

  try {
    const savedProduct = await deleteProduct(product);
    showToast("Product deleted.", "success");
    if (getPathName() === "/seller/products") {
      applySavedProduct(savedProduct, false);
    }
  } catch (error) {
    showToast(
      getErrorMessage(
        error,
        "Could not delete this product. Please try again.",
      ),
      "danger",
    );
  } finally {
    isDeleting = false;
  }
}

/**
 * Finds one loaded own product by its raw id from a button dataset.
 *
 * Role: internal lookup helper for delegated Edit/Delete clicks; invalid or
 * unknown ids return null instead of throwing.
 *
 * @param {string} rawId Product id from `data-product-id`.
 * @returns {Object|null} Matching loaded product or null.
 */
function findOwnProduct(rawId) {
  let productId;
  try {
    productId = normalizeId(rawId);
  } catch (error) {
    console.warn(error);
    return null;
  }

  for (const product of currentProducts) {
    if (product.id === productId) return product;
  }
  return null;
}

/**
 * Router entry for the seller products route (`#/seller/products`).
 *
 * Role: loads the seller's own products; route uses `requireAuth`.
 *
 * @returns {Promise<void>}
 */
export async function showSellerProducts() {
  await loadSellerProducts();
}

on(document, "click", '[data-action="retry-seller-products"]', function () {
  loadSellerProducts();
});

on(document, "click", '[data-action="add-product"]', function () {
  openProductDialog(null);
});

on(
  document,
  "click",
  '[data-action="edit-product"]',
  function (_event, button) {
    const holder = button.closest("[data-product-id]");
    if (!holder) return;

    const product = findOwnProduct(holder.dataset.productId);
    if (!product || product.isDeleted) return;
    openProductDialog(product);
  },
);

on(document, "click", '[data-action="show-orders"]', function (_event, button) {
  const holder = button.closest("[data-product-id]");
  if (!holder) return;

  const product = findOwnProduct(holder.dataset.productId);
  if (!product) return;
  navigate(`/seller/orders?productId=${product.id}`);
});

on(
  document,
  "click",
  '[data-action="delete-product"]',
  function (_event, button) {
    const holder = button.closest("[data-product-id]");
    if (!holder) return;

    const product = findOwnProduct(holder.dataset.productId);
    if (!product || product.isDeleted) return;
    openDeleteConfirmDialog(product);
  },
);

on(document, "click", '[data-action="confirm-delete-product"]', function () {
  confirmDeleteProduct();
});

on(document, "submit", "[data-product-form]", function (event, form) {
  handleProductSubmit(event, form);
});

on(
  document,
  "change",
  '[data-product-form] input[type="file"]',
  function (event, input) {
    handleProductImageChange(event, input);
  },
);
