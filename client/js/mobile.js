import { api } from './api.js';
import { renderCompactProductCard, wireAddToCartButtons } from './product-card.js';

const grid = document.getElementById('mobile-grid');
const status = document.getElementById('mobile-status');
let products = [];

function render(category = '') {
  const filtered = category
    ? products.filter((product) => String(product.category).toLowerCase() === category.toLowerCase())
    : products;
  grid.innerHTML = filtered.slice(0, 12).map(renderCompactProductCard).join('');
  status.textContent = filtered.length ? '' : 'No products found.';
  wireAddToCartButtons(grid);
}

document.getElementById('mobile-categories').addEventListener('click', (event) => {
  const button = event.target.closest('[data-category]');
  if (!button) return;
  document.querySelectorAll('#mobile-categories [data-category]').forEach((item) => {
    item.className = 'shrink-0 rounded-full border border-slate-200 bg-white px-3 py-2 text-xs font-bold';
  });
  button.className = 'shrink-0 rounded-full bg-slate-900 px-3 py-2 text-xs font-bold text-white';
  render(button.dataset.category || '');
});

async function load() {
  status.textContent = 'Loading products...';
  try {
    const data = await api('/products');
    products = Array.isArray(data) ? data : data.products || [];
    render();
  } catch (error) {
    status.textContent = error.message;
  }
}

load();
