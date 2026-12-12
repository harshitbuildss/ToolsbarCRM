import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || (import.meta.env.PROD ? '/api' : 'http://localhost:5000/api'),
  headers: {
    'Content-Type': 'application/json'
  }
});

let tokenGetter = null;

export const setTokenGetter = (fn) => {
  tokenGetter = fn;
};

api.interceptors.request.use(async (config) => {
  if (tokenGetter) {
    try {
      const clerkToken = await tokenGetter();
      if (clerkToken) {
        config.headers.Authorization = `Bearer ${clerkToken}`;
        return config;
      }
    } catch {
      // ignore
    }
  }
  const localToken = localStorage.getItem('toolsbar_token');
  if (localToken) {
    config.headers.Authorization = `Bearer ${localToken}`;
  }
  return config;
});

api.interceptors.response.use((response) => {
  const method = (response.config?.method || '').toLowerCase();
  const url = response.config?.url || '';
  if (['post', 'put', 'patch', 'delete'].includes(method) && (url.includes('/admin') || url.includes('/cloud'))) {
    try {
      new BroadcastChannel('toolsbar_sync').postMessage({ type: 'panel_updated', url, ts: Date.now() });
    } catch {}
  }
  return response;
});

export default api;
