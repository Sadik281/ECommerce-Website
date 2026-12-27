// js/setup-studio.js
// Powers setup-studio.html (Live Compatibility Builder).

import { api, formatBDT, showToast } from './api.js';
import { isLoggedIn } from './auth.js';
import { updateCartBadge } from './navbar.js';

const BUNDLE_DISCOUNT = 4500;

const SLOT_DEFS = [
  { key: 'Keyboard', category: 'Keyboards', emptyTitle: 'Empty slot — choose a mechanical keyboard', emptySub: 'Adds tactile typing comfort to your desk' },
  { key: 'Audio', category: 'Studio audio', emptyTitle: 'Empty slot — choose studio audio', emptySub: 'Clear monitoring for calls and editing' },
  { key: 'Task lighting', category: 'Task lighting', emptyTitle: 'Empty slot — choose a monitor light', emptySub: 'Glare-free desk illumination' },
  { key: 'Desk mat', category: 'Desk mats', emptyTitle: 'Empty slot — choose a desk mat', emptySub: '90 × 40 cm acoustic base layer' },
  { key: 'USB-C Dock', category: 'USB-C docks', emptyTitle: 'Empty slot — choose a 90W+ hub', emptySub: 'Powers laptop + all 3 peripherals' },
];

const slotsContainer = document.getElementById('slots-container');
const studioStatus = document.getElementById('studio-status');
const deskSizeSelect = document.getElementById('desk-size-select');
const compatFootprint = document.getElementById('compat-footprint');
const compatPower = document.getElementById('compat-power');
const compatCable = document.getElementById('compat-cable');
const bundleTotalEl = document.getElementById('bundle-total');
const bundleSavingsLabel = document.getElementById('bundle-savings-label');
const addBundleBtn = document.getElementById('add-bundle-btn');
const saveLinkBtn = document.getElementById('save-link-btn');

const pickerModal = document.getElementById('picker-modal');
const pickerTitle = document.getElementById('picker-title');
const pickerList = document.getElementById('picker-list');
const pickerCloseBtn = document.getElementById('picker-close-btn');

let catalog = [];
let selected = {}; // { Keyboard: product, Audio: product, ... }

function getWidthCm(product) {
  if (product.width_cm !== undefined) return Number(product.width_cm) || 0;
  if (product.category === 'Desk mats') return 90;
  if (product.category === 'Keyboards') return 31;
  if (product.category === 'Studio audio') return 19;
  if (product.category === 'USB-C docks') return 11;
  return 0;
}

function getPowerW(product) {
  if (product.power_w !== undefined) return Number(product.power_w) || 0;
  if (product.category === 'USB-C docks') return 98;
  if (product.category === 'Keyboards') return 15;
  if (product.category === 'Studio audio') return 5;
  if (product.category === 'Task lighting') return 5;
  return 0;
}

function renderSlots() {
  slotsContainer.innerHTML = SLOT_DEFS.map((slot) => {
    const product = selected[slot.key];

    if (!product) {
      return `
        <div class="rounded-xl border-2 border-blue-600 bg-white p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <p class="text-[11px] font-semibold text-blue-700 mb-0.5">${slot.key}</p>
            <h3 class="text-sm sm:text-base font-bold text-blue-700">${slot.emptyTitle}</h3>
            <p class="text-xs text-slate-500 mt-0.5">${slot.emptySub}</p>
          </div>
          <div class="flex items-center gap-3 shrink-0">
            <span class="px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-600 text-[11px] font-semibold">Recommended</span>
            <button
              type="button"
              data-pick-slot="${slot.key}"
              class="text-sm font-bold text-blue-700 hover:text-blue-800 transition"
            >
              Select
            </button>
          </div>
        </div>
      `;
    }

    const detailLine =
      slot.key === 'Desk mat'
        ? '90 × 40 cm base layer'
        : slot.key === 'Task lighting'
        ? `Monitor mount · USB-A (${getPowerW(product)}W)`
        : `${getWidthCm(product)} cm wide · ${product.spec || `${getPowerW(product)}W`}`;

    return `
      <div class="jontro-card p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p class="text-[11px] font-medium text-slate-500 mb-0.5">${slot.key}</p>
          <h3 class="text-sm sm:text-base font-bold text-slate-900">${product.name}</h3>
          <p class="text-xs text-slate-500 mt-0.5">${detailLine}</p>
          <div class="mt-2 flex items-center gap-3 text-[11px] font-medium">
            <button type="button" data-pick-slot="${slot.key}" class="text-blue-700 hover:underline">Change</button>
            <button type="button" data-remove-slot="${slot.key}" class="text-slate-400 hover:text-red-600">Remove</button>
          </div>
        </div>
        <div class="flex items-center gap-3 shrink-0">
          <span class="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[11px] font-semibold">Compatible</span>
          <span class="text-sm sm:text-base font-bold text-slate-900">${formatBDT(product.price)}</span>
        </div>
      </div>
    `;
  }).join('');

  slotsContainer.querySelectorAll('[data-pick-slot]').forEach((btn) => {
    btn.addEventListener('click', () => openPicker(btn.getAttribute('data-pick-slot')));
  });

  slotsContainer.querySelectorAll('[data-remove-slot]').forEach((btn) => {
    btn.addEventListener('click', () => {
      delete selected[btn.getAttribute('data-remove-slot')];
      renderSlots();
      updateCompatibility();
    });
  });
}

function updateCompatibility() {
  const deskWidth = Number(deskSizeSelect.value) || 120;
  const items = Object.values(selected);
  const count = items.length;

  // Calculate footprint (mat serves as base layer, peripherals sit on desk)
  const matWidth = selected['Desk mat'] ? 90 : 0;
  const peripheralWidth = items
    .filter((p) => p.category !== 'Desk mats')
    .reduce((sum, p) => sum + getWidthCm(p), 0);
  const usedWidth = Math.max(matWidth, peripheralWidth);
  const spare = deskWidth - usedWidth;

  if (spare >= 0) {
    compatFootprint.textContent = `${usedWidth} / ${deskWidth} cm used (${spare} cm spare)`;
    compatFootprint.className = 'text-xs font-bold text-emerald-700';
  } else {
    compatFootprint.textContent = `${usedWidth} / ${deskWidth} cm (${Math.abs(spare)} cm over)`;
    compatFootprint.className = 'text-xs font-bold text-red-600';
  }

  // Power draw check
  const drawW = items
    .filter((p) => p.category !== 'USB-C docks')
    .reduce((sum, p) => sum + getPowerW(p), 0);
  const hasHub = Boolean(selected['USB-C Dock']);

  if (hasHub) {
    compatPower.textContent = `${drawW}W total · powered by ${getPowerW(selected['USB-C Dock'])}W PD hub`;
    compatPower.className = 'text-xs font-bold text-emerald-700';
  } else {
    compatPower.textContent = `${drawW}W total · needs 1 free hub port`;
    compatPower.className = 'text-xs font-bold text-amber-700';
  }

  compatCable.textContent =
    count >= 4 ? 'Rear routing fits under 4 cm lip' : 'Add peripherals to verify routing';

  // Total & bundle savings
  const subtotal = items.reduce((sum, p) => sum + Number(p.price || 0), 0);
  const discount = count >= 3 ? BUNDLE_DISCOUNT : 0;
  const finalTotal = Math.max(0, subtotal - discount);

  bundleSavingsLabel.textContent =
    discount > 0 ? `Bundle total (saves ${formatBDT(discount)})` : 'Bundle total (add 3+ items to save)';
  bundleTotalEl.textContent = formatBDT(finalTotal);

  addBundleBtn.disabled = count === 0;
  addBundleBtn.textContent =
    count === 0 ? 'Select items to build bundle' : `Add ${count}-item bundle to cart`;
}

function openPicker(slotKey) {
  const def = SLOT_DEFS.find((s) => s.key === slotKey);
  if (!def) return;

  pickerTitle.textContent = `Choose ${def.key}`;
  const matches = catalog.filter((p) => p.category === def.category);

  if (!matches.length) {
    pickerList.innerHTML = `<p class="text-sm text-slate-500 py-6 text-center">No products available for this slot yet.</p>`;
  } else {
    pickerList.innerHTML = matches
      .map(
        (p) => `
        <button
          type="button"
          data-choose-id="${p.id}"
          class="w-full text-left jontro-card p-3.5 hover:border-blue-600 transition flex items-center justify-between gap-3"
        >
          <div>
            <p class="text-sm font-bold text-slate-900">${p.name}</p>
            <p class="text-xs text-slate-500">${p.spec || 'Verified BD'} · ${Number(p.stock) > 0 ? 'In stock' : 'Out of stock'}</p>
          </div>
          <span class="text-sm font-bold text-blue-700 shrink-0">${formatBDT(p.price)}</span>
        </button>
      `
      )
      .join('');

    pickerList.querySelectorAll('[data-choose-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = Number(btn.getAttribute('data-choose-id'));
        const product = catalog.find((p) => p.id === id);
        if (product) {
          selected[slotKey] = product;
          pickerModal.classList.add('hidden');
          renderSlots();
          updateCompatibility();
        }
      });
    });
  }

  pickerModal.classList.remove('hidden');
}

function initDefaultsFromURLOrCatalog() {
  const params = new URLSearchParams(window.location.search);
  const deskParam = params.get('desk');
  if (deskParam && ['120', '140', '160'].includes(deskParam)) {
    deskSizeSelect.value = deskParam;
  }

  const idsParam = params.get('items');
  if (idsParam) {
    const ids = idsParam.split(',').map(Number).filter(Boolean);
    ids.forEach((id) => {
      const p = catalog.find((item) => item.id === id);
      if (!p) return;
      const def = SLOT_DEFS.find((s) => s.category === p.category);
      if (def) selected[def.key] = p;
    });
    return;
  }

  // Default 4-item setup matching PDF 03 (Keyboard, Audio, Task lighting, Desk mat)
  ['Keyboard', 'Audio', 'Task lighting', 'Desk mat'].forEach((key) => {
    const def = SLOT_DEFS.find((s) => s.key === key);
    const match = catalog.find((p) => p.category === def.category);
    if (match) selected[key] = match;
  });
}

async function loadStudio() {
  studioStatus.textContent = 'Loading...';
  studioStatus.classList.remove('hidden');

  try {
    const data = await api('/products');
    catalog = Array.isArray(data) ? data : data.products || [];
    studioStatus.classList.add('hidden');
    initDefaultsFromURLOrCatalog();
    renderSlots();
    updateCompatibility();
  } catch (err) {
    studioStatus.textContent = err.message || 'Cannot reach server.';
    studioStatus.className = 'text-sm text-red-600 font-medium py-10 text-center jontro-card mb-6';
  }
}

deskSizeSelect.addEventListener('change', updateCompatibility);

pickerCloseBtn.addEventListener('click', () => pickerModal.classList.add('hidden'));
pickerModal.addEventListener('click', (e) => {
  if (e.target === pickerModal) pickerModal.classList.add('hidden');
});

saveLinkBtn.addEventListener('click', async () => {
  const ids = Object.values(selected).map((p) => p.id).join(',');
  const url = `${window.location.origin}${window.location.pathname}?desk=${deskSizeSelect.value}&items=${ids}`;
  try {
    await navigator.clipboard.writeText(url);
    showToast('Setup link copied to clipboard!');
  } catch {
    showToast('Copy this URL from your browser address bar.', 'info');
    window.history.replaceState({}, '', `?desk=${deskSizeSelect.value}&items=${ids}`);
  }
});

addBundleBtn.addEventListener('click', async () => {
  if (!isLoggedIn()) {
    showToast('Please sign in to add this bundle to your cart.', 'info');
    setTimeout(() => {
      window.location.href = 'login.html';
    }, 700);
    return;
  }

  const items = Object.values(selected);
  if (!items.length) return;

  addBundleBtn.disabled = true;
  const orig = addBundleBtn.textContent;
  addBundleBtn.textContent = 'Adding bundle...';

  try {
    for (const p of items) {
      await api('/cart/items', {
        method: 'POST',
        body: JSON.stringify({ product_id: p.id, quantity: 1 }),
      });
    }
    await updateCartBadge();
    showToast('Bundle added to cart!');
  } catch (err) {
    showToast(err.message || 'Could not add bundle.', 'error');
  } finally {
    addBundleBtn.disabled = false;
    addBundleBtn.textContent = orig;
  }
});

loadStudio();
