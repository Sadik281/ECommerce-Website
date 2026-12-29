import { api, formatBDT } from './api.js';

const mount = document.getElementById('mobile-products');
const search = document.getElementById('mobile-search');
let products = [];

function render() {
  const term = search.value.trim().toLowerCase();
  mount.innerHTML = products.filter((p) => p.name.toLowerCase().includes(term)).slice(0, 8).map((p) =>
    `<article class="jontro-card p-4"><div class="h-40 rounded-xl bg-slate-100"></div><p class="mt-3 text-xs font-semibold text-emerald-700">${p.stock > 0 ? 'In stock' : 'Out of stock'}</p><h3 class="mt-1 font-bold">${p.name}</h3><div class="mt-3 flex items-center justify-between"><strong>${formatBDT(p.price)}</strong><a href="product.html?id=${p.id}" class="rounded-lg bg-blue-700 px-3 py-2 text-sm font-semibold text-white">View</a></div></article>`
  ).join('');
}

products = await api('/products');
render();
search.addEventListener('input', render);
