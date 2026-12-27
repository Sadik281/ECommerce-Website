import { api, formatBDT } from './api.js';
import { cartProductId } from './shop-api.js';
import { startPrivatePage, statusMessage, summaryLine } from './shop-view.js';
import { getRole } from './auth.js';

const form = document.getElementById('checkout-form');
const submit = document.getElementById('place-order');
const errorEl = document.getElementById('form-error');

async function loadCheckout() {
  if (getRole() !== 'customer') {
    statusMessage('Checkout is available to customer accounts.', true);
    return;
  }
  const cart = await api('/cart');
  if (!cart.items?.length) {
    statusMessage('Your cart is empty. Add items before checkout.');
    return;
  }
  const list = document.getElementById('checkout-items');
  cart.items.forEach((item) => list.append(summaryLine(item.name, item.quantity, Number(item.price) * Number(item.quantity))));
  document.getElementById('checkout-total').textContent = formatBDT(cart.total);
  document.getElementById('checkout-layout').hidden = false;
  statusMessage('');
}

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  if (submit.disabled) return;
  const data = Object.fromEntries(new FormData(form));
  for (const key of Object.keys(data)) data[key] = String(data[key]).trim();
  if (Object.values(data).some((value) => !value)) {
    errorEl.textContent = 'Please complete every shipping field.';
    errorEl.hidden = false;
    return;
  }
  submit.disabled = true;
  submit.textContent = 'Placing order…';
  errorEl.hidden = true;
  try {
    const result = await api('/checkout', { method: 'POST', body: JSON.stringify(data) });
    if (!result?.orderId) throw new Error('The server did not return an order ID. Check order history before trying again.');
    window.location.href = 'confirmation.html?id=' + encodeURIComponent(result.orderId);
  } catch (error) {
    errorEl.textContent = error.message;
    errorEl.hidden = false;
    submit.disabled = false;
    submit.textContent = 'Place order';
  }
});

if (startPrivatePage()) loadCheckout().catch((error) => statusMessage(error.message, true));
