import { api, formatBDT } from './api.js';
import { dateLabel, escapeText } from './shop-api.js';
import { startPrivatePage, statusMessage, orderLink } from './shop-view.js';

async function loadOrders() {
  const orders = await api('/orders');
  if (!Array.isArray(orders) || !orders.length) {
    statusMessage('No orders yet. Browse the catalog to get started.');
    return;
  }
  const list = document.getElementById('orders-list');
  for (const order of orders) {
    const row = document.createElement('article');
    row.className = 'shop-item';
    row.innerHTML = '<div class="shop-item-info"><h3>Order #' + Number(order.id) + '</h3>' +
      '<p class="shop-muted">' + escapeText(dateLabel(order.created_at)) + '</p></div>' +
      '<span class="shop-badge">' + escapeText(order.status) + '</span>' +
      '<strong>' + formatBDT(order.total) + '</strong>' +
      '<a class="shop-secondary" href="' + orderLink(order.id) + '">View details</a>';
    list.append(row);
  }
  statusMessage('');
}

if (startPrivatePage()) loadOrders().catch((error) => statusMessage(error.message, true));
