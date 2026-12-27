export function saveSession(token, user) {
  localStorage.setItem('token', token);
  localStorage.setItem('role', user.role);
}

export function getToken() {
  return localStorage.getItem('token');
}

export function getRole() {
  return localStorage.getItem('role');
}

export function isLoggedIn() {
  return Boolean(getToken());
}

export function logout() {
  localStorage.removeItem('token');
  localStorage.removeItem('role');
  window.location.href = 'login.html';
}

export function requireLogin() {
  if (!isLoggedIn()) {
    window.location.href = 'login.html';
  }
}

export function requireSeller() {
  if (!isLoggedIn()) {
    window.location.href = 'login.html';
  } else if (getRole() !== 'seller') {
    window.location.href = 'index.html';
  }
}
