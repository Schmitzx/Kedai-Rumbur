// Penghubung Vue <-> Express (REST API). Token login otomatis dikirim di header.
const BASE = import.meta.env.VITE_API_URL || '/api';
let token = localStorage.getItem('rumbur_token') || '';

export const setToken = (t) => {
  token = t || '';
  t ? localStorage.setItem('rumbur_token', t) : localStorage.removeItem('rumbur_token');
};

async function request(method, url, body) {
  let res;
  try {
    res = await fetch(BASE + url, {
      method,
      headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new Error('Tidak bisa terhubung ke server. Pastikan backend (npm start) dan MySQL Laragon sudah berjalan.');
  }
  const data = await res.json().catch(() => ({}));
  if (res.status === 401 && token && !url.startsWith('/auth/login')) {
    window.dispatchEvent(new Event('rumbur:unauthorized'));
  }
  if (!res.ok) throw new Error(data.message || `Permintaan gagal (${res.status})`);
  return data;
}

export const api = {
  get: (u) => request('GET', u),
  post: (u, b = {}) => request('POST', u, b),
  put: (u, b) => request('PUT', u, b),
  patch: (u, b) => request('PATCH', u, b),
  del: (u) => request('DELETE', u),
};
