// js/login.js
// Powers login.html (Role Select + validation + POST /auth/login).

import { api } from './api.js';
import { saveSession } from './auth.js';
import { renderNavbar } from './navbar.js?v=3';

renderNavbar();

const form = document.getElementById('login-form');
const emailInput = document.getElementById('email');
const passwordInput = document.getElementById('password');
const emailError = document.getElementById('email-error');
const passwordError = document.getElementById('password-error');
const formError = document.getElementById('form-error');
const submitBtn = document.getElementById('submit-btn');

let selectedRole = 'customer';

// Segmented role toggle
document.querySelectorAll('.role-tab').forEach((tab) => {
  tab.addEventListener('click', () => {
    selectedRole = tab.getAttribute('data-role') || 'customer';
    document.querySelectorAll('.role-tab').forEach((btn) => {
      btn.className = 'role-tab h-9 rounded-md text-xs font-semibold text-slate-500 hover:text-slate-900 transition';
    });
    tab.className = 'role-tab h-9 rounded-md bg-white shadow-sm text-xs font-bold text-slate-900 transition';
  });
});

function clearErrors() {
  [emailError, passwordError, formError].forEach((el) => {
    el.textContent = '';
    el.classList.add('hidden');
  });
}

function showFieldError(el, message) {
  el.textContent = message;
  el.classList.remove('hidden');
}

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  clearErrors();

  const email = emailInput.value.trim();
  const password = passwordInput.value;
  let valid = true;

  if (!email) {
    showFieldError(emailError, 'Please enter your email address.');
    valid = false;
  } else if (!email.includes('@')) {
    // Backend expects { email, password }
    showFieldError(emailError, 'Please enter a valid email address.');
    valid = false;
  }

  if (!password) {
    showFieldError(passwordError, 'Please enter your password.');
    valid = false;
  }

  if (!valid) return;

  submitBtn.disabled = true;
  submitBtn.textContent = 'Signing in...';

  try {
    const res = await api('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });

    if (!res || !res.user) {
      throw new Error('Invalid response from server.');
    }

    if (selectedRole === 'customer' && res.user.role !== 'customer') {
      await api('/auth/logout', { method: 'POST' }).catch(() => {});
      throw new Error('Please use the Seller / Admin tab to sign in.');
    }
    if (selectedRole !== 'customer' && res.user.role === 'customer') {
      await api('/auth/logout', { method: 'POST' }).catch(() => {});
      throw new Error('Please use the Customer tab to sign in.');
    }

    const user = res.user;
    saveSession(res.token, user);
    if (user.role === 'admin') {
      window.location.href = 'admin.html';
      return;
    }

    window.location.href = 'index.html';
  } catch (err) {
    showFieldError(formError, err.message || 'Sign in failed. Please try again.');
  } finally {
    submitBtn.disabled = false;
    submitBtn.textContent = 'Sign in securely';
  }
});
