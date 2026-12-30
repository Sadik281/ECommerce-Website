import { api, formatBDT } from './api.js';
import { cartProductId, escapeText } from './shop-api.js';
import { startPrivatePage, statusMessage, thumbnail } from './shop-view.js';
import { updateCartBadge } from './navbar.js?v=3';

const layout = document.getElementById('cart-layout');
const list = document.getElementById('cart-items');
let busy = false;

async function renderCart() {
  const cart = await api('/cart');
  const items = Array.isArray(cart.items) ? cart.items : [];
  list.replaceChildren();
  if (!items.length) {
    layout.hidden = true;
    statusMessage('Your cart is empty. Visit the catalog to add products.');
    const link = document.createElement('a');
    link.href = 'products.html';
    link.className = 'shop-primary';
    link.textContent = 'Browse catalog';
    list.replaceChildren();
    document.getElementById('shop-status').append(document.createElement('br'), link);
    list.parentElement.hidden = true;
    return;
  }
  statusMessage('');
  layout.hidden = false;
  for (const item of items) {
    const id = cartProductId(item);
    const row = document.createElement('article');
    row.className = 'shop-item';
    row.append(thumbnail(item.image_url, item));
    const info = document.createElement('div');
    info.className = 'shop-item-info';
    info.innerHTML = '<h3><a href="product.html?id=' + id + '">' + escapeText(item.name) + '</a></h3>' +
      '<p class="shop-muted">' + formatBDT(item.price) + ' each · ' + Number(item.stock) + ' in stock</p>';
    const controls = document.createElement('div');
    controls.className = 'shop-stack';
    controls.innerHTML = '<label>Quantity <input class="shop-quantity" type="number" min="1" step="1" max="' +
      Number(item.stock) + '" value="' + Number(item.quantity) + '" aria-label="Quantity"></label>' +
      '<div><button class="shop-secondary" data-update>Update</button> <button class="shop-text-button" data-remove>Remove</button></div>';
    controls.dataset.productId = String(id);
    row.append(info, controls);
    list.append(row);
  }
  document.getElementById('cart-total').textContent = formatBDT(cart.total);
}

list.addEventListener('click', async (event) => {
  const button = event.target.closest('button');
  if (!button || busy) return;
  const controls = button.closest('[data-product-id]');
  if (!controls) return;
  const id = Number(controls.dataset.productId);
  const input = controls.querySelector('input');
  if (button.hasAttribute('data-update') && (!input.reportValidity() || !Number.isInteger(Number(input.value)))) return;
  busy = true;
  list.querySelectorAll('button').forEach((el) => { el.disabled = true; });
  try {
    if (button.hasAttribute('data-remove')) {
      await api('/cart/' + id, { method: 'DELETE' });
    } else {
      await api('/cart/' + id, { method: 'PUT', body: JSON.stringify({ quantity: Number(input.value) }) });
    }
    await renderCart();
    await updateCartBadge();
  } catch (error) {
    statusMessage(error.message, true);
  } finally {
    busy = false;
    list.querySelectorAll('button').forEach((el) => { el.disabled = false; });
  }
});

if (startPrivatePage()) {
  renderCart().catch((error) => statusMessage(error.message, true));
}
