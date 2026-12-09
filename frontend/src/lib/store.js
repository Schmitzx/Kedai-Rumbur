import { reactive } from 'vue';
import { api, setToken } from './api';

export const state = reactive({
  user: JSON.parse(localStorage.getItem('rumbur_user') || 'null'),
  shift: null,
  toast: { show: false, msg: '', type: 'info' },
});

let timer;
export function showToast(msg, type = 'info') {
  state.toast = { show: true, msg, type };
  clearTimeout(timer);
  timer = setTimeout(() => (state.toast.show = false), 3200);
}

export async function login(username, password) {
  const { token, user } = await api.post('/auth/login', { username, password });
  setToken(token);
  state.user = user;
  localStorage.setItem('rumbur_user', JSON.stringify(user));
  return user;
}

export function logout() {
  setToken('');
  state.user = null;
  state.shift = null;
  localStorage.removeItem('rumbur_user');
}

export async function refreshShift() {
  try { state.shift = await api.get('/shifts/current'); } catch { /* diabaikan */ }
}

export const isOwner = () => state.user?.role === 'owner';
