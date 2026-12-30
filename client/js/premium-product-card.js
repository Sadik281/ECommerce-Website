// js/product-card.js
// Shared Jontro product card renderer matching the design PDFs.

import { api, formatBDT, showToast } from './api.js';
import { isLoggedIn } from './auth.js';
import { updateCartBadge } from './navbar.js?v=4';
import { addCartItem, escapeText } from './shop-api.js';
import { productArt, wireProductImages } from './product-art.js';
import { toggleWishlist } from './wishlist.js';

const CATEGORY_TINTS = {
  Keyboards: 'bg-indigo-50/75',
  'Studio audio': 'bg-slate-100',
  'Task lighting': 'bg-amber-50/85',
  'USB-C docks': 'bg-emerald-50/75',
  'Desk mats': 'bg-slate-100',
};


export function getStockBadge(stock) {
  const qty = Number(stock) || 0;
  if (qty <= 0) {
    return {
      text: 'Out of stock',
      cls: 'bg-red-50 text-red-600',
    };
  }
  if (qty < 5) {
    return {
      text: `${qty} left`,
      cls: 'bg-amber-50 text-amber-700',
    };
  }
  return {
    text: 'In stock',
    cls: 'bg-emerald-50 text-emerald-700',
  };
}

export function renderProductCard(product) {
  const tint = product.bg_tint || CATEGORY_TINTS[product.category] || 'bg-slate-100';
  const badge = getStockBadge(product.stock);
  const outOfStock = (Number(product.stock) || 0) <= 0;
  const rating = product.rating ? Number(product.rating).toFixed(1) : '4.8';
  const reviews = product.reviews || 40;
  const spec = product.spec || 'Verified BD';

  const media = product.image_url
    ? `<img src="${escapeText(product.image_url)}" alt="${escapeText(product.name)}" data-art-category="${escapeText(product.category)}" class="w-full h-full object-cover rounded-lg" />`
    : productArt(product);

  return `
    <article class="premium-product-card">
      <button type="button" data-wishlist="${product.id}" aria-label="Save ${escapeText(product.name)}" class="premium-wishlist">♥</button>
      <a href="product.html?id=${product.id}" class="premium-product-media ${tint}">
        ${media}
      </a>
      <div class="premium-product-info">
        <span class="premium-product-brand">JONTRO SELECT · ${escapeText(product.category || 'DESK GEAR')}</span>
        <a href="product.html?id=${product.id}" class="premium-product-name">${escapeText(product.name)}</a>
        <p class="premium-product-meta">★ ${rating} (${reviews}) · ${escapeText(spec)} · ${badge.text}</p>
        <div class="premium-product-bottom">
          <span class="premium-product-price">${formatBDT(product.price)}</span>
        <button
          type="button"
          data-add-to-cart="${product.id}"
          ${outOfStock ? 'disabled' : ''}
          class="premium-quick-add"
        >
          ${outOfStock ? 'Sold out' : 'Quick add'}
        </button>
        </div>
      </div>
    </article>
  `;
}

/**
 * Attach click handlers to all [data-add-to-cart] buttons inside container.
 */
export function wireAddToCartButtons(container) {
  if (!container) return;
  wireProductImages(container);
  container.querySelectorAll('[data-wishlist]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const id = Number(btn.dataset.wishlist);
      const name = btn.closest('article')?.querySelector('.premium-product-name')?.textContent?.trim() || `Product ${id}`;
      try {
        await toggleWishlist({ id, name, category: '' });
        btn.classList.toggle('active');
      } catch (err) {
        showToast(err.message || 'Could not update wishlist.', 'error');
      }
    });
  });
  container.querySelectorAll('[data-add-to-cart]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const productId = Number(btn.getAttribute('data-add-to-cart'));
      if (!productId) return;

      if (!isLoggedIn()) {
        showToast('Please sign in to add items to your cart.', 'info');
        setTimeout(() => {
          window.location.href = 'login.html';
        }, 700);
        return;
      }

      const originalText = btn.textContent;
      btn.disabled = true;
      btn.textContent = 'Adding...';

      try {
        await addCartItem(productId);
        await updateCartBadge();
        showToast('Added to cart!');
      } catch (err) {
        showToast(err.message || 'Could not add to cart.', 'error');
      } finally {
        btn.disabled = false;
        btn.textContent = originalText;
      }
    });
  });
}
