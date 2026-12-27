import { api } from './api.js';
import { saveSession } from './auth.js';
import { renderNavbar } from './navbar.js';

renderNavbar();

const form = document.getElementById('login-form');
const errorMessage = document.getElementById('login-error');

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  errorMessage.textContent = '';
  const button = form.querySelector('button');
  button.disabled = true;

  try {
    const data = await api('/auth/login', {
      method: 'POST',
      body: JSON.stringify({
        email: document.getElementById('email').value.trim(),
        password: document.getElementById('password').value
      })
    });
    saveSession(data.token, data.user);
    window.location.href = 'index.html';
  } catch (error) {
    errorMessage.textContent = error.message === 'Cannot reach server'
      ? 'Cannot reach server'
      : 'Invalid email or password';
  } finally {
    button.disabled = false;
  }
});
