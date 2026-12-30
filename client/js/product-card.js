// js/product-card.js
// Shared Jontro product card renderer matching the design PDFs.

import { api, formatBDT, showToast } from './api.js';
import { isLoggedIn } from './auth.js';
import { updateCartBadge } from './navbar.js';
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
    <article class="jontro-card jontro-card-hover relative p-4 flex flex-col">
      <button type="button" data-wishlist="${product.id}" aria-label="Save ${escapeText(product.name)}" class="absolute right-3 top-3 z-10 rounded-full bg-white/90 p-2 text-slate-700 shadow-sm hover:text-blue-700">♥</button>
      <a href="product.html?id=${product.id}" class="relative block rounded-xl ${tint} h-40 mb-4 flex items-center justify-center overflow-hidden">
        ${media}
      </a>

      <div class="flex items-center justify-between gap-2 mb-1.5">
        <span class="text-xs font-medium text-slate-500">${escapeText(product.category || 'Desk gear')}</span>
        <span class="px-2 py-0.5 rounded-full text-[11px] font-semibold ${badge.cls}">${badge.text}</span>
      </div>

      <a href="product.html?id=${product.id}" class="text-sm font-bold text-slate-900 hover:text-blue-700 transition-colors leading-snug mb-1 line-clamp-1">
        ${escapeText(product.name)}
      </a>

      <p class="text-xs text-slate-500 mb-4">
        <span class="text-slate-700">★ ${rating}</span> (${reviews}) · ${escapeText(spec)}
      </p>

      <div class="mt-auto flex items-center justify-between gap-2">
        <span class="text-lg font-extrabold tracking-tight text-slate-900">${formatBDT(product.price)}</span>
        <button
          type="button"
          data-add-to-cart="${product.id}"
          ${outOfStock ? 'disabled' : ''}
          class="h-8 px-3.5 rounded-lg text-xs font-semibold transition ${
            outOfStock
              ? 'bg-slate-100 text-slate-400 cursor-not-allowed'
              : 'bg-blue-700 hover:bg-blue-800 text-white'
          }"
        >
          ${outOfStock ? 'Sold out' : 'Add to cart'}
        </button>
      </div>
    </article>
  `;
}

export function renderCompactProductCard(product) {
  const card = renderProductCard(product);
  return card
    .replace('jontro-card jontro-card-hover p-4', 'jontro-card jontro-card-hover compact-card')
    .replace('block rounded-xl ', 'compact-media block rounded-xl ')
    .replace('h-40 mb-4', 'mb-3')
    .replace(/text-lg font-extrabold/g, 'compact-price text-base font-extrabold')
    .replace('h-8 px-3.5', 'h-8 px-2.5');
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
      const name = btn.closest('article')?.querySelector('a.text-sm')?.textContent?.trim() || `Product ${id}`;
      try {
        await toggleWishlist({ id, name, category: '' });
        btn.classList.toggle('text-blue-700');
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
