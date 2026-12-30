// js/product.js
// Powers product.html (reads ?id= from URL and shows frequently bought together).

import { api, formatBDT, showToast } from './api.js';
import { isLoggedIn } from './auth.js';
import { updateCartBadge } from './navbar.js?v=3';
import { addCartItem } from './shop-api.js';
import { productArt, wireProductImages } from './product-art.js';
import { getStockBadge, renderProductCard, wireAddToCartButtons } from './product-card.js';
import { toggleWishlist } from './wishlist.js';

const statusEl = document.getElementById('product-status');
const detailEl = document.getElementById('product-detail');
const wishlistToggle = document.getElementById('wishlist-toggle');
const mediaEl = document.getElementById('product-media');
const catEl = document.getElementById('product-category');
const stockBadgeEl = document.getElementById('product-stock-badge');
const nameEl = document.getElementById('product-name');
const metaEl = document.getElementById('product-meta');
const priceEl = document.getElementById('product-price');
const descEl = document.getElementById('product-description');
const qtyInput = document.getElementById('qty-input');
const addBtn = document.getElementById('add-to-cart-btn');
const fbtSection = document.getElementById('fbt-section');
const fbtGrid = document.getElementById('fbt-grid');

const params = new URLSearchParams(window.location.search);
const productId = Number(params.get('id'));

let currentProduct = null;

async function loadProduct() {
  if (!productId) {
    statusEl.textContent = 'Invalid product ID.';
    statusEl.className = 'text-sm text-red-600 font-medium py-14 text-center jontro-card';
    return;
  }

  try {
    const product = await api(`/products/${productId}`);
    currentProduct = product;

    document.title = `${product.name} — Jontro`;
    catEl.textContent = product.category || 'Desk gear';

    const badge = getStockBadge(product.stock);
    stockBadgeEl.textContent = (Number(product.stock) || 0) > 0 ? 'In stock' : 'Out of stock';
    stockBadgeEl.className = `text-xs font-semibold px-2.5 py-0.5 rounded-full ${badge.cls}`;

    nameEl.textContent = product.name;
    metaEl.textContent = `★ ${(Number(product.rating) || 4.8).toFixed(1)} (${product.reviews || 40} reviews) · ${product.spec || 'Verified BD seller'}`;
    priceEl.textContent = formatBDT(product.price);
    descEl.textContent = product.description || 'Verified Bangladeshi desk gear and studio hardware.';

    mediaEl.innerHTML = productArt(product);
    if (product.image_url) {
      const image = document.createElement('img');
      image.src = product.image_url;
      image.alt = product.name;
      image.className = 'w-full h-full object-cover';
      image.dataset.artCategory = product.category || '';
      mediaEl.replaceChildren(image);
      wireProductImages(mediaEl);
    }

    const stock = Number(product.stock) || 0;
    qtyInput.max = String(Math.max(1, stock));
    if (stock <= 0) {
      addBtn.disabled = true;
      addBtn.textContent = 'Out of stock';
      qtyInput.disabled = true;
    }

    statusEl.classList.add('hidden');
    detailEl.classList.remove('hidden');

    loadFrequentlyBought();
  } catch (err) {
    statusEl.textContent = err.message || 'Cannot reach server.';
    statusEl.className = 'text-sm text-red-600 font-medium py-14 text-center jontro-card';
  }
}

async function loadFrequentlyBought() {
  try {
    const related = await api(`/products/${productId}/frequently-bought`);
    const list = Array.isArray(related) ? related.slice(0, 3) : [];
    if (!list.length) return;

    fbtGrid.innerHTML = list.map(renderProductCard).join('');
    wireAddToCartButtons(fbtGrid);
    fbtSection.classList.remove('hidden');
  } catch {
    // Keep section hidden if endpoint is empty or unavailable
  }
}

addBtn.addEventListener('click', async () => {
  if (!currentProduct) return;

  if (!isLoggedIn()) {
    showToast('Please sign in to add items to your cart.', 'info');
    setTimeout(() => {
      window.location.href = 'login.html';
    }, 700);
    return;
  }

  const quantity = Math.max(1, Number(qtyInput.value) || 1);
  addBtn.disabled = true;
  const orig = addBtn.textContent;
  addBtn.textContent = 'Adding...';

  try {
    await addCartItem(currentProduct.id, quantity);
    await updateCartBadge();
    showToast('Added to cart!');
  } catch (err) {
    showToast(err.message || 'Could not add to cart.', 'error');
  } finally {
    addBtn.disabled = false;
    addBtn.textContent = orig;
  }
});

wishlistToggle?.addEventListener('click', async () => {
  if (!currentProduct) return;
  try {
    const saved = await toggleWishlist(currentProduct);
    wishlistToggle.textContent = saved ? '♥ Saved' : '♡ Save';
  } catch (err) {
    showToast(err.message || 'Could not update wishlist.', 'error');
  }
});

loadProduct();
