import { api } from './api.js';
import { renderNavbar } from './navbar.js';

renderNavbar();

const form = document.getElementById('register-form');

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  document.querySelectorAll('[id$="-error"]').forEach((element) => { element.textContent = ''; });
  document.getElementById('register-error').textContent = '';
  document.getElementById('register-success').textContent = '';

  const name = document.getElementById('name').value.trim();
  const email = document.getElementById('email').value.trim();
  const role = document.getElementById('role').value;
  const password = document.getElementById('password').value;
  const confirmPassword = document.getElementById('confirm-password').value;
  let valid = true;

  if (!name) { document.getElementById('name-error').textContent = 'Name is required'; valid = false; }
  if (!email) { document.getElementById('email-error').textContent = 'Email is required'; valid = false; }
  if (!role) { document.getElementById('role-error').textContent = 'Role is required'; valid = false; }
  if (password.length < 8) { document.getElementById('password-error').textContent = 'Password must be at least 8 characters'; valid = false; }
  if (password !== confirmPassword) { document.getElementById('confirm-error').textContent = 'Passwords do not match'; valid = false; }
  if (!valid) return;

  const button = form.querySelector('button');
  button.disabled = true;
  try {
    await api('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ name, email, role, password })
    });
    document.getElementById('register-success').textContent = 'Account created. Redirecting to login...';
    setTimeout(() => { window.location.href = 'login.html'; }, 900);
  } catch (error) {
    document.getElementById('register-error').textContent = error.message;
  } finally {
    button.disabled = false;
  }
});
