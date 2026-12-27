// js/register.js
// Powers register.html (Role Select + validation + POST /auth/register).

import { api, showToast } from './api.js';

const form = document.getElementById('register-form');
const nameInput = document.getElementById('name');
const emailInput = document.getElementById('email');
const passwordInput = document.getElementById('password');
const confirmInput = document.getElementById('confirm-password');

const nameError = document.getElementById('name-error');
const emailError = document.getElementById('email-error');
const passwordError = document.getElementById('password-error');
const confirmError = document.getElementById('confirm-error');
const formError = document.getElementById('form-error');
const submitBtn = document.getElementById('submit-btn');

let selectedRole = 'customer';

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
  [nameError, emailError, passwordError, confirmError, formError].forEach((el) => {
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

  const name = nameInput.value.trim();
  const email = emailInput.value.trim();
  const password = passwordInput.value;
  const confirm = confirmInput.value;
  let valid = true;

  if (name.length < 2) {
    showFieldError(nameError, 'Please enter your full name.');
    valid = false;
  }

  if (!email || !email.includes('@')) {
    showFieldError(emailError, 'Please enter a valid email address.');
    valid = false;
  }

  if (password.length < 8) {
    showFieldError(passwordError, 'Password must be at least 8 characters.');
    valid = false;
  }

  if (confirm !== password) {
    showFieldError(confirmError, 'Passwords do not match.');
    valid = false;
  }

  if (!valid) return;

  submitBtn.disabled = true;
  submitBtn.textContent = 'Creating account...';

  try {
    await api('/auth/register', {
      method: 'POST',
      body: JSON.stringify({
        name,
        email,
        password,
        role: selectedRole,
      }),
    });

    showToast('Account created! Please sign in.');
    setTimeout(() => {
      window.location.href = 'login.html';
    }, 800);
  } catch (err) {
    showFieldError(formError, err.message || 'Registration failed. Please try again.');
  } finally {
    submitBtn.disabled = false;
    submitBtn.textContent = 'Create account';
  }
});
