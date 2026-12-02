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

export default api;
