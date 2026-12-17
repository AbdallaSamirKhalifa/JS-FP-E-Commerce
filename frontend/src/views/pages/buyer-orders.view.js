import { escapeHTML } from "../../utils/dom.helper.js";
import { formatPrice } from "../../utils/format.helper.js";
import { dataTableTemplate } from "../components/data-table.component.js";
import { orderItemsTemplate } from "../components/order-items.component.js";
import { pageHeaderTemplate } from "../components/page-header.component.js";

/**
 * Renders the buyer "My orders" page.
 *
 * Role: pure view for `#/orders`. Uses the shared responsive data table with
 * Order, Items, and Total columns; item snapshots and out-of-stock badges are
 * supplied by the controller. No dates or order status columns are shown.
 *
 * @param {Object} [options]
 * @param {Array<Object>} [options.orders=[]] Buyer orders with items already marked for availability.
 * @returns {string} Buyer orders page HTML string.
 */
export function buyerOrdersTemplate({ orders = [] } = {}) {
  const columns = [
    {
      label: "Order",
      render: function (order) {
        return `<span class="font-semibold text-gray-900">#${escapeHTML(order.id)}</span>`;
      },
    },
    {
      label: "Items",
      render: function (order) {
        return orderItemsTemplate({ items: order.items });
      },
    },
    {
      label: "Total",
      render: function (order) {
        return `<span class="whitespace-nowrap text-lg font-bold text-gray-900">${escapeHTML(formatPrice(order.totalAmount))}</span>`;
      },
    },
  ];

  return `<section class="space-y-6">
      ${pageHeaderTemplate({
        title: "My orders",
        subtitle: "Your past orders and the items you bought.",
      })}

      ${dataTableTemplate({
        columns: columns,
        rows: orders,
        rowKey: "id",
      })}
    </section>`;
}
