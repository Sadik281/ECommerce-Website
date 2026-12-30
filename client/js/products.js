// js/products.js
// Powers products.html (Product Catalog & Filters) with URLSearchParams sync.

import { api } from './api.js';
import { renderProductCard, wireAddToCartButtons } from './product-card.js';
import { loadCatalog } from './shop-api.js';

const PAGE_SIZE = 12;
let renderRequest = 0;

const gridEl = document.getElementById('catalog-grid');
const statusEl = document.getElementById('catalog-status');
const subtitleEl = document.getElementById('catalog-subtitle');
const searchForm = document.getElementById('catalog-search-form');
const searchInput = document.getElementById('search-input');
const minPriceInput = document.getElementById('min-price');
const maxPriceInput = document.getElementById('max-price');
const sortSelect = document.getElementById('sort-select');
const inStockCheckbox = document.getElementById('in-stock-only');
const clearBtn = document.getElementById('clear-filters-btn');
const prevBtn = document.getElementById('prev-page-btn');
const nextBtn = document.getElementById('next-page-btn');
const pageIndicator = document.getElementById('page-indicator');

function readStateFromURL() {
  const params = new URLSearchParams(window.location.search);
  return {
    search: params.get('search') || '',
    category: params.get('category') || '',
    minPrice: params.get('minPrice') || '',
    maxPrice: params.get('maxPrice') || '',
    minRating: params.get('minRating') || '',
    inStock: params.get('inStock') === '1',
    sort: params.get('sort') || 'top-rated',
    page: Number.isSafeInteger(Number(params.get('page'))) && Number(params.get('page')) > 0
      ? Number(params.get('page')) : 1,
  };
}

function applyStateToControls(state) {
  searchInput.value = state.search;
  minPriceInput.value = state.minPrice;
  maxPriceInput.value = state.maxPrice;
  sortSelect.value = state.sort;
  inStockCheckbox.checked = state.inStock;

  const selectedCats = state.category
    .split(',')
    .map((c) => c.trim())
    .filter(Boolean);

  document.querySelectorAll('.cat-check').forEach((cb) => {
    cb.checked = selectedCats.includes(cb.value);
  });

  document.querySelectorAll('.rating-radio').forEach((radio) => {
    radio.checked = radio.value === state.minRating;
  });
}

function collectStateFromControls(page = 1) {
  const categories = Array.from(document.querySelectorAll('.cat-check:checked')).map((cb) => cb.value);
  const ratingEl = document.querySelector('.rating-radio:checked');

  return {
    search: searchInput.value.trim(),
    category: categories.join(','),
    minPrice: minPriceInput.value.trim(),
    maxPrice: maxPriceInput.value.trim(),
    minRating: ratingEl ? ratingEl.value : '',
    inStock: inStockCheckbox.checked,
    sort: sortSelect.value,
    page,
  };
}

function writeStateToURL(state) {
  const params = new URLSearchParams();
  if (state.search) params.set('search', state.search);
  if (state.category) params.set('category', state.category);
  if (state.minPrice) params.set('minPrice', state.minPrice);
  if (state.maxPrice) params.set('maxPrice', state.maxPrice);
  if (state.minRating) params.set('minRating', state.minRating);
  if (state.inStock) params.set('inStock', '1');
  if (state.sort && state.sort !== 'top-rated') params.set('sort', state.sort);
  if (state.page > 1) params.set('page', String(state.page));

  const query = params.toString();
  const nextUrl = query ? `${window.location.pathname}?${query}` : window.location.pathname;
  window.history.replaceState({}, '', nextUrl);
}

function showStatus(message, isError = false) {
  statusEl.textContent = message;
  statusEl.className = `text-sm py-14 text-center jontro-card ${
    isError ? 'text-red-600 font-medium' : 'text-slate-500'
  }`;
  statusEl.classList.remove('hidden');
}

async function fetchAndRender(state) {
  gridEl.innerHTML = '';
  showStatus('Loading...');

  const request = ++renderRequest;
  prevBtn.disabled = true;
  nextBtn.disabled = true;

  try {
    let list = await loadCatalog({
      search: state.search,
      categories: state.category.split(',').filter(Boolean),
      minPrice: state.minPrice,
      maxPrice: state.maxPrice,
      sort: state.sort,
    });
    if (request !== renderRequest) return;

    // Client-side refinements (rating & availability)
    if (state.minRating) {
      const minR = Number(state.minRating);
      list = list.filter((p) => (Number(p.rating) || 4.8) >= minR);
    }
    if (state.inStock) {
      list = list.filter((p) => (Number(p.stock) || 0) > 0);
    }

    // Sort
    if (state.sort === 'price-asc') {
      list.sort((a, b) => Number(a.price) - Number(b.price));
    } else if (state.sort === 'price-desc') {
      list.sort((a, b) => Number(b.price) - Number(a.price));
    } else if (state.sort === 'newest') {
      list.sort((a, b) => Number(b.id) - Number(a.id));
    } else {
      list.sort((a, b) => (Number(b.rating) || 4.8) - (Number(a.rating) || 4.8));
    }

    const totalCount = list.length;
    const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE));
    const safePage = Math.min(state.page, totalPages);
    if (safePage !== state.page) writeStateToURL({ ...state, page: safePage });
    const start = (safePage - 1) * PAGE_SIZE;
    const pageItems = list.slice(start, start + PAGE_SIZE);

    if (subtitleEl) {
      subtitleEl.textContent = `${totalCount} products match your filters.`;
    }

    pageIndicator.textContent = `Page ${safePage} of ${totalPages}`;
    prevBtn.disabled = safePage <= 1;
    nextBtn.disabled = safePage >= totalPages;

    if (!pageItems.length) {
      showStatus('No products found matching your filters.');
      return;
    }

    statusEl.classList.add('hidden');
    gridEl.innerHTML = pageItems.map(renderProductCard).join('');
    wireAddToCartButtons(gridEl);
  } catch (err) {
    if (request !== renderRequest) return;
    showStatus(err.message || 'Cannot reach server.', true);
    prevBtn.disabled = true;
    nextBtn.disabled = true;
  }
}

function applyFilters(page = 1) {
  const state = collectStateFromControls(page);
  writeStateToURL(state);
  fetchAndRender(state);
}

// Event listeners
searchForm.addEventListener('submit', (e) => {
  e.preventDefault();
  applyFilters(1);
});

document.querySelectorAll('.cat-check, .rating-radio').forEach((el) => {
  el.addEventListener('change', () => applyFilters(1));
});

inStockCheckbox.addEventListener('change', () => applyFilters(1));
sortSelect.addEventListener('change', () => applyFilters(1));
minPriceInput.addEventListener('change', () => applyFilters(1));
maxPriceInput.addEventListener('change', () => applyFilters(1));

document.querySelectorAll('.price-preset').forEach((btn) => {
  btn.addEventListener('click', () => {
    minPriceInput.value = btn.getAttribute('data-min') || '';
    maxPriceInput.value = btn.getAttribute('data-max') || '';
    applyFilters(1);
  });
});

clearBtn.addEventListener('click', () => {
  searchInput.value = '';
  minPriceInput.value = '';
  maxPriceInput.value = '';
  inStockCheckbox.checked = false;
  sortSelect.value = 'top-rated';
  document.querySelectorAll('.cat-check').forEach((cb) => (cb.checked = false));
  const anyRadio = document.querySelector('.rating-radio[value=""]');
  if (anyRadio) anyRadio.checked = true;
  applyFilters(1);
});

prevBtn.addEventListener('click', () => {
  const current = readStateFromURL();
  if (current.page > 1) applyFilters(current.page - 1);
});

nextBtn.addEventListener('click', () => {
  const current = readStateFromURL();
  applyFilters(current.page + 1);
});

// Initial load from URL
const initialState = readStateFromURL();
applyStateToControls(initialState);
fetchAndRender(initialState);
