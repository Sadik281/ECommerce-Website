import { api, formatBDT } from './api.js';
import { getRole, requireLogin } from './auth.js';
import { renderNavbar } from './navbar.js?v=3';

requireLogin();
renderNavbar();
if (getRole() !== 'admin') window.location.href = 'index.html';

function card(label, value, tone='text-slate-900') {
  return `<div class="jontro-card p-5"><p class="text-xs font-semibold text-slate-500">${label}</p><p class="mt-2 text-2xl font-extrabold ${tone}">${value}</p></div>`;
}

const stats = await api('/admin/stats');
document.getElementById('stats').innerHTML =
  card('Users', stats.users) + card('Catalog SKUs', stats.products) + card('Orders', stats.orders) +
  card('Revenue', formatBDT(stats.revenue), 'text-emerald-700') + card('Low stock', stats.low_stock, 'text-amber-700');

const users = await api('/admin/users');
document.getElementById('users').innerHTML = users.slice(0, 8).map((u) =>
  `<div class="rounded-lg border border-slate-200 p-3"><p class="font-semibold">${u.name}</p><p class="text-xs text-slate-500">${u.email} · ${u.role}</p></div>`
).join('');

const orders = await api('/admin/orders');
document.getElementById('orders').innerHTML = orders.slice(0, 8).map((o) =>
  `<div class="rounded-lg border border-slate-200 p-3 flex justify-between gap-3"><div><p class="font-semibold">#${o.id} · ${o.customer_name}</p><p class="text-xs text-slate-500">${o.status}</p></div><strong>${formatBDT(o.total)}</strong></div>`
).join('');

const products = await api('/admin/products');
document.getElementById('products').innerHTML = products.slice(0, 20).map((p) =>
  `<div class="grid min-w-[620px] grid-cols-[1fr_100px_90px_90px] gap-3 rounded-lg border border-slate-200 p-3"><strong>${p.name}</strong><span>${p.category}</span><span>${formatBDT(p.price)}</span><span>${p.stock} units</span></div>`
).join('');
