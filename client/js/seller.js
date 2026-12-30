import { api } from './api.js';
import { requireSeller } from './auth.js';
import { renderNavbar } from './navbar.js?v=3';

requireSeller();
renderNavbar();

const form = document.getElementById('product-form');
const rows = document.getElementById('product-rows');
const status = document.getElementById('table-status');
const table = document.getElementById('products-table');
const cancelEdit = document.getElementById('cancel-edit');
let currentUserId = null;
let products = [];
let editingId = null;

async function loadSellerProducts() {
  status.textContent = 'Loading...';
  table.classList.add('hidden');
  try {
    const me = await api('/users/me');
    currentUserId = me.id;
    const allProducts = await api('/products');
    // CHECK: backend should support ?mine=true
    products = allProducts.filter((product) => String(product.seller_id) === String(currentUserId));
    renderProducts();
  } catch (error) {
    status.textContent = error.message;
  }
}

function renderProducts() {
  rows.innerHTML = '';
  if (products.length === 0) {
    status.textContent = 'No products yet';
    table.classList.add('hidden');
    return;
  }
  status.textContent = '';
  table.classList.remove('hidden');

  products.forEach((product) => {
    const stock = Number(product.stock || 0);
    const row = document.createElement('tr');
    row.className = stock < 5 ? 'bg-amber-50' : '';
    row.innerHTML = `
      <td class="px-2 py-3 break-words">${escapeHtml(product.name)}</td>
      <td class="px-2 py-3">৳${Number(product.price).toLocaleString('en-US')}</td>
      <td class="px-2 py-3"><input type="number" min="0" step="1" value="${stock}" data-stock-id="${product.id}" class="w-full max-w-20 border border-slate-300 rounded-lg px-2 py-1 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"></td>
      <td class="px-2 py-3">
        <div class="flex flex-col gap-1 sm:flex-row">
          <button type="button" data-edit-id="${product.id}" class="rounded-lg border border-slate-300 px-2 py-1 text-blue-600 hover:bg-slate-50">Edit</button>
          <button type="button" data-delete-id="${product.id}" class="rounded-lg border border-slate-300 px-2 py-1 text-red-600 hover:bg-slate-50">Delete</button>
        </div>
      </td>`;
    rows.appendChild(row);
  });
}

function escapeHtml(value) {
  const element = document.createElement('div');
  element.textContent = value == null ? '' : value;
  return element.innerHTML;
}

function resetForm() {
  editingId = null;
  form.reset();
  document.getElementById('form-title').textContent = 'Add product';
  document.getElementById('save-button').textContent = 'Add product';
  cancelEdit.classList.add('hidden');
  document.querySelectorAll('[id$="-error"]').forEach((element) => { element.textContent = ''; });
  document.getElementById('product-message').textContent = '';
}

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  document.querySelectorAll('[id$="-error"]').forEach((element) => { element.textContent = ''; });
  const name = document.getElementById('name').value.trim();
  const price = Number(document.getElementById('price').value);
  const stock = Number(document.getElementById('stock').value);
  let valid = true;
  if (!name) { document.getElementById('name-error').textContent = 'Name is required'; valid = false; }
  if (!(price > 0)) { document.getElementById('price-error').textContent = 'Price must be positive'; valid = false; }
  if (!(stock >= 0)) { document.getElementById('stock-error').textContent = 'Stock must be 0 or more'; valid = false; }
  if (!valid) return;

  const body = {
    name,
    description: document.getElementById('description').value.trim(),
    price,
    category: document.getElementById('category').value.trim(),
    stock,
    image_url: document.getElementById('image-url').value.trim()
  };
  const message = document.getElementById('product-message');
  try {
    if (editingId) {
      await api(`/products/${editingId}`, { method: 'PUT', body: JSON.stringify(body) });
      message.textContent = 'Product updated';
    } else {
      await api('/products', { method: 'POST', body: JSON.stringify(body) });
      message.textContent = 'Product added';
    }
    message.className = 'text-green-600 md:col-span-2';
    resetForm();
    await loadSellerProducts();
  } catch (error) {
    message.textContent = error.message;
    message.className = 'text-red-600 md:col-span-2';
  }
});

rows.addEventListener('click', async (event) => {
  const editButton = event.target.closest('[data-edit-id]');
  const deleteButton = event.target.closest('[data-delete-id]');
  if (editButton) {
    const product = products.find((item) => String(item.id) === editButton.dataset.editId);
    if (!product) return;
    editingId = product.id;
    document.getElementById('name').value = product.name || '';
    document.getElementById('price').value = product.price || '';
    document.getElementById('stock').value = product.stock || 0;
    document.getElementById('category').value = product.category || '';
    document.getElementById('image-url').value = product.image_url || '';
    document.getElementById('description').value = product.description || '';
    document.getElementById('form-title').textContent = 'Edit product';
    document.getElementById('save-button').textContent = 'Save changes';
    cancelEdit.classList.remove('hidden');
  }
  if (deleteButton && window.confirm('Delete this product?')) {
    try {
      await api(`/products/${deleteButton.dataset.deleteId}`, { method: 'DELETE' });
      await loadSellerProducts();
    } catch (error) {
      document.getElementById('product-message').textContent = error.message;
    }
  }
});

rows.addEventListener('change', async (event) => {
  const input = event.target.closest('[data-stock-id]');
  if (!input) return;
  const product = products.find((item) => String(item.id) === input.dataset.stockId);
  const stock = Number(input.value);
  if (!product || !(stock >= 0)) return;
  try {
    await api(`/products/${product.id}`, {
      method: 'PUT',
      body: JSON.stringify({ ...product, stock })
    });
    await loadSellerProducts();
  } catch (error) {
    document.getElementById('product-message').textContent = error.message;
  }
});

cancelEdit.addEventListener('click', resetForm);
loadSellerProducts();
