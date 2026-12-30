import { api } from './api.js';

export function addCartItem(productId, quantity = 1) {
  return api('/cart', {
    method: 'POST',
    body: JSON.stringify({ productId: Number(productId), quantity: Number(quantity) }),
  });
}

export function cartProductId(item) {
  return Number(item.productId ?? item.product_id);
}

// The products endpoint returns up to 12 rows per request and no total count.
// Read its pages before applying global sorting or combining categories.
export async function loadCatalog(filters = {}) {
  const categories = filters.categories?.length ? filters.categories : [''];
  const groups = await Promise.all(categories.map(async (category) => {
    const rows = [];
    for (let page = 1; ; page++) {
      const params = new URLSearchParams({ page: String(page) });
      if (category) params.set('category', category);
      for (const key of ['search', 'minPrice', 'maxPrice', 'sort']) {
        if (filters[key]) params.set(key, filters[key]);
      }
      const countParams = new URLSearchParams();
      if (category) countParams.set('category', category);
      for (const key of ['search', 'minPrice', 'maxPrice']) {
        if (filters[key]) countParams.set(key, filters[key]);
      }
      const countData = await api('/products/count?' + countParams.toString());
      const total = Number(countData.total) || 0;
      const data = await api('/products?' + params.toString());
      const batch = Array.isArray(data) ? data : data.products || [];
      rows.push(...batch);
      if (page >= Math.ceil(total / 12)) break;
    }
    return rows;
  }));
  return [...new Map(groups.flat().map((product) => [product.id, product])).values()];
}

export function dateLabel(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '—' : date.toLocaleString();
}

export function escapeText(value) {
  return String(value ?? '').replace(/[&<>"']/g, (character) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[character]);
}
