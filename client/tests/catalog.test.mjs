import test from 'node:test';
import assert from 'node:assert/strict';

globalThis.sessionStorage = { getItem: () => null, setItem: () => {} };
globalThis.localStorage = { getItem: () => null };
globalThis.window = { location: { search: '?mock=0' } };

const requests = [];
const products = Array.from({ length: 27 }, (_, index) => ({
  id: index + 1, category: index < 14 ? 'Books' : 'Electronics', price: index + 1,
}));
globalThis.fetch = async (url) => {
  const params = new URL(url).searchParams;
  const category = params.get('category');
  const page = Number(params.get('page'));
  requests.push({ category, page });
  const filtered = products.filter((product) => !category || product.category === category);
  if (new URL(url).pathname === '/api/products/count') {
    return {
      ok: true,
      text: async () => JSON.stringify({ total: filtered.length }),
    };
  }
  return {
    ok: true,
    text: async () => JSON.stringify(filtered.slice((page - 1) * 12, page * 12)),
  };
};

const { loadCatalog } = await import('../js/shop-api.js');

test('loads every 12-row API page for each selected category', async () => {
  const result = await loadCatalog({ categories: ['Books', 'Electronics'] });
  assert.equal(result.length, 27);
  assert.deepEqual(requests.filter((r) => r.category === 'Books').map((r) => r.page).filter((page) => page > 0), [1, 2]);
  assert.deepEqual(requests.filter((r) => r.category === 'Electronics').map((r) => r.page).filter((page) => page > 0), [1, 2]);
});
