// js/auth.js
import { BASE, MOCK } from './api.js';

const TOKEN_KEY = 'token';
const ROLE_KEY = 'role';

/**
 * Save session after login.
 * @param {string} token - JWT token from backend
 * @param {{role?: string}} user - user object returned by POST /auth/login
 */
export function saveSession(token, user) {
  if (MOCK && token === 'mock-jwt-token-jontro') {
    localStorage.setItem(TOKEN_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_KEY);
  }
  localStorage.setItem(ROLE_KEY, (user && user.role) || 'customer');
}

export function getToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function getRole() {
  return localStorage.getItem(ROLE_KEY);
}

export function isLoggedIn() {
  return Boolean(getRole());
}

/**
 * Clear session and redirect to login page.
 */
export async function logout(redirectTo = 'login.html') {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(ROLE_KEY);
  if (!MOCK) {
    try {
      await fetch(`${BASE}/auth/logout`, {
        method: 'POST',
        credentials: 'include',
      });
    } catch (error) {
      console.error('Logout cookie could not be cleared:', error);
    }
  }
  if (redirectTo) {
    window.location.href = redirectTo;
  }
}

/**
 * Protect pages that require a logged-in user.
 */
export function requireLogin() {
  if (!isLoggedIn()) {
    window.location.href = 'login.html';
    return false;
  }
  return true;
}

/**
 * Protect pages that are only for sellers.
 */
export function requireSeller() {
  const role = getRole();
  // CHECK: backend admin role needed
  if (!isLoggedIn() || !['seller', 'admin'].includes(role)) {
    window.location.href = 'index.html';
    return false;
  }
  return true;
}

/**
 * Protect pages that are only for administrators.
 * // CHECK: backend admin role needed
 */
export function requireAdmin() {
  if (!isLoggedIn() || getRole() !== 'admin') {
    window.location.href = 'index.html';
    return false;
  }
  return true;
}
