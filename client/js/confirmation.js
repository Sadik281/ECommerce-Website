import { api, formatBDT } from './api.js';
import { startPrivatePage, statusMessage, orderLink } from './shop-view.js';

async function loadConfirmation() {
  const id = Number(new URLSearchParams(location.search).get('id'));
  if (!Number.isSafeInteger(id) || id < 1) throw new Error('Invalid order ID. View your order history.');
  const order = await api('/orders/' + id);
  document.getElementById('confirmation-summary').textContent =
    'Order #' + order.id + ' · ' + formatBDT(order.total) + ' · ' + order.status;
  document.getElementById('order-link').href = orderLink(id);
  document.getElementById('confirmation-info').hidden = false;
  statusMessage('');
}

if (startPrivatePage()) loadConfirmation().catch((error) => statusMessage(error.message, true));
