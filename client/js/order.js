import { api, formatBDT, MOCK } from './api.js';
import { getRole } from './auth.js';
import { requireLogin } from './auth.js';
import { dateLabel, escapeText } from './shop-api.js';

if (!requireLogin()) throw new Error('Login required');

const id = Number(new URLSearchParams(location.search).get('id'));
const status = document.getElementById('shop-status');
const timelineSteps = ['Placed', 'Packed', 'In transit', 'Delivered'];

function statusIndex(orderStatus) {
  if (orderStatus === 'Paid') return 1;
  if (orderStatus === 'Shipped') return 2;
  return timelineSteps.indexOf(orderStatus);
}

async function loadOrder() {
  if (!Number.isSafeInteger(id) || id < 1) throw new Error('Invalid order ID');
  const order = await api(`/orders/${id}`);
  document.getElementById('order-title').textContent = `Order #${order.id}`;
  const current = statusIndex(order.status);

  document.getElementById('tracking-timeline').innerHTML = timelineSteps.map((step, index) => {
    const complete = index < current;
    const active = index === current;
    return `<div class="relative rounded-xl border p-3 ${active ? 'border-blue-600 bg-blue-50' : complete ? 'border-emerald-200 bg-emerald-50' : 'border-slate-200 bg-white'}">
      <span class="mb-2 flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold ${active ? 'bg-blue-700 text-white' : complete ? 'bg-emerald-600 text-white' : 'bg-slate-100 text-slate-500'}">${complete ? '✓' : index + 1}</span>
      <p class="text-xs font-bold ${active ? 'text-blue-700' : 'text-slate-700'}">${step}</p>
    </div>`;
  }).join('');

  const created = new Date(order.created_at);
  const eta = new Date(created);
  eta.setDate(eta.getDate() + (order.status === 'Delivered' ? 0 : 2));
  document.getElementById('eta-date').textContent = order.status === 'Delivered'
    ? `Delivered ${dateLabel(order.created_at)}`
    : eta.toLocaleDateString('en-BD', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });

  const items = document.getElementById('order-items');
  items.innerHTML = (order.items || []).map((item) =>
    `<div class="shop-row"><span>${escapeText(item.name)} × ${Number(item.quantity)}</span><strong>${formatBDT(Number(item.unit_price) * Number(item.quantity))}</strong></div>`
  ).join('');

  document.getElementById('order-events').innerHTML = (order.status_events || []).map((event) =>
    `<div class="shop-row"><span class="shop-badge">${escapeText(event.status)}</span><span class="shop-muted">${escapeText(dateLabel(event.changed_at))}</span></div>`
  ).join('');

  document.getElementById('order-shipping').innerHTML =
    `<p class="font-bold">${escapeText(order.shipping_name)}</p><p class="shop-muted">${escapeText(order.shipping_address)}<br>${escapeText(order.city)} ${escapeText(order.postal_code)}</p>`;
  document.getElementById('order-total').textContent = formatBDT(order.total);
  document.getElementById('pay-order').hidden = order.status !== 'Placed' || (!MOCK && getRole() !== 'admin');
  document.getElementById('order-layout').hidden = false;
  status.hidden = true;
}

document.getElementById('pay-order').addEventListener('click', async (event) => {
  event.target.disabled = true;
  try {
    await api(`/orders/${id}/pay`, { method: 'POST' });
    await loadOrder();
  } catch (error) {
    document.getElementById('pay-error').textContent = error.message;
    document.getElementById('pay-error').hidden = false;
  } finally {
    event.target.disabled = false;
  }
});

loadOrder().catch((error) => {
  status.textContent = error.message;
  status.classList.add('shop-error');
});
