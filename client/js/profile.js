import { api } from './api.js';
import { requireLogin } from './auth.js';
import { renderNavbar } from './navbar.js?v=3';

requireLogin();
renderNavbar();

const nameInput = document.getElementById('name');
const emailInput = document.getElementById('email');
const nameMessage = document.getElementById('name-message');
const passwordMessage = document.getElementById('password-message');

async function loadProfile() {
  try {
    const profile = await api('/users/me');
    nameInput.value = profile.name || '';
    emailInput.value = profile.email || '';
    const name = profile.name || 'Jontro Member';
    document.getElementById('profile-name').textContent = name;
    document.getElementById('profile-email').textContent = profile.email || '';
    document.getElementById('profile-role').textContent = String(profile.role || 'customer').replace(/^\w/, (c) => c.toUpperCase());
    document.getElementById('profile-avatar').textContent = name.split(/\s+/).map((part) => part[0]).join('').slice(0, 2).toUpperCase();
    document.getElementById('profile-member').textContent = profile.created_at
      ? `Member since ${new Date(profile.created_at).toLocaleDateString()}`
      : 'Active Jontro marketplace member';
  } catch (error) {
    nameMessage.textContent = error.message;
  }
}

document.getElementById('name-form').addEventListener('submit', async (event) => {
  event.preventDefault();
  nameMessage.textContent = '';
  const name = nameInput.value.trim();
  if (!name) {
    nameMessage.textContent = 'Name is required';
    nameMessage.className = 'text-red-600';
    return;
  }
  try {
    await api('/users/me', { method: 'PUT', body: JSON.stringify({ name }) });
    nameMessage.textContent = 'Name updated successfully';
    nameMessage.className = 'text-green-600';
  } catch (error) {
    nameMessage.textContent = error.message;
    nameMessage.className = 'text-red-600';
  }
});

document.getElementById('password-form').addEventListener('submit', async (event) => {
  event.preventDefault();
  passwordMessage.textContent = '';
  const currentPassword = document.getElementById('current-password').value;
  const newPassword = document.getElementById('new-password').value;
  if (newPassword.length < 8) {
    passwordMessage.textContent = 'New password must be at least 8 characters';
    passwordMessage.className = 'text-red-600';
    return;
  }
  try {
    await api('/users/me', {
      method: 'PUT',
      body: JSON.stringify({ currentPassword, newPassword })
    });
    passwordMessage.textContent = 'Password changed successfully';
    passwordMessage.className = 'text-green-600';
  } catch (error) {
    passwordMessage.textContent = error.message;
    passwordMessage.className = 'text-red-600';
  }
});

loadProfile();
