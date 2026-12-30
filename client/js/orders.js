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
    let detail = null;
    try { detail = await api('/orders/' + order.id); } catch {}
    const items = detail && Array.isArray(detail.items) ? detail.items : [];
    const itemCount = items.reduce((sum, item) => sum + Number(item.quantity || 0), 0);
    const preview = items.slice(0, 2).map((item) => item.name).join(', ');
    const row = document.createElement('article');
    row.className = 'shop-item flex-wrap';
    row.innerHTML = '<div class="shop-item-info"><h3>Order #' + Number(order.id) + '</h3>' +
      '<p class="shop-muted">' + escapeText(dateLabel(order.created_at)) + '</p>' +
      '<p class="mt-1 text-xs text-slate-500">' + escapeText(preview || `${itemCount} items`) + '</p></div>' +
      '<span class="shop-badge">' + escapeText(order.status) + '</span>' +
      '<strong>' + formatBDT(order.total) + '</strong>' +
      '<span class="text-xs text-slate-500">' + itemCount + ' item' + (itemCount === 1 ? '' : 's') + '</span>' +
      '<a class="shop-secondary" href="order.html?id=' + encodeURIComponent(order.id) + '">View details</a>';
    list.append(row);
  }
  statusMessage('');
}

if (startPrivatePage()) loadOrders().catch((error) => statusMessage(error.message, true));
