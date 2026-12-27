import { getRole, isLoggedIn, logout } from './auth.js';

export function renderNavbar() {
  const container = document.getElementById('navbar');
  if (!container) return;

  const loggedIn = isLoggedIn();
  const seller = getRole() === 'seller';
  container.innerHTML = `
    <nav class="bg-white border-b border-slate-200">
      <div class="mx-auto max-w-6xl p-4 flex items-center justify-between gap-4">
        <a href="index.html" class="flex items-center gap-2 font-bold text-slate-900">
          <span class="flex h-8 w-8 items-center justify-center rounded-md bg-slate-900 text-sm text-white">J</span>
          <span>Jontro</span>
        </a>
        <button id="menu-button" class="md:hidden rounded-lg border border-slate-300 px-3 py-2 text-slate-700" aria-label="Toggle menu">Menu</button>
        <div id="menu-links" class="hidden md:flex md:flex-wrap md:items-center md:justify-end md:gap-4 text-sm text-slate-600">
          <a class="hover:text-slate-900" href="index.html">Home</a>
          <a class="hover:text-slate-900" href="products.html">Products</a>
          <a class="hover:text-slate-900" href="cart.html">Cart</a>
          <a class="hover:text-slate-900" href="orders.html">Orders</a>
          <a class="hover:text-slate-900" href="messages.html">Messages</a>
          ${loggedIn ? `
            <a class="hover:text-slate-900" href="profile.html">Profile</a>
            ${seller ? '<a class="hover:text-slate-900" href="seller.html">Seller Dashboard</a>' : ''}
            ${seller ? '<a class="hover:text-slate-900" href="bundle.html">Bundles</a>' : ''}
            <button id="logout-button" class="rounded-lg border border-slate-300 px-3 py-2 font-medium text-slate-700 hover:bg-slate-50">Logout</button>
          ` : `
            <a class="rounded-lg px-3 py-2 font-medium hover:text-slate-900" href="login.html">Login</a>
            <a class="bg-slate-900 text-white rounded-lg px-4 py-2 font-medium hover:bg-slate-800" href="register.html">Register</a>
          `}
        </div>
      </div>
    </nav>`;

  const button = document.getElementById('menu-button');
  const links = document.getElementById('menu-links');
  button.addEventListener('click', () => {
    links.classList.toggle('hidden');
    links.classList.toggle('absolute');
    links.classList.toggle('left-0');
    links.classList.toggle('right-0');
    links.classList.toggle('top-16');
    links.classList.toggle('flex');
    links.classList.toggle('flex-col');
    links.classList.toggle('bg-white');
    links.classList.toggle('p-4');
  });

  const logoutButton = document.getElementById('logout-button');
  if (logoutButton) logoutButton.addEventListener('click', logout);
}
