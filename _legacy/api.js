const API_BASE_URL = import.meta.env.VITE_GAS_API_URL || '/api';

const TOKEN_KEY = 'baa_token';
const USER_KEY = 'baa_user';

export function getToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function setToken(token) {
  localStorage.setItem(TOKEN_KEY, token);
}

export function removeToken() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
}

export function getUser() {
  try {
    const raw = localStorage.getItem(USER_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function setUser(user) {
  localStorage.setItem(USER_KEY, JSON.stringify(user));
}

async function request(action, payload = {}, method = 'POST') {
  const token = getToken();

  if (method === 'GET') {
    const queryParams = new URLSearchParams({ action, ...payload });
    if (token) queryParams.set('token', token);
    const url = `${API_BASE_URL}?${queryParams.toString()}`;

    const res = await fetch(url, {
      method: 'GET',
    });

    if (!res.ok && res.status !== 200) {
      const text = await res.text().catch(() => '');
      throw new Error(`Server error (${res.status}): ${text}`);
    }

    const data = await res.json();
    if (!data.success) {
      throw new Error(data.message || 'Gagal memproses request');
    }
    return data;
  }

  // POST
  const body = { action, ...payload };
  if (token) body.token = token;

  const res = await fetch(API_BASE_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify(body),
  });

  if (!res.ok && res.status !== 200) {
    const text = await res.text().catch(() => '');
    throw new Error(`Server error (${res.status}): ${text}`);
  }

  const data = await res.json();
  if (!data.success) {
    throw new Error(data.message || 'Gagal memproses request');
  }
  return data;
}

export function apiPost(action, payload = {}) {
  return request(action, payload, 'POST');
}

export function apiGet(action, params = {}) {
  return request(action, params, 'GET');
}
