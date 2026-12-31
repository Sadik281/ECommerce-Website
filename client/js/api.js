// js/api.js
// Shared API helper for Jontro frontend.
// Open any page with ?mock=1 for a demo session, or ?mock=0 to return to live data.

const isLocal = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
export const BASE = isLocal
  ? 'http://localhost:5000/api'
  : 'https://jontro-backend-pnr7.onrender.com/api';
const mockSetting = new URLSearchParams(window.location.search).get('mock');
if (mockSetting === '1' || mockSetting === '0') {
  sessionStorage.setItem('jontro-mock', mockSetting);
}
export const MOCK = sessionStorage.getItem('jontro-mock') === '1';

import { handleMockRequest } from './mocks.js';

/**
 * Call the backend REST API using fetch().
 * @param {string} path - API path starting with "/", e.g. "/products"
 * @param {RequestInit} options - fetch options (method, body, headers, etc.)
 * @returns {Promise<any>} parsed JSON response
 */
export async function api(path, options = {}) {
  if (MOCK) {
    return handleMockRequest(path, options);
  }

  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {}),
  };

  // Attach JWT token when user is logged in
  const token = localStorage.getItem('token');
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  let response;
  try {
    response = await fetch(`${BASE}${path}`, {
      ...options,
      headers,
      credentials: 'include',
    });
  } catch (networkErr) {
    throw new Error('Cannot reach server. Make sure the backend is running on http://localhost:5000.');
  }

  // Safely parse JSON (some DELETE responses may be empty)
  let data = null;
  const text = await response.text();
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = { message: text };
    }
  }

  if (!response.ok) {
    const message = (data && data.message) || `Request failed (${response.status})`;
    throw new Error(message);
  }

  return data;
}

/**
 * Format a number as Bangladeshi Taka (e.g. 26500 -> "৳26,500")
 */
export function formatBDT(amount) {
  const num = Number(amount) || 0;
  return `৳${num.toLocaleString('en-US')}`;
}

/**
 * Show a simple floating toast message at the bottom-right corner.
 */
export function showToast(message, type = 'success') {
  const existing = document.getElementById('jontro-toast');
  if (existing) existing.remove();

  const colors =
    type === 'error'
      ? 'bg-red-600 text-white'
      : type === 'info'
      ? 'bg-slate-900 text-white'
      : 'bg-emerald-600 text-white';

  const toast = document.createElement('div');
  toast.id = 'jontro-toast';
  toast.className = `jontro-toast fixed bottom-5 right-5 z-50 px-4 py-2.5 rounded-lg shadow-lg text-sm font-medium ${colors}`;
  toast.textContent = message;
  document.body.appendChild(toast);

  setTimeout(() => {
    toast.remove();
  }, 2600);
}
