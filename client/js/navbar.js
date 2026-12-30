// js/navbar.js
// Injects the shared Jontro navbar into <div id="navbar"></div>
// and the shared footer into <div id="footer"></div> on every page.

import { api } from './api.js';
import { isLoggedIn, getRole, logout } from './auth.js';

function getCurrentPage() {
  const path = window.location.pathname;
  const file = path.substring(path.lastIndexOf('/') + 1);
  return file || 'index.html';
}

function navLinkClass(target, activePage) {
  const isActive = target === activePage ||
    (target === 'orders.html' && ['order-detail.html', 'confirmation.html'].includes(activePage)) ||
    (target === 'cart.html' && activePage === 'checkout.html');
  return isActive
    ? 'text-blue-700 font-semibold transition-colors'
    : 'text-slate-600 hover:text-slate-900 font-medium transition-colors';
}

/**
 * Fetch live cart item count from GET /cart (returns 0 if logged out or server unreachable).
 */
export async function updateCartBadge() {
  const badges = document.querySelectorAll('[data-cart-count]');
  if (!badges.length) return;

  if (!isLoggedIn()) {
    badges.forEach((el) => (el.textContent = '0'));
    return;
  }

  try {
    const cart = await api('/cart');
    const items = (cart && cart.items) || [];
    const totalQty = items.reduce((sum, item) => sum + (Number(item.quantity) || 0), 0);
    badges.forEach((el) => (el.textContent = String(totalQty)));
  } catch {
    badges.forEach((el) => (el.textContent = '0'));
  }
}

export function renderNavbar() {
  const mount = document.getElementById('navbar');
  if (!mount) return;

  const activePage = getCurrentPage();
  const loggedIn = isLoggedIn();
  const role = getRole();

  const authLinksDesktop = loggedIn
    ? `
      <a href="orders.html" class="text-sm ${navLinkClass('orders.html', activePage)}">Orders</a>
      <a href="messages.html" class="text-sm ${navLinkClass('messages.html', activePage)}">Messages</a>
      ${role === 'seller' || role === 'admin' ? `
        <a href="seller.html" class="text-sm ${navLinkClass('seller.html', activePage)}">Seller Dashboard</a>
        <a href="bundle.html" class="text-sm ${navLinkClass('bundle.html', activePage)}">Bundles</a>
      ` : ''}
      ${role === 'admin' ? `<a href="admin.html" class="text-sm ${navLinkClass('admin.html', activePage)}">Admin Dashboard</a>` : ''}
      <a href="profile.html" class="text-sm ${navLinkClass('profile.html', activePage)}">Profile</a>
      <button type="button" id="logout-btn" class="text-sm font-medium text-slate-600 hover:text-red-600 transition-colors">Logout</button>
    `
    : `
      <a href="login.html" class="text-sm ${navLinkClass('login.html', activePage)}">Sign in</a>
      <a href="register.html" class="text-sm ${navLinkClass('register.html', activePage)}">Register</a>
    `;

  const authLinksMobile = loggedIn
    ? `
      <a href="orders.html" class="block py-2 text-sm ${navLinkClass('orders.html', activePage)}">Orders</a>
      <a href="messages.html" class="block py-2 text-sm ${navLinkClass('messages.html', activePage)}">Messages</a>
      ${role === 'seller' || role === 'admin' ? `
        <a href="seller.html" class="block py-2 text-sm ${navLinkClass('seller.html', activePage)}">Seller Dashboard</a>
        <a href="bundle.html" class="block py-2 text-sm ${navLinkClass('bundle.html', activePage)}">Bundles</a>
      ` : ''}
      ${role === 'admin' ? `<a href="admin.html" class="block py-2 text-sm ${navLinkClass('admin.html', activePage)}">Admin Dashboard</a>` : ''}
      <a href="profile.html" class="block py-2 text-sm ${navLinkClass('profile.html', activePage)}">Profile</a>
      <button type="button" id="logout-btn-mobile" class="block w-full text-left py-2 text-sm font-medium text-slate-600 hover:text-red-600">Logout</button>
    `
    : `
      <a href="login.html" class="block py-2 text-sm ${navLinkClass('login.html', activePage)}">Sign in</a>
      <a href="register.html" class="block py-2 text-sm ${navLinkClass('register.html', activePage)}">Register</a>
    `;

  mount.innerHTML = `
    <header class="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-slate-200">
      <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        <!-- Brand -->
        <a href="index.html" class="flex items-center gap-2.5 shrink-0">
          <span class="w-7 h-7 rounded-md bg-slate-900 flex items-center justify-end pr-1.5" aria-hidden="true">
            <span class="w-2 h-2 rounded-full bg-blue-500"></span>
          </span>
          <span class="text-base font-bold tracking-tight text-slate-900">Jontro</span>
        </a>

        <!-- Desktop Navigation -->
        <nav class="hidden md:flex items-center gap-6" aria-label="Main navigation">
          <a href="products.html" class="text-sm ${navLinkClass('products.html', activePage)}">Catalog</a>
          <a href="setup-studio.html" class="text-sm ${navLinkClass('setup-studio.html', activePage)}">Setup Studio</a>
          <a href="index.html#delivery" class="text-sm text-slate-600 hover:text-slate-900 font-medium transition-colors">Delivery</a>
          ${authLinksDesktop}
        </nav>

        <!-- Right Controls -->
        <div class="hidden md:flex items-center gap-3">
          <form id="nav-search-form" class="relative">
            <input
              type="search"
              name="search"
              placeholder="Search gear..."
              class="w-36 lg:w-44 h-9 rounded-full bg-slate-100 border border-slate-200 px-3.5 text-xs text-slate-800 placeholder-slate-400 focus:bg-white focus:border-blue-600 focus:outline-none transition"
            />
          </form>
          <a
            href="cart.html"
            class="h-9 px-3.5 rounded-lg ${activePage === 'cart.html' || activePage === 'checkout.html' ? 'bg-blue-700' : 'bg-slate-900'} hover:bg-slate-800 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition shrink-0"
          >
            <span>Cart (<span data-cart-count>0</span>)</span>
          </a>
        </div>

        <!-- Mobile Controls -->
        <div class="flex md:hidden items-center gap-2">
          <a
            href="cart.html"
            class="h-8 px-2.5 rounded-lg ${activePage === 'cart.html' || activePage === 'checkout.html' ? 'bg-blue-700' : 'bg-slate-900'} text-white text-xs font-semibold inline-flex items-center"
          >
            Cart (<span data-cart-count>0</span>)
          </a>
          <button
            type="button"
            id="mobile-menu-btn"
            aria-label="Toggle menu"
            aria-expanded="false"
            class="h-9 w-9 rounded-lg border border-slate-200 inline-flex items-center justify-center text-slate-700 hover:bg-slate-100"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
              <line x1="3" y1="6" x2="21" y2="6"></line>
              <line x1="3" y1="12" x2="21" y2="12"></line>
              <line x1="3" y1="18" x2="21" y2="18"></line>
            </svg>
          </button>
        </div>
      </div>

      <!-- Mobile Dropdown Menu -->
      <div id="mobile-menu" class="hidden md:hidden border-t border-slate-200 bg-white px-4 pb-4 pt-3">
        <form id="nav-search-form-mobile" class="mb-3">
          <input
            type="search"
            name="search"
            placeholder="Search gear..."
            class="w-full h-10 rounded-lg bg-slate-100 border border-slate-200 px-3.5 text-sm text-slate-800 placeholder-slate-400 focus:bg-white focus:border-blue-600 focus:outline-none"
          />
        </form>
        <nav class="flex flex-col divide-y divide-slate-100" aria-label="Mobile navigation">
          <a href="index.html" class="block py-2 text-sm ${navLinkClass('index.html', activePage)}">Home</a>
          <a href="products.html" class="block py-2 text-sm ${navLinkClass('products.html', activePage)}">Catalog</a>
          <a href="setup-studio.html" class="block py-2 text-sm ${navLinkClass('setup-studio.html', activePage)}">Setup Studio</a>
          <a href="index.html#delivery" class="block py-2 text-sm text-slate-600 font-medium">Delivery</a>
          ${authLinksMobile}
        </nav>
      </div>
    </header>
    <nav class="fixed inset-x-0 bottom-0 z-50 md:hidden border-t border-slate-200 bg-white/95 backdrop-blur px-2 pb-[env(safe-area-inset-bottom)]" aria-label="Mobile bottom navigation">
      <div class="h-16 grid grid-cols-5 items-center">
        <a href="index.html" class="flex flex-col items-center gap-1 text-[10px] ${activePage === 'index.html' || activePage === 'mobile.html' ? 'text-blue-700 font-bold' : 'text-slate-500'}">
          <span aria-hidden="true">⌂</span><span>Home</span>
        </a>
        <a href="products.html" class="flex flex-col items-center gap-1 text-[10px] ${activePage === 'products.html' ? 'text-blue-700 font-bold' : 'text-slate-500'}">
          <span aria-hidden="true">▦</span><span>Products</span>
        </a>
        <a href="cart.html" class="relative flex flex-col items-center gap-1 text-[10px] ${activePage === 'cart.html' || activePage === 'checkout.html' ? 'text-blue-700 font-bold' : 'text-slate-500'}">
          <span aria-hidden="true">□</span><span>Cart</span>
          <span data-cart-count class="absolute -top-1 left-1/2 ml-2 min-w-4 h-4 px-1 rounded-full bg-blue-700 text-white text-[9px] leading-4 text-center">0</span>
        </a>
        <a href="orders.html" class="flex flex-col items-center gap-1 text-[10px] ${activePage === 'orders.html' || activePage === 'order.html' ? 'text-blue-700 font-bold' : 'text-slate-500'}">
          <span aria-hidden="true">▤</span><span>Orders</span>
        </a>
        <a href="${loggedIn ? 'profile.html' : 'login.html'}" class="flex flex-col items-center gap-1 text-[10px] ${activePage === 'profile.html' ? 'text-blue-700 font-bold' : 'text-slate-500'}">
          <span aria-hidden="true">○</span><span>Profile</span>
        </a>
      </div>
    </nav>
  `;

  // Wire up mobile menu toggle
  const menuBtn = document.getElementById('mobile-menu-btn');
  const mobileMenu = document.getElementById('mobile-menu');
  if (menuBtn && mobileMenu) {
    menuBtn.addEventListener('click', () => {
      const isHidden = mobileMenu.classList.toggle('hidden');
      menuBtn.setAttribute('aria-expanded', String(!isHidden));
    });
  }

  // Wire up search bars
  ['nav-search-form', 'nav-search-form-mobile'].forEach((id) => {
    const form = document.getElementById(id);
    if (!form) return;
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const q = (form.elements.search.value || '').trim();
      window.location.href = q ? `products.html?search=${encodeURIComponent(q)}` : 'products.html';
    });
  });

  // Wire up logout buttons
  ['logout-btn', 'logout-btn-mobile'].forEach((id) => {
    const btn = document.getElementById(id);
    if (btn) btn.addEventListener('click', () => logout('login.html'));
  });

  // Update cart badge count
  updateCartBadge();
}

export function renderFooter() {
  const mount = document.getElementById('footer');
  if (!mount) return;

  mount.innerHTML = `
    <footer class="bg-white border-t border-slate-200 mt-auto">
      <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
        <p>Jontro.bd · Bangladeshi desk gear &amp; studio hardware marketplace</p>
        <p>bKash · Nagad · SSLCommerz · Cash on Delivery · Dhaka 24–48h</p>
      </div>
    </footer>
  `;
}

// Auto-render on module load
renderNavbar();
renderFooter();
