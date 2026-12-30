import { api, formatBDT } from './api.js';
import { requireAdmin } from './auth.js';
import { escapeText } from './shop-api.js';

if (!requireAdmin()) throw new Error('Admin access required');

const errorBox = document.getElementById('admin-error');

function showError(error) {
  errorBox.textContent = error.message || 'Could not load admin data';
  errorBox.classList.remove('hidden');
}

async function loadOverview() {
  const panel = document.getElementById('admin-overview');
  try {
    // CHECK: backend /admin/analytics endpoint needed
    const data = await api('/admin/analytics');
    const cards = [
      ['Total Sales', formatBDT(data.totalSales), '85%'],
      ['Total Orders', data.totalOrders, '72%'],
      ['Total Sellers', data.totalSellers, '58%'],
      ['Open Support Tickets', data.openTickets, '38%'],
    ];
    panel.innerHTML = `<div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">${cards.map(([label, value, width]) =>
      `<article class="jontro-card p-5"><p class="text-xs font-semibold text-slate-500">${escapeText(label)}</p><p class="mt-2 text-2xl font-extrabold">${escapeText(value)}</p><div class="mt-4 h-2 overflow-hidden rounded-full bg-slate-100"><div class="h-full rounded-full bg-blue-600" style="width:${width}"></div></div></article>`
    ).join('')}</div>`;
  } catch (error) { showError(error); }
}

async function loadOrders() {
  const panel = document.getElementById('admin-orders');
  try {
    // CHECK: backend admin-scoped order list needed
    const orders = await api('/orders');
    panel.innerHTML = `<div class="jontro-card overflow-x-auto p-4"><table class="w-full min-w-[700px] text-left text-sm"><thead class="text-slate-500"><tr class="border-b"><th class="p-3">Order</th><th class="p-3">Customer</th><th class="p-3">Total</th><th class="p-3">Status</th></tr></thead><tbody>${orders.map((order) =>
      `<tr class="border-b border-slate-100"><td class="p-3 font-bold">#${escapeText(order.id)}</td><td class="p-3">${escapeText(order.customer_name || 'Customer')}</td><td class="p-3">${formatBDT(order.total)}</td><td class="p-3"><select data-order-status="${escapeText(order.id)}" class="rounded-lg border border-slate-300 px-2 py-1"><option ${order.status === 'Placed' ? 'selected' : ''}>Placed</option><option ${order.status === 'Packed' || order.status === 'Paid' ? 'selected' : ''}>${order.status === 'Paid' ? 'Paid' : 'Packed'}</option><option ${order.status === 'In transit' || order.status === 'Shipped' ? 'selected' : ''}>${order.status === 'Shipped' ? 'Shipped' : 'In transit'}</option><option ${order.status === 'Delivered' ? 'selected' : ''}>Delivered</option></select></td></tr>`
    ).join('')}</tbody></table></div>`;
  } catch (error) { showError(error); }
}

async function updateOrderStatus(select) {
  const id = select.dataset.orderStatus;
  try {
    // CHECK: backend admin status permission may be needed
    await api(`/orders/${id}/status`, { method: 'PUT', body: JSON.stringify({ status: select.value }) });
  } catch (error) { showError(error); }
}

async function loadSellers() {
  const panel = document.getElementById('admin-sellers');
  try {
    // CHECK: backend /admin/sellers endpoint needed
    const sellers = await api('/admin/sellers');
    panel.innerHTML = `<div class="jontro-card overflow-x-auto p-4"><table class="w-full min-w-[650px] text-left text-sm"><thead class="text-slate-500"><tr class="border-b"><th class="p-3">Seller</th><th class="p-3">Products</th><th class="p-3">Revenue</th><th class="p-3">Status</th><th class="p-3">Action</th></tr></thead><tbody>${sellers.map((seller) => {
      const statusClass = seller.status === 'Active' ? 'bg-emerald-50 text-emerald-700' : seller.status === 'Pending' ? 'bg-amber-50 text-amber-700' : 'bg-red-50 text-red-700';
      return `<tr class="border-b border-slate-100"><td class="p-3 font-bold">${escapeText(seller.name)}</td><td class="p-3">${escapeText(seller.product_count)}</td><td class="p-3">${formatBDT(seller.revenue)}</td><td class="p-3"><span class="rounded-full px-2.5 py-1 text-xs font-bold ${statusClass}">${escapeText(seller.status)}</span></td><td class="p-3"><button type="button" data-seller-action="${escapeText(seller.id)}" class="rounded-lg border border-slate-300 px-2 py-1 text-xs font-semibold">${seller.status === 'Suspended' ? 'Restore' : 'Suspend'}</button></td></tr>`;
    }).join('')}</tbody></table></div>`;
  } catch (error) { showError(error); }
}

async function loadSupport() {
  const panel = document.getElementById('admin-support');
  try {
    // CHECK: backend /admin/tickets endpoint needed
    const tickets = await api('/admin/tickets');
    panel.innerHTML = `<div class="grid gap-3">${tickets.map((ticket) =>
      `<article class="jontro-card flex items-center justify-between gap-4 p-4"><div><span class="rounded-full bg-red-50 px-2 py-1 text-[10px] font-bold text-red-700">${escapeText(ticket.status)}</span><h2 class="mt-2 text-sm font-bold">${escapeText(ticket.subject)}</h2><p class="text-xs text-slate-500">${escapeText(ticket.party)} support ticket</p></div><a class="shrink-0 rounded-lg bg-blue-700 px-3 py-2 text-xs font-bold text-white" href="messages.html?with=${encodeURIComponent(ticket.conversation_id)}">Open</a></article>`
    ).join('')}</div>`;
  } catch (error) { showError(error); }
}

document.querySelectorAll('[data-admin-tab]').forEach((tab) => {
  tab.addEventListener('click', () => {
    document.querySelectorAll('[data-admin-tab]').forEach((item) => item.className = 'admin-tab border-b-2 border-transparent px-3 py-3 text-sm font-semibold text-slate-500');
    tab.className = 'admin-tab border-b-2 border-blue-700 px-3 py-3 text-sm font-bold text-blue-700';
    document.querySelectorAll('.admin-panel').forEach((panel) => panel.classList.add('hidden'));
    document.getElementById(`admin-${tab.dataset.adminTab}`).classList.remove('hidden');
  });
});

document.getElementById('admin-orders').addEventListener('change', (event) => {
  const select = event.target.closest('[data-order-status]');
  if (select) updateOrderStatus(select);
});

document.getElementById('admin-sellers').addEventListener('click', (event) => {
  const button = event.target.closest('[data-seller-action]');
  if (button && window.confirm('Change this seller status?')) {
    // CHECK: backend seller status action endpoint needed
    showError(new Error('Seller status is demo-only until the backend action endpoint is available.'));
  }
});

Promise.all([loadOverview(), loadOrders(), loadSellers(), loadSupport()]);
