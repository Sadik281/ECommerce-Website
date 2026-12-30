import { api } from './api.js';
import { isLoggedIn, getRole, logout } from './auth.js';
import { getWishlist as loadWishlist } from './wishlist.js';

const NAV_CSS = 'css/navbar.css';
const RECENT_SEARCHES_KEY = 'jontro-recent-searches';
const WISHLIST_KEY = 'jontro-wishlist';
let navScrollHandler;
let navHashHandler;

function getCurrentPage() {
  const path = window.location.pathname;
  return path.substring(path.lastIndexOf('/') + 1) || 'index.html';
}

function isActive(target, activePage) {
  if (target === activePage) return true;
  if (target === 'orders.html') return ['order-detail.html', 'confirmation.html'].includes(activePage);
  if (target === 'cart.html') return activePage === 'checkout.html';
  return false;
}

function escapeHtml(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;');
}

function ensureNavCss() {
  if (document.querySelector(`link[href="${NAV_CSS}"]`)) return;
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = NAV_CSS;
  document.head.append(link);
}

function icon(name) {
  const icons = {
    search: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"></circle><path d="m20 20-4-4"></path></svg>',
    heart: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.8 4.7a5.5 5.5 0 0 0-7.8 0L12 5.8l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8l1.1 1.1L12 21l7.8-7.4 1.1-1.1a5.5 5.5 0 0 0-.1-7.8Z"></path></svg>',
    user: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="3.5"></circle><path d="M5.5 21a6.5 6.5 0 0 1 13 0"></path></svg>',
    bag: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 8h14l-1 13H6L5 8Z"></path><path d="M9 8V6a3 3 0 0 1 6 0v2"></path></svg>',
    menu: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"></path></svg>',
    close: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"></path></svg>',
    chevron: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m8 10 4 4 4-4"></path></svg>',
  };
  return icons[name] || '';
}

function accountLinks(loggedIn, role, activePage) {
  if (!loggedIn) {
    return `
      <a href="login.html" class="j-account-link ${isActive('login.html', activePage) ? 'active' : ''}">Sign in</a>
      <a href="register.html" class="j-account-link ${isActive('register.html', activePage) ? 'active' : ''}">Create account</a>
      <a href="index.html#delivery" class="j-account-link">Delivery</a>
      <a href="setup-studio.html" class="j-account-link ${isActive('setup-studio.html', activePage) ? 'active' : ''}">Setup Studio</a>
    `;
  }
  return `
    <a href="profile.html" class="j-account-link ${isActive('profile.html', activePage) ? 'active' : ''}">Profile</a>
    <a href="orders.html" class="j-account-link ${isActive('orders.html', activePage) ? 'active' : ''}">Orders</a>
    <a href="messages.html" class="j-account-link ${isActive('messages.html', activePage) ? 'active' : ''}">Messages</a>
    <a href="index.html#delivery" class="j-account-link">Delivery</a>
    <a href="setup-studio.html" class="j-account-link ${isActive('setup-studio.html', activePage) ? 'active' : ''}">Setup Studio</a>
    <a href="mobile.html" class="j-account-link ${isActive('mobile.html', activePage) ? 'active' : ''}">Mobile Storefront</a>
    ${role === 'seller' ? '<a href="seller.html" class="j-account-link">Seller Dashboard</a><a href="bundle.html" class="j-account-link">Bundles</a>' : ''}
    ${role === 'admin' ? '<a href="admin.html" class="j-account-link">Admin Dashboard</a><a href="support.html" class="j-account-link">Support Inbox</a>' : ''}
    <button type="button" class="j-account-link j-account-logout" data-logout>Logout</button>
  `;
}

function mobileAccountLinks(loggedIn, role, activePage) {
  const links = accountLinks(loggedIn, role, activePage);
  return links.replaceAll('class="j-account-link ', 'class="j-drawer-account-link ');
}

function navLink(label, href, target, activePage, extra = '') {
  return `<a href="${href}" data-nav="${target}" class="j-nav-link ${isActive(target, activePage) ? 'active' : ''} ${extra}">${label}</a>`;
}

export async function updateCartBadge() {
  const badges = document.querySelectorAll('[data-cart-count]');
  if (!badges.length) return;

  let count = 0;
  if (isLoggedIn()) {
    try {
      const cart = await api('/cart');
      count = (cart?.items || []).reduce((sum, item) => sum + (Number(item.quantity) || 0), 0);
    } catch {
      count = 0;
    }
  }
  badges.forEach((el) => {
    el.textContent = String(count);
    el.classList.remove('j-badge-pulse');
    void el.offsetWidth;
    el.classList.add('j-badge-pulse');
  });
}

function getRecentSearches() {
  try {
    return JSON.parse(localStorage.getItem(RECENT_SEARCHES_KEY) || '[]').slice(0, 5);
  } catch {
    return [];
  }
}

function saveRecentSearch(term) {
  const cleaned = term.trim();
  if (!cleaned) return;
  const next = [cleaned, ...getRecentSearches().filter((item) => item.toLowerCase() !== cleaned.toLowerCase())].slice(0, 5);
  localStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(next));
}

function getLocalWishlist() {
  try {
    return JSON.parse(localStorage.getItem(WISHLIST_KEY) || '[]');
  } catch {
    return [];
  }
}

async function renderWishlist() {
  const mount = document.getElementById('j-wishlist-items');
  if (!mount) return;
  const items = await loadWishlist();
  if (!items.length) {
    mount.innerHTML = '<div class="j-wishlist-empty"><strong>No saved items yet</strong><span>Use the heart on products to keep them close.</span><a href="products.html">Browse products</a></div>';
    return;
  }
  mount.innerHTML = items.map((item) => `<a href="product.html?id=${encodeURIComponent(item.id)}" class="j-wishlist-item"><span>${escapeHtml(item.name)}</span><small>${escapeHtml(item.category || 'Desk accessory')}</small></a>`).join('');
}

function renderRecentSearches() {
  const mount = document.getElementById('j-recent-searches');
  if (!mount) return;
  const recent = getRecentSearches();
  mount.innerHTML = recent.length
    ? recent.map((term) => `<button type="button" data-recent-search="${escapeHtml(term)}">${escapeHtml(term)}</button>`).join('')
    : '<span>Recent searches appear here.</span>';
}

function renderSearchSuggestions(products) {
  const mount = document.getElementById('j-search-suggestions');
  if (!mount) return;
  const list = Array.isArray(products) ? products.slice(0, 5) : [];
  mount.innerHTML = list.length
    ? list.map((product) => `<a href="product.html?id=${encodeURIComponent(product.id)}"><span>${escapeHtml(product.name)}</span><small>${escapeHtml(product.category || 'Desk accessory')}</small></a>`).join('')
    : '<span>Product suggestions will appear here.</span>';
}

function submitSearch(form) {
  const input = form.querySelector('input[name="search"]');
  const term = (input?.value || '').trim();
  if (term) saveRecentSearch(term);
  window.location.href = term ? `products.html?search=${encodeURIComponent(term)}` : 'products.html';
}

function setHashActive() {
  const isIndex = getCurrentPage() === 'index.html';
  document.querySelectorAll('[data-nav="collections"], [data-nav="inspiration"]').forEach((link) => {
    const hash = link.dataset.nav === 'collections' ? '#collections' : '#inspiration';
    link.classList.toggle('active', isIndex && window.location.hash === hash);
  });
  document.querySelectorAll('.j-drawer-nav a').forEach((link) => {
    const href = link.getAttribute('href') || '';
    link.classList.toggle('active', isIndex && href === `index.html${window.location.hash}` && ['#collections', '#inspiration'].includes(window.location.hash));
  });
}

function closeAll(except) {
  document.querySelectorAll('[data-popover]').forEach((el) => {
    if (el !== except) el.classList.remove('open');
  });
  document.querySelectorAll('[data-toggle]').forEach((el) => {
    if (el !== except) el.setAttribute('aria-expanded', 'false');
  });
  const drawer = document.getElementById('j-nav-drawer');
  if (drawer && except !== drawer) {
    drawer.classList.remove('open');
    document.body.classList.remove('j-nav-lock');
  }
  const overlay = document.getElementById('j-search-overlay');
  if (overlay && except !== overlay) overlay.classList.remove('open');
}

function openSearch() {
  closeAll();
  const overlay = document.getElementById('j-search-overlay');
  if (!overlay) return;
  overlay.classList.add('open');
  document.body.classList.add('j-nav-lock');
  renderRecentSearches();
  const input = document.getElementById('j-search-input');
  window.setTimeout(() => input?.focus(), 120);
  api('/products')
    .then((data) => renderSearchSuggestions(Array.isArray(data) ? data : data?.products || []))
    .catch(() => renderSearchSuggestions([]));
}

function closeSearch() {
  const overlay = document.getElementById('j-search-overlay');
  overlay?.classList.remove('open');
  document.body.classList.remove('j-nav-lock');
}

export function renderNavbar() {
  ensureNavCss();
  const mount = document.getElementById('navbar');
  if (!mount) return;

  const activePage = getCurrentPage();
  const loggedIn = isLoggedIn();
  const role = getRole();
  const isIndex = activePage === 'index.html';

  mount.innerHTML = `
    <header class="j-nav" data-nav-header>
      <div class="j-nav-inner">
        <a href="index.html" class="j-brand" aria-label="Jontro home">
          <span class="j-brand-mark" aria-hidden="true"><span></span></span>
          <span class="j-brand-name">Jontro</span>
        </a>
        <nav class="j-nav-center" aria-label="Main navigation">
          ${navLink('Shop', 'products.html', 'products.html', activePage)}
          ${navLink('Collections', 'index.html#collections', 'collections', activePage)}
          ${navLink('DeskStudio', 'jontro-3d-builder.html', 'jontro-3d-builder.html', activePage, 'j-deskstudio')}
          ${navLink('Inspiration', 'index.html#inspiration', 'inspiration', activePage)}
        </nav>
        <div class="j-nav-actions">
          <button type="button" class="j-icon-btn j-nav-search" data-open-search aria-label="Search">${icon('search')}</button>
          <button type="button" class="j-icon-btn j-nav-wishlist" data-wishlist-toggle data-toggle aria-label="Saved items" aria-expanded="false">${icon('heart')}</button>
          <button type="button" class="j-icon-btn j-nav-account" data-account-toggle data-toggle aria-label="Account menu" aria-expanded="false">${icon('user')}<span class="j-account-chevron">${icon('chevron')}</span></button>
          <a href="cart.html" class="j-icon-btn j-cart-link" aria-label="Shopping bag with cart count">${icon('bag')}<span class="j-cart-count" data-cart-count>0</span></a>
          <button type="button" class="j-icon-btn j-menu-btn" data-menu-toggle data-toggle aria-label="Open menu" aria-expanded="false">${icon('menu')}</button>
        </div>
      </div>
      <div class="j-account-menu" data-popover data-account-menu>
        <div class="j-account-menu-head"><strong>${loggedIn ? 'Your account' : 'Welcome to Jontro'}</strong><span>${loggedIn ? 'Manage orders and profile' : 'Sign in for a tailored experience'}</span></div>
        ${accountLinks(loggedIn, role, activePage)}
      </div>
      <div class="j-wishlist-menu" data-popover data-wishlist-menu>
        <div class="j-account-menu-head"><strong>Saved items</strong><span>Your wishlist</span></div>
        <div id="j-wishlist-items"></div>
      </div>
    </header>
    <div class="j-nav-drawer-backdrop" data-drawer-backdrop></div>
    <aside id="j-nav-drawer" class="j-nav-drawer" aria-label="Navigation drawer" aria-hidden="true">
      <div class="j-drawer-head">
        <a href="index.html" class="j-brand" aria-label="Jontro home"><span class="j-brand-mark"><span></span></span><span class="j-brand-name">Jontro</span></a>
        <button type="button" class="j-icon-btn" data-drawer-close aria-label="Close menu">${icon('close')}</button>
      </div>
      <nav class="j-drawer-nav" aria-label="Mobile navigation">
        <a href="products.html" class="${isActive('products.html', activePage) ? 'active' : ''}">Shop</a>
        <a href="index.html#collections" class="${isIndex && window.location.hash === '#collections' ? 'active' : ''}">Collections</a>
        <a href="jontro-3d-builder.html" class="j-drawer-deskstudio ${isActive('jontro-3d-builder.html', activePage) ? 'active' : ''}">DeskStudio</a>
        <a href="index.html#inspiration" class="${isIndex && window.location.hash === '#inspiration' ? 'active' : ''}">Inspiration</a>
      </nav>
      <div class="j-drawer-section">
        <span>Account & services</span>
        ${mobileAccountLinks(loggedIn, role, activePage)}
      </div>
      <div class="j-drawer-section j-drawer-wishlist">
        <button type="button" data-wishlist-drawer>${icon('heart')} Saved items</button>
      </div>
    </aside>
    <div id="j-search-overlay" class="j-search-overlay" role="dialog" aria-modal="true" aria-label="Search Jontro">
      <div class="j-search-top">
        <a href="index.html" class="j-brand" aria-label="Jontro home"><span class="j-brand-mark"><span></span></span><span class="j-brand-name">Jontro</span></a>
        <button type="button" class="j-icon-btn" data-search-close aria-label="Close search">${icon('close')}</button>
      </div>
      <div class="j-search-content">
        <form id="j-search-form" class="j-search-form">
          ${icon('search')}
          <input id="j-search-input" name="search" type="search" placeholder="Search products, categories, and ideas" autocomplete="off" aria-label="Search Jontro">
          <button type="submit">Search</button>
        </form>
        <div class="j-search-grid">
          <section><h2>Categories</h2><div class="j-search-categories">
            <a href="products.html?category=Keyboards">Keyboards</a>
            <a href="products.html?category=Studio+audio">Studio audio</a>
            <a href="products.html?category=Task+lighting">Task lighting</a>
            <a href="products.html?category=USB-C+docks">USB-C docks</a>
          </div></section>
          <section><h2>Recent searches</h2><div id="j-recent-searches" class="j-search-recent"></div></section>
          <section><h2>Suggestions</h2><div id="j-search-suggestions" class="j-search-suggestions"></div></section>
        </div>
      </div>
    </div>
  `;

  const accountToggle = document.querySelector('[data-account-toggle]');
  const accountMenu = document.querySelector('[data-account-menu]');
  const wishlistToggle = document.querySelector('[data-wishlist-toggle]');
  const wishlistMenu = document.querySelector('[data-wishlist-menu]');
  const menuToggle = document.querySelector('[data-menu-toggle]');
  const drawer = document.getElementById('j-nav-drawer');
  const drawerBackdrop = document.querySelector('[data-drawer-backdrop]');

  function togglePopover(toggle, menu) {
    const shouldOpen = !menu.classList.contains('open');
    closeAll(menu);
    menu.classList.toggle('open', shouldOpen);
    toggle.setAttribute('aria-expanded', String(shouldOpen));
  }

  accountToggle?.addEventListener('click', () => togglePopover(accountToggle, accountMenu));
  wishlistToggle?.addEventListener('click', () => togglePopover(wishlistToggle, wishlistMenu));
  document.querySelector('[data-wishlist-drawer]')?.addEventListener('click', () => {
    closeAll();
    drawer?.classList.remove('open');
    document.body.classList.remove('j-nav-lock');
    wishlistMenu?.classList.add('open');
    wishlistToggle?.setAttribute('aria-expanded', 'true');
  });

  function openDrawer() {
    closeAll(drawer);
    drawer?.classList.add('open');
    drawer?.setAttribute('aria-hidden', 'false');
    drawerBackdrop?.classList.add('open');
    document.body.classList.add('j-nav-lock');
    menuToggle?.setAttribute('aria-expanded', 'true');
  }
  function closeDrawer() {
    drawer?.classList.remove('open');
    drawer?.setAttribute('aria-hidden', 'true');
    drawerBackdrop?.classList.remove('open');
    document.body.classList.remove('j-nav-lock');
    menuToggle?.setAttribute('aria-expanded', 'false');
  }
  menuToggle?.addEventListener('click', openDrawer);
  document.querySelector('[data-drawer-close]')?.addEventListener('click', closeDrawer);
  drawerBackdrop?.addEventListener('click', closeDrawer);

  document.querySelectorAll('[data-open-search]').forEach((button) => button.addEventListener('click', openSearch));
  document.querySelector('[data-search-close]')?.addEventListener('click', closeSearch);
  document.getElementById('j-search-form')?.addEventListener('submit', (event) => {
    event.preventDefault();
    submitSearch(event.currentTarget);
  });
  document.addEventListener('click', (event) => {
    if (
      !event.target.closest('[data-popover]') &&
      !event.target.closest('[data-toggle]') &&
      !event.target.closest('[data-open-search]') &&
      !event.target.closest('[data-search-close]')
    ) closeAll();
  });
  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') return;
    closeAll();
    closeSearch();
    closeDrawer();
  });
  document.addEventListener('click', (event) => {
    const recent = event.target.closest('[data-recent-search]');
    if (!recent) return;
    const input = document.getElementById('j-search-input');
    if (input) input.value = recent.dataset.recentSearch;
  });

  document.querySelectorAll('[data-logout]').forEach((button) => button.addEventListener('click', () => logout('login.html')));
  if (navScrollHandler) window.removeEventListener('scroll', navScrollHandler);
  const header = mount.querySelector('[data-nav-header]');
  navScrollHandler = () => header?.classList.toggle('scrolled', window.scrollY > 8);
  window.addEventListener('scroll', navScrollHandler, { passive: true });
  navScrollHandler();
  if (navHashHandler) window.removeEventListener('hashchange', navHashHandler);
  navHashHandler = setHashActive;
  window.addEventListener('hashchange', navHashHandler);
  setHashActive();
  renderWishlist();
  window.addEventListener('jontro:wishlist-change', renderWishlist);
  renderRecentSearches();
  updateCartBadge();
}

export function renderFooter() {
  const mount = document.getElementById('footer');
  if (!mount) return;
  mount.innerHTML = '<footer class="bg-white border-t border-slate-200 mt-auto"><div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500"><p>Jontro.bd · Bangladeshi desk gear &amp; studio hardware marketplace</p><p>bKash · Nagad · SSLCommerz · Cash on Delivery · Dhaka 24–48h</p></div></footer>';
}

renderNavbar();
renderFooter();