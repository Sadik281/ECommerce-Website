export const BASE = 'http://localhost:5000/api';

// All page API calls go through this helper.
export async function api(path, options = {}) {
  const headers = { ...(options.headers || {}) };
  const token = localStorage.getItem('token');
  if (options.body && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  try {
    const response = await fetch(`${BASE}${path}`, { ...options, headers });
    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.message || 'Request failed');
    }
    return data;
  } catch (error) {
    if (error instanceof TypeError || error.message === 'Failed to fetch') {
      throw new Error('Cannot reach server');
    }
    throw error;
  }
}
