import { api, MOCK } from './api.js';
import { isLoggedIn } from './auth.js';

const KEY = 'jontro-wishlist';

export function getLocalWishlist() {
  try {
    return JSON.parse(localStorage.getItem(KEY) || '[]');
  } catch {
    return [];
  }
}

function saveLocal(items) {
  localStorage.setItem(KEY, JSON.stringify(items));
}

export async function getWishlist() {
  if (!isLoggedIn() || MOCK) return getLocalWishlist();
  try {
    return await api('/wishlist');
  } catch {
    return getLocalWishlist();
  }
}

export async function toggleWishlist(product) {
  const id = Number(product.id);
  if (!id) return false;
  if (!isLoggedIn()) {
    window.location.href = 'login.html';
    return false;
  }
  if (MOCK) {
    const items = getLocalWishlist();
    const exists = items.some((item) => Number(item.id) === id);
    saveLocal(exists ? items.filter((item) => Number(item.id) !== id) : [...items, {
      id,
      name: product.name,
      category: product.category,
    }]);
    window.dispatchEvent(new Event('jontro:wishlist-change'));
    return !exists;
  }
  const items = await getWishlist();
  const exists = items.some((item) => Number(item.id) === id);
  if (exists) {
    await api(`/wishlist/${id}`, { method: 'DELETE' });
  } else {
    await api('/wishlist', {
      method: 'POST',
      body: JSON.stringify({ productId: id }),
    });
  }
  window.dispatchEvent(new Event('jontro:wishlist-change'));
  return !exists;
}
