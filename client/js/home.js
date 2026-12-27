// js/home.js
// Powers index.html (Homepage & Discovery).

import { api, showToast } from './api.js';
import { isLoggedIn } from './auth.js';
import { updateCartBadge } from './navbar.js';
import { renderProductCard, wireAddToCartButtons } from './product-card.js';

const gridEl = document.getElementById('featured-grid');
const statusEl = document.getElementById('featured-status');
const seeAllLink = document.getElementById('see-all-link');
const pillsContainer = document.getElementById('category-pills');
const addHeroKitBtn = document.getElementById('add-hero-kit-btn');

let allProducts = [];

function showStatus(message, isError = false) {
  statusEl.textContent = message;
  statusEl.className = `text-sm py-10 text-center ${
    isError ? 'text-red-600 font-medium' : 'text-slate-500'
  }`;
  statusEl.classList.remove('hidden');
}

function renderFeatured(category = '') {
  const filtered = category
    ? allProducts.filter((p) => (p.category || '').toLowerCase() === category.toLowerCase())
    : allProducts;

  // Show up to 8 featured products on the home page
  const featured = filtered.slice(0, 8);

  if (!featured.length) {
    gridEl.innerHTML = '';
    showStatus('No products found in this category.');
    return;
  }

  statusEl.classList.add('hidden');
  gridEl.innerHTML = featured.map(renderProductCard).join('');
  wireAddToCartButtons(gridEl);
}

async function loadProducts() {
  showStatus('Loading...');
  try {
    const data = await api('/products');
    allProducts = Array.isArray(data) ? data : data.products || [];
    if (seeAllLink && allProducts.length > 0) {
      seeAllLink.textContent = `See all ${allProducts.length} products`;
    }
    renderFeatured('');
  } catch (err) {
    gridEl.innerHTML = '';
    showStatus(err.message || 'Cannot reach server.', true);
  }
}

// Category pill toggle
if (pillsContainer) {
  pillsContainer.addEventListener('click', (e) => {
    const pill = e.target.closest('.cat-pill');
    if (!pill) return;

    const category = pill.getAttribute('data-category') || '';

    pillsContainer.querySelectorAll('.cat-pill').forEach((btn) => {
      btn.className =
        'cat-pill h-9 px-4 rounded-full text-xs font-semibold bg-white border border-slate-200 text-slate-700 hover:border-slate-300 shrink-0 transition';
    });
    pill.className =
      'cat-pill h-9 px-4 rounded-full text-xs font-semibold bg-slate-900 text-white shrink-0 transition';

    renderFeatured(category);
  });
}

// Hero "Add kit · ৳64,400" button adds the 3 featured kit items (IDs 1, 2, 3)
if (addHeroKitBtn) {
  addHeroKitBtn.addEventListener('click', async () => {
    if (!isLoggedIn()) {
      showToast('Please sign in to add the desk kit to your cart.', 'info');
      setTimeout(() => {
        window.location.href = 'login.html';
      }, 700);
      return;
    }

    const kitIds = allProducts.slice(0, 3).map((p) => p.id);
    if (!kitIds.length) return;

    addHeroKitBtn.disabled = true;
    const orig = addHeroKitBtn.textContent;
    addHeroKitBtn.textContent = 'Adding kit...';

    try {
      for (const productId of kitIds) {
        await api('/cart/items', {
          method: 'POST',
          body: JSON.stringify({ product_id: productId, quantity: 1 }),
        });
      }
      await updateCartBadge();
      showToast('Desk kit added to cart!');
    } catch (err) {
      showToast(err.message || 'Could not add kit to cart.', 'error');
    } finally {
      addHeroKitBtn.disabled = false;
      addHeroKitBtn.textContent = orig;
    }
  });
}

loadProducts();
