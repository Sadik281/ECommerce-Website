import test from 'node:test';
import assert from 'node:assert/strict';

// Provide the browser storage used by the shared frontend modules.
const storage = new Map();
globalThis.sessionStorage = {
  getItem: (key) => storage.get(key) ?? null,
  setItem: (key, value) => storage.set(key, String(value)),
  removeItem: (key) => storage.delete(key),
};
globalThis.window = { location: { search: '?mock=1' } };

const { api } = await import('../js/api.js');
const { addCartItem, loadCatalog } = await import('../js/shop-api.js');

test('catalog combines exact category requests', async () => {
  const products = await loadCatalog({ categories: ['Keyboards', 'Studio audio'] });
  assert.ok(products.length > 0);
  assert.ok(products.every((product) => ['Keyboards', 'Studio audio'].includes(product.category)));
  assert.equal(new Set(products.map((product) => product.id)).size, products.length);
});

test('cart, checkout, order detail and payment demo flow', async () => {
  let cart = await api('/cart');
  assert.equal(cart.items.length, 2);
  await addCartItem(1, 2);
  cart = await api('/cart');
  assert.equal(cart.items.find((item) => item.product_id === 1).quantity, 3);
  await api('/cart/1', { method: 'PUT', body: JSON.stringify({ quantity: 2 }) });
  await api('/cart/2', { method: 'DELETE' });
  cart = await api('/cart');
  assert.equal(cart.items.length, 1);
  assert.equal(cart.total, cart.items[0].price * 2);

  const { orderId } = await api('/checkout', {
    method: 'POST',
    body: JSON.stringify({ name: 'Demo Customer', address: '12 Main Road', city: 'Dhaka', postal_code: '1000' }),
  });
  assert.deepEqual((await api('/cart')).items, []);
  const order = await api('/orders/' + orderId);
  assert.equal(order.status, 'Placed');
  assert.equal(order.items[0].quantity, 2);
  assert.equal((await api('/orders'))[0].id, orderId);
  await api('/orders/' + orderId + '/pay', { method: 'POST' });
  assert.equal((await api('/orders/' + orderId)).status, 'Paid');
  await assert.rejects(api('/checkout', {
    method: 'POST',
    body: JSON.stringify({ name: 'Demo', address: 'Road', city: 'Dhaka', postal_code: '1000' }),
  }), /Cart is empty/);
});

test('demo data is saved across navigation', async () => {
  const reloaded = await import('../js/mocks.js?reload=1');
  assert.equal((await reloaded.handleMockRequest('/orders')).length, 2);
  assert.deepEqual((await reloaded.handleMockRequest('/cart')).items, []);
});

test('admin stats and products mock endpoints work', async () => {
  const stats = await api('/admin/stats');
  assert.equal(typeof stats.totalUsers, 'number');
  assert.equal(typeof stats.totalProducts, 'number');
  assert.equal(typeof stats.totalOrders, 'number');
  assert.equal(typeof stats.totalRevenue, 'number');

  const products = await api('/admin/products');
  assert.ok(Array.isArray(products) && products.length > 0);
});
