import { getRole, isLoggedIn, logout } from './auth.js';

export function renderNavbar() {
  const container = document.getElementById('navbar');
  if (!container) return;

  const loggedIn = isLoggedIn();
  const seller = getRole() === 'seller';
  container.innerHTML = `
    <nav class="bg-white shadow">
      <div class="mx-auto max-w-6xl p-4 flex items-center justify-between">
        <a href="index.html" class="font-bold text-indigo-600">E-Commerce</a>
        <button id="menu-button" class="md:hidden rounded-lg border px-3 py-2" aria-label="Toggle menu">Menu</button>
        <div id="menu-links" class="hidden md:flex md:flex-wrap md:items-center md:gap-4">
          <a class="text-indigo-600 hover:text-indigo-800" href="index.html">Home</a>
          <a class="text-indigo-600 hover:text-indigo-800" href="products.html">Products</a>
          <a class="text-indigo-600 hover:text-indigo-800" href="cart.html">Cart</a>
          <a class="text-indigo-600 hover:text-indigo-800" href="orders.html">Orders</a>
          <a class="text-indigo-600 hover:text-indigo-800" href="messages.html">Messages</a>
          ${loggedIn ? `
            <a class="text-indigo-600 hover:text-indigo-800" href="profile.html">Profile</a>
            ${seller ? '<a class="text-indigo-600 hover:text-indigo-800" href="seller.html">Seller Dashboard</a>' : ''}
            ${seller ? '<a class="text-indigo-600 hover:text-indigo-800" href="bundle.html">Bundles</a>' : ''}
            <button id="logout-button" class="text-indigo-600 hover:text-indigo-800">Logout</button>
          ` : `
            <a class="text-indigo-600 hover:text-indigo-800" href="login.html">Login</a>
            <a class="text-indigo-600 hover:text-indigo-800" href="register.html">Register</a>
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
