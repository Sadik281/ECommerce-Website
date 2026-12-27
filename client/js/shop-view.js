import { formatBDT } from './api.js';
import { escapeText } from './shop-api.js';
import { requireLogin } from './auth.js';
import { productArt } from './product-art.js';

export function startPrivatePage() {
  return requireLogin();
}

export function statusMessage(message, isError = false) {
  const status = document.getElementById('shop-status');
  status.textContent = message;
  status.classList.toggle('shop-error', isError);
  status.hidden = !message;
}

export function thumbnail(url, product = {}) {
  const box = document.createElement('div');
  box.className = 'shop-thumb';
  if (url) {
    const image = document.createElement('img');
    image.src = url;
    image.alt = '';
    image.addEventListener('error', () => { box.innerHTML = productArt(product); }, { once: true });
    box.append(image);
  } else {
    box.innerHTML = productArt(product);
  }
  return box;
}

export function summaryLine(name, quantity, amount) {
  const row = document.createElement('div');
  row.className = 'shop-row';
  row.innerHTML = '<span>' + escapeText(name) + ' × ' + Number(quantity) + '</span><strong>' + formatBDT(amount) + '</strong>';
  return row;
}

export function orderLink(id) {
  return 'order-detail.html?id=' + encodeURIComponent(id);
}
