import { api } from './api.js';
import { requireSeller } from './auth.js';
import { renderNavbar } from './navbar.js?v=3';

requireSeller();
renderNavbar();

const options = document.getElementById('product-options');
const nameInput = document.getElementById('bundle-name');
const priceInput = document.getElementById('bundle-price');
const submitButton = document.getElementById('bundle-submit');
const sumElement = document.getElementById('product-sum');
const savingsElement = document.getElementById('savings');
const errorMessage = document.getElementById('bundle-error');
const successMessage = document.getElementById('bundle-success');
let products = [];

async function loadProducts() {
  try {
    const me = await api('/users/me');
    const allProducts = await api('/products');
    // CHECK: backend should support ?mine=true
    products = allProducts.filter((product) => String(product.seller_id) === String(me.id));
    if (products.length === 0) {
      options.textContent = 'No products yet';
      updateTotals();
      return;
    }
    options.innerHTML = '';
    products.forEach((product) => {
      const label = document.createElement('label');
      label.className = 'flex items-center gap-2';
      label.innerHTML = `
        <input type="checkbox" value="${product.id}" data-price="${product.price}" class="h-4 w-4">
        <span>${escapeHtml(product.name)} - ৳${Number(product.price).toLocaleString('en-US')}</span>`;
      options.appendChild(label);
    });
  } catch (error) {
    options.textContent = error.message;
  }
  updateTotals();
}

function escapeHtml(value) {
  const element = document.createElement('div');
  element.textContent = value == null ? '' : value;
  return element.innerHTML;
}

function selectedProducts() {
  return [...options.querySelectorAll('input[type="checkbox"]:checked')];
}

function updateTotals() {
  const selected = selectedProducts();
  const sum = selected.reduce((total, input) => total + Number(input.dataset.price || 0), 0);
  const bundlePrice = Number(priceInput.value);
  const savings = bundlePrice > 0 ? sum - bundlePrice : sum;

  sumElement.textContent = `৳${sum.toLocaleString('en-US')}`;
  savingsElement.textContent = `৳${savings.toLocaleString('en-US')}`;

  const valid = nameInput.value.trim().length > 0
    && selected.length >= 2
    && bundlePrice > 0
    && bundlePrice < sum;
  submitButton.disabled = !valid;
  if (selected.length > 0 && bundlePrice > 0 && bundlePrice >= sum) {
    errorMessage.textContent = 'Bundle price must be lower than the selected product sum';
  } else if (selected.length > 0 && selected.length < 2) {
    errorMessage.textContent = 'Choose at least 2 products';
  } else {
    errorMessage.textContent = '';
  }
}

document.getElementById('bundle-form').addEventListener('input', updateTotals);

document.getElementById('bundle-form').addEventListener('submit', async (event) => {
  event.preventDefault();
  const selected = selectedProducts();
  const sum = selected.reduce((total, input) => total + Number(input.dataset.price || 0), 0);
  const bundlePrice = Number(priceInput.value);

  if (selected.length < 2) {
    errorMessage.textContent = 'Choose at least 2 products';
    return;
  }
  if (!(bundlePrice > 0) || bundlePrice >= sum) {
    errorMessage.textContent = 'Bundle price must be lower than the selected product sum';
    return;
  }

  submitButton.disabled = true;
  successMessage.textContent = '';
  try {
    await api('/bundles', {
      method: 'POST',
      body: JSON.stringify({
        name: nameInput.value.trim(),
        bundle_price: bundlePrice,
        product_ids: selected.map((input) => input.value)
      })
    });
    successMessage.textContent = 'Bundle created successfully';
    document.getElementById('bundle-form').reset();
    updateTotals();
  } catch (error) {
    errorMessage.textContent = error.message;
  } finally {
    submitButton.disabled = false;
  }
});

loadProducts();
