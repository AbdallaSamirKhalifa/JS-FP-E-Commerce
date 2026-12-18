import { escapeHTML } from "../../utils/dom.helper.js";
import { formatPrice } from "../../utils/format.helper.js";
import { isSameId, PRODUCT_STATUS } from "../../utils/validation.helper.js";
import { adminShellTemplate } from "../components/admin-shell.component.js";
import { badgeTemplate } from "../components/badge.component.js";
import { buttonTemplate } from "../components/button.component.js";
import { dataTableTemplate } from "../components/data-table.component.js";
import { loadingStateTemplate } from "../components/loading-state.component.js";
import { messageCardTemplate } from "../components/message-card.component.js";
import { orderItemsTemplate } from "../components/order-items.component.js";
import { pageHeaderTemplate } from "../components/page-header.component.js";
import { productStatusBadgeTemplate } from "../components/product-status-badge.component.js";
import { productThumbTemplate } from "../components/product-thumb.component.js";
import { statCardTemplate } from "../components/stat-card.component.js";

// Button colors by meaning, so callers never write raw color classes.
const ACTION_STYLES = {
  primary: "border-blue-200 bg-blue-50 text-blue-700 hover:bg-blue-100",
  neutral: "border-gray-300 bg-white text-gray-700 hover:bg-gray-50",
  danger: "border-red-200 bg-red-50 text-red-700 hover:bg-red-100",
  success:
    "border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100",
};

const SECTION_HEADERS = {
  dashboard: { title: "Dashboard", subtitle: "What is happening on Sahla." },
  users: {
    title: "Users",
    subtitle: "Change roles, or ban and un/ban accounts.",
  },
  products: {
    title: "Products",
    subtitle: "Approve, reject, or remove products.",
  },
  orders: { title: "Orders", subtitle: "Every order placed on Sahla." },
};

const LOADING_MESSAGES = {
  dashboard: "Loading the dashboard…",
  users: "Loading users…",
  products: "Loading products…",
  orders: "Loading orders…",
};

/**
 * Renders one small table action button.
 *
 * Role: internal helper for the admin tables; every action button looks the
 * same and only differs by tone.
 *
 * @param {string} action Value for `data-action`, handled by the admin controller.
 * @param {string} label Visible button text.
 * @param {"primary"|"neutral"|"danger"|"success"} tone Button color meaning.
 * @param {string} ariaLabel Accessible name that names the row item.
 * @returns {string} Button HTML.
 */
function actionButton(action, label, tone, ariaLabel) {
  return buttonTemplate(
    action,
    escapeHTML(label),
    `inline-flex h-9 items-center justify-center rounded-lg border px-3 text-sm font-semibold transition-colors ${ACTION_STYLES[tone]}`,
    ariaLabel,
  );
}

/**
 * Finds a user's name for display.
 *
 * Role: internal lookup for seller and buyer columns. Names are missing when
 * the user no longer exists, so the id is shown instead.
 *
 * @param {Array<Object>} users All loaded safe users.
 * @param {number|string} userId User id to look up.
 * @returns {string} User name or `User #id`.
 */
function userName(users, userId) {
  for (const user of users) {
    if (isSameId(user.id, userId)) return user.name;
  }
  return `User #${userId}`;
}

/**
 * Renders a product cell with its thumbnail and title.
 *
 * Role: internal cell builder shared by the dashboard and products tables.
 *
 * @param {Object} product Product entity.
 * @returns {string} Product cell HTML.
 */
function productCell(product) {
  return `<div class="flex items-center gap-3">
      ${productThumbTemplate({ src: product.image, alt: product.title, size: "sm" })}
      <p class="min-w-0 font-medium text-gray-900">${escapeHTML(product.title)}</p>
    </div>`;
}

/**
 * Renders a small square icon used as a mobile card thumbnail.
 *
 * Role: internal mobile-card helper for rows without a product image (users
 * and orders), keeping the same media slot as the cart item card.
 *
 * @param {string} icon Trusted Font Awesome icon suffix.
 * @returns {string} Icon thumbnail HTML.
 */
function iconThumbTemplate(icon) {
  return `<span class="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
      <i class="fa-solid ${icon}" aria-hidden="true"></i>
    </span>`;
}

/**
 * Renders one admin mobile card in the cart item card layout.
 *
 * Role: internal mobile-only card builder shared by all admin lists (mobile
 * view only; desktop tables are unchanged). Media sits on the left, title and
 * subtitle on the right with an optional status/price, then optional body and
 * footer rows, matching `cart-item-row.component.js`.
 *
 * @param {Object} [options]
 * @param {string} [options.mediaHtml=""] Trusted thumbnail HTML for the left slot.
 * @param {string} [options.title=""] Card title text.
 * @param {string} [options.subtitle=""] Small text under the title.
 * @param {string} [options.topRightHtml=""] Trusted right-side badge or price.
 * @param {string} [options.bodyHtml=""] Trusted extra content under the title row.
 * @param {string} [options.footerLeftHtml=""] Trusted badges/details on the left of the footer.
 * @param {string} [options.footerRightHtml=""] Trusted actions/total on the right of the footer.
 * @returns {string} Mobile card HTML.
 */
function cartStyleMobileCardTemplate({
  mediaHtml = "",
  title = "",
  subtitle = "",
  topRightHtml = "",
  bodyHtml = "",
  footerLeftHtml = "",
  footerRightHtml = "",
} = {}) {
  const topRight = topRightHtml
    ? `<div class="shrink-0">${topRightHtml}</div>`
    : "";
  const body = bodyHtml ? `<div class="mt-2">${bodyHtml}</div>` : "";

  let footer = "";
  if (footerLeftHtml || footerRightHtml) {
    footer = `<div class="mt-2 flex flex-wrap items-center justify-between gap-2">
        <div class="flex flex-wrap items-center gap-2 text-xs text-gray-600">${footerLeftHtml}</div>
        <div class="flex flex-wrap items-center justify-end gap-2">${footerRightHtml}</div>
      </div>`;
  }

  return `<div class="flex gap-3">
      <div class="shrink-0">${mediaHtml}</div>
      <div class="min-w-0 flex-1">
        <div class="flex items-start justify-between gap-3">
          <div class="min-w-0">
            <h3 class="truncate text-sm font-semibold text-gray-900">${escapeHTML(title)}</h3>
            <p class="mt-0.5 text-xs text-gray-600">${escapeHTML(subtitle)}</p>
          </div>
          ${topRight}
        </div>
        ${body}
        ${footer}
      </div>
    </div>`;
}

/**
 * Renders the Approve / Reject buttons for one pending product.
 *
 * Role: internal action cell for the dashboard pending list. The wrapper
 * stores the product id so the controller can find the clicked product.
 *
 * @param {Object} product Pending product entity.
 * @returns {string} Action buttons HTML.
 */
function pendingActions(product) {
  return `<div data-product-id="${escapeHTML(product.id)}" class="flex flex-wrap items-center gap-2">
      ${actionButton("admin-approve-product", "Approve", "primary", `Approve ${product.title}`)}
      ${actionButton("admin-reject-product", "Reject", "neutral", `Reject ${product.title}`)}
    </div>`;
}

/**
 * Renders the dashboard section: four stat cards and the pending approvals.
 *
 * Role: internal section builder. Every number comes from the arrays the
 * controller already loaded; the logged-in admin is left out of the user
 * counts because the admin only manages other accounts.
 *
 * @param {Object} options Section data.
 * @param {Array<Object>} options.users All loaded users.
 * @param {Array<Object>} options.products All loaded products.
 * @param {Array<Object>} options.orders All loaded orders.
 * @param {number} options.currentUserId Id of the logged-in admin.
 * @returns {string} Dashboard section HTML.
 */
function dashboardSection({ users, products, orders, currentUserId }) {
  let userCount = 0;
  let adminCount = 0;
  for (const user of users) {
    if (isSameId(user.id, currentUserId)) continue;
    userCount++;
    if (user.role === "admin") adminCount++;
  }

  const pendingProducts = [];
  for (const product of products) {
    if (!product.isDeleted && product.status === PRODUCT_STATUS.PENDING) {
      pendingProducts.push(product);
    }
  }

  let revenue = 0;
  for (const order of orders) {
    revenue += Number(order.totalAmount) || 0;
  }

  const stats = `<div class="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      ${statCardTemplate({
        label: "Users",
        value: userCount,
        hint: `${adminCount} admin${adminCount === 1 ? "" : "s"}`,
        icon: "fa-users",
      })}
      ${statCardTemplate({
        label: "Products",
        value: products.length,
        hint: `${pendingProducts.length} pending`,
        icon: "fa-box-open",
      })}
      ${statCardTemplate({
        label: "Orders",
        value: orders.length,
        hint: `${formatPrice(revenue)} total`,
        icon: "fa-receipt",
      })}
      ${statCardTemplate({
        label: "Pending approval",
        value: pendingProducts.length,
        hint: "needs review",
        icon: "fa-hourglass-half",
      })}
    </div>`;

  let pendingHtml = "";
  if (pendingProducts.length === 0) {
    pendingHtml = messageCardTemplate({
      title: "No products waiting for approval",
      message: "When a seller adds a product, it will appear here.",
      icon: "fa-circle-check",
      tone: "neutral",
    });
  } else {
    pendingHtml = dataTableTemplate({
      columns: [
        { label: "Product", render: productCell },
        {
          label: "Seller",
          render: function (product) {
            return `<span>${escapeHTML(userName(users, product.sellerId))}</span>`;
          },
        },
        {
          label: "Actions",
          render: function (product) {
            return pendingActions(product);
          },
        },
      ],
      rows: pendingProducts,
      rowKey: "id",
      mobileCard: function (product) {
        return cartStyleMobileCardTemplate({
          mediaHtml: productThumbTemplate({
            src: product.image,
            alt: product.title,
            size: "sm",
          }),
          title: product.title,
          subtitle: `Seller: ${userName(users, product.sellerId)}`,
          topRightHtml: `<span class="text-sm font-bold text-gray-900">${escapeHTML(formatPrice(product.price))}</span>`,
          footerLeftHtml: badgeTemplate({ label: "Pending", tone: "warning" }),
          footerRightHtml: pendingActions(product),
        });
      },
    });
  }

  return `<div class="space-y-6">
      ${stats}

      <section class="space-y-3">
        <h2 class="text-xl font-bold text-gray-900">Pending approval</h2>
        ${pendingHtml}
      </section>
    </div>`;
}

/**
 * Renders the role and status badges plus the action buttons for one user.
 *
 * Role: internal cell builders for the users table. The wrapper stores the
 * user id so the controller can find the clicked user.
 *
 * @param {Object} user Safe user (no password).
 * @returns {{role: string, status: string, actions: string}} Cell HTML strings.
 */
function userCells(user) {
  const isAdmin = user.role === "admin";

  const role = badgeTemplate({
    label: isAdmin ? "Admin" : "User",
    tone: isAdmin ? "info" : "neutral",
  });
  const status = user.isActive
    ? badgeTemplate({ label: "Active", tone: "success" })
    : badgeTemplate({ label: "Banned", tone: "danger" });

  const roleAction = isAdmin
    ? actionButton(
        "admin-make-user",
        "Make user",
        "neutral",
        `Make ${user.name} a user`,
      )
    : actionButton(
        "admin-make-admin",
        "Make admin",
        "primary",
        `Make ${user.name} an admin`,
      );
  const banAction = user.isActive
    ? actionButton("admin-ban-user", "Ban", "danger", `Ban ${user.name}`)
    : actionButton(
        "admin-unban-user",
        "Unban",
        "success",
        `Unban ${user.name}`,
      );

  const actions = `<div data-user-id="${escapeHTML(user.id)}" class="flex flex-wrap items-center gap-2">
      ${roleAction}
      ${banAction}
    </div>`;

  return { role: role, status: status, actions: actions };
}

/**
 * Renders the users section: every account except the logged-in admin.
 *
 * Role: internal section builder. The controller only loads users for this
 * section; the logged-in admin is filtered out here so nobody can change
 * their own role or ban themselves from the table.
 *
 * @param {Array<Object>} users All loaded users.
 * @param {number} currentUserId Id of the logged-in admin.
 * @returns {string} Users section HTML.
 */
function usersSection(users, currentUserId) {
  const visibleUsers = [];
  for (const user of users) {
    if (!isSameId(user.id, currentUserId)) visibleUsers.push(user);
  }

  // Build each row's cells once; the desktop table and mobile cards reuse them.
  const rows = [];
  for (const user of visibleUsers) {
    const cells = userCells(user);
    rows.push({
      id: user.id,
      name: user.name,
      email: user.email,
      role: cells.role,
      status: cells.status,
      actions: cells.actions,
    });
  }

  let contentHtml = "";
  if (rows.length === 0) {
    contentHtml = messageCardTemplate({
      title: "No other users",
      message: "When someone registers, the account will appear here.",
      icon: "fa-users",
      tone: "neutral",
    });
  } else {
    contentHtml = dataTableTemplate({
      columns: [
        {
          label: "Name",
          render: function (row) {
            return `<span class="font-medium text-gray-900">${escapeHTML(row.name)}</span>`;
          },
        },
        {
          label: "Email",
          render: function (row) {
            return `<span>${escapeHTML(row.email)}</span>`;
          },
        },
        {
          label: "Role",
          render: function (row) {
            return row.role;
          },
        },
        {
          label: "Status",
          render: function (row) {
            return row.status;
          },
        },
        {
          label: "Actions",
          render: function (row) {
            return row.actions;
          },
        },
      ],
      rows: rows,
      rowKey: "id",
      mobileCard: function (row) {
        return cartStyleMobileCardTemplate({
          mediaHtml: iconThumbTemplate("fa-user"),
          title: row.name,
          subtitle: row.email,
          topRightHtml: row.status,
          footerLeftHtml: row.role,
          footerRightHtml: row.actions,
        });
      },
    });
  }

  return contentHtml;
}

/**
 * Renders the action buttons for one product in the products table.
 *
 * Role: internal action cell builder. Deleted products have no actions;
 * otherwise Approve is hidden once approved, Reject once rejected, and
 * Delete is always offered. The wrapper stores the product id.
 *
 * @param {Object} product Product entity.
 * @returns {string} Action buttons HTML.
 */
function productActions(product) {
  if (product.isDeleted) {
    return `<span class="text-xs text-gray-500">No actions</span>`;
  }

  let buttons = "";
  if (product.status !== PRODUCT_STATUS.APPROVED) {
    buttons += actionButton(
      "admin-approve-product",
      "Approve",
      "primary",
      `Approve ${product.title}`,
    );
  }
  if (product.status !== PRODUCT_STATUS.REJECTED) {
    buttons += actionButton(
      "admin-reject-product",
      "Reject",
      "neutral",
      `Reject ${product.title}`,
    );
  }
  buttons += actionButton(
    "admin-delete-product",
    "Delete",
    "danger",
    `Delete ${product.title}`,
  );

  return `<div data-product-id="${escapeHTML(product.id)}" class="flex flex-wrap items-center gap-2">${buttons}</div>`;
}

/**
 * Renders the products section: every product, including soft-deleted ones.
 *
 * Role: internal section builder. Seller names come from the loaded users;
 * status uses the same badge as the seller table.
 *
 * @param {Array<Object>} products All loaded products.
 * @param {Array<Object>} users All loaded users.
 * @returns {string} Products section HTML.
 */
function productsSection(products, users) {
  if (products.length === 0) {
    return messageCardTemplate({
      title: "No products yet",
      message: "When a seller adds a product, it will appear here.",
      icon: "fa-box-open",
      tone: "neutral",
    });
  }

  const columns = [
    { label: "Title", render: productCell },
    {
      label: "Seller",
      render: function (product) {
        return `<span>${escapeHTML(userName(users, product.sellerId))}</span>`;
      },
    },
    {
      label: "Price",
      render: function (product) {
        return `<span class="whitespace-nowrap">${escapeHTML(formatPrice(product.price))}</span>`;
      },
    },
    {
      label: "Stock",
      render: function (product) {
        return `<span>${escapeHTML(product.stock)}</span>`;
      },
    },
    {
      label: "Status",
      render: function (product) {
        return productStatusBadgeTemplate(product);
      },
    },
    { label: "Actions", render: productActions },
  ];

  return dataTableTemplate({
    columns: columns,
    rows: products,
    rowKey: "id",
    mobileCard: function (product) {
      return cartStyleMobileCardTemplate({
        mediaHtml: productThumbTemplate({
          src: product.image,
          alt: product.title,
          size: "sm",
        }),
        title: product.title,
        subtitle: `Seller: ${userName(users, product.sellerId)}`,
        topRightHtml: `<span class="text-sm font-bold text-gray-900">${escapeHTML(formatPrice(product.price))}</span>`,
        footerLeftHtml: `${productStatusBadgeTemplate(product)}<span>Stock: ${escapeHTML(product.stock)}</span>`,
        footerRightHtml: productActions(product),
      });
    },
  });
}

/**
 * Renders the orders section: all orders, newest first, read-only.
 *
 * Role: internal section builder. Each order shows its saved item snapshots,
 * the buyer name, and the total. There are no date or status columns and no
 * actions, because orders cannot be changed.
 *
 * @param {Array<Object>} orders All loaded orders, already sorted newest first.
 * @param {Array<Object>} users All loaded users.
 * @returns {string} Orders section HTML.
 */
function ordersSection(orders, users) {
  if (orders.length === 0) {
    return messageCardTemplate({
      title: "No orders yet",
      message: "When a buyer places an order, it will appear here.",
      icon: "fa-receipt",
      tone: "neutral",
    });
  }

  const rows = [];
  for (const order of orders) {
    rows.push({
      id: order.id,
      items: order.items,
      totalAmount: order.totalAmount,
      buyerName: userName(users, order.userId),
    });
  }

  const columns = [
    {
      label: "Order",
      render: function (row) {
        return `<span class="font-semibold text-gray-900">#${escapeHTML(row.id)}</span>`;
      },
    },
    {
      label: "Items",
      render: function (row) {
        return orderItemsTemplate({ items: row.items });
      },
    },
    {
      label: "Buyer",
      render: function (row) {
        return `<span>${escapeHTML(row.buyerName)}</span>`;
      },
    },
    {
      label: "Total",
      render: function (row) {
        return `<span class="whitespace-nowrap text-lg font-bold text-gray-900">${escapeHTML(formatPrice(row.totalAmount))}</span>`;
      },
    },
  ];

  return dataTableTemplate({
    columns: columns,
    rows: rows,
    rowKey: "id",
    mobileCard: function (row) {
      return cartStyleMobileCardTemplate({
        mediaHtml: iconThumbTemplate("fa-receipt"),
        title: `Order #${row.id}`,
        subtitle: `Buyer: ${row.buyerName}`,
        topRightHtml: `<span class="text-sm font-bold text-gray-900">${escapeHTML(formatPrice(row.totalAmount))}</span>`,
        bodyHtml: orderItemsTemplate({ items: row.items }),
      });
    },
  });
}

/**
 * Renders the admin page for one active section.
 *
 * Role: pure view for `#/admin`. Wraps the active section in the admin
 * layout with its heading. While the section data is loading, or when it
 * failed to load, the shared loading and error cards are shown instead.
 *
 * @param {Object} [options]
 * @param {string} [options.activeSection="dashboard"] Section to show: `dashboard`, `users`, `products`, or `orders`.
 * @param {Array<Object>} [options.users=[]] All loaded users.
 * @param {Array<Object>} [options.products=[]] All loaded products.
 * @param {Array<Object>} [options.orders=[]] All loaded orders, newest first.
 * @param {number} [options.currentUserId] Id of the logged-in admin, left out of the user lists.
 * @param {boolean} [options.isLoading=false] True while the section data is being fetched.
 * @param {string} [options.errorMessage=""] Load error text; shows the Retry card when non-empty.
 * @returns {string} Admin page HTML string.
 */
export function adminTemplate({
  activeSection = "dashboard",
  users = [],
  products = [],
  orders = [],
  currentUserId,
  isLoading = false,
  errorMessage = "",
} = {}) {
  let contentHtml = "";

  if (isLoading) {
    contentHtml = loadingStateTemplate({
      message: LOADING_MESSAGES[activeSection] || LOADING_MESSAGES.dashboard,
    });
  } else if (errorMessage) {
    contentHtml = messageCardTemplate({
      title: "Could not load this section",
      message: errorMessage,
      icon: "fa-triangle-exclamation",
      tone: "danger",
      action: { label: "Retry", action: "retry-admin" },
    });
  } else if (activeSection === "users") {
    contentHtml = usersSection(users, currentUserId);
  } else if (activeSection === "products") {
    contentHtml = productsSection(products, users);
  } else if (activeSection === "orders") {
    contentHtml = ordersSection(orders, users);
  } else {
    contentHtml = dashboardSection({
      users: users,
      products: products,
      orders: orders,
      currentUserId: currentUserId,
    });
  }

  const header = SECTION_HEADERS[activeSection] || SECTION_HEADERS.dashboard;

  return adminShellTemplate({
    activeSection: activeSection,
    contentHtml: `${pageHeaderTemplate(header)}${contentHtml}`,
  });
}
