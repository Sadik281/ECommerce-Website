import { api, formatBDT, MOCK } from './api.js';
import { getRole } from './auth.js';
import { dateLabel, escapeText } from './shop-api.js';
import { startPrivatePage, statusMessage, summaryLine } from './shop-view.js';

const id = Number(new URLSearchParams(location.search).get('id'));
const pay = document.getElementById('pay-order');
const payError = document.getElementById('pay-error');

async function loadOrder() {
  if (!Number.isSafeInteger(id) || id < 1) throw new Error('Invalid order ID.');
  const order = await api('/orders/' + id);
  document.getElementById('order-title').textContent = 'Order #' + order.id;
  const items = document.getElementById('order-items');
  items.replaceChildren();
  (order.items || []).forEach((item) => items.append(summaryLine(item.name, item.quantity, Number(item.unit_price) * Number(item.quantity))));
  const events = document.getElementById('order-events');
  events.replaceChildren();
  const steps = ['Placed', 'Paid', 'Packed', 'In transit', 'Shipped', 'Delivered'];
  const current = steps.indexOf(order.status);
  steps.forEach((step, index) => {
    const line = document.createElement('div');
    line.className = 'shop-row';
    const event = (order.status_events || []).find((entry) => entry.status === step);
    line.innerHTML = '<span class="' + (index <= current ? 'shop-badge' : 'shop-muted') + '">' + escapeText(step) + '</span><span class="shop-muted">' + (event ? escapeText(dateLabel(event.changed_at)) : (index <= current ? 'Updated' : 'Pending')) + '</span>';
    events.append(line);
  });
  (order.status_events || []).forEach((event) => {
    const line = document.createElement('div');
    line.className = 'shop-row';
    line.innerHTML = '<span class="shop-badge">' + escapeText(event.status) + '</span><span class="shop-muted">' + escapeText(dateLabel(event.changed_at)) + '</span>';
    events.append(line);
  });
  document.getElementById('order-shipping').innerHTML =
    '<p class="shop-badge">' + escapeText(order.status) + '</p>' +
    '<p class="shop-muted">' + [order.shipping_name, order.shipping_address, order.city, order.postal_code].map(escapeText).join('<br>') + '</p>';
  document.getElementById('order-eta').textContent =
    order.status === 'Delivered' ? 'Delivered' :
    order.status === 'In transit' ? 'Estimated arrival: 24–48 hours' :
    'Estimated arrival: 2–4 business days';
  document.getElementById('order-total').textContent = formatBDT(order.total);
  pay.hidden = order.status !== 'Placed' || (!MOCK && getRole() !== 'admin');
  document.getElementById('order-layout').hidden = false;
  statusMessage('');
}

pay.addEventListener('click', async () => {
  pay.disabled = true;
  payError.hidden = true;
  try {
    await api('/orders/' + id + '/pay', { method: 'POST' });
    await loadOrder();
  } catch (error) {
    payError.textContent = error.message;
    payError.hidden = false;
  } finally {
    pay.disabled = false;
  }
});

if (startPrivatePage()) loadOrder().catch((error) => statusMessage(error.message, true));
