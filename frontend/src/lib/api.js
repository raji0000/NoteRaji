import axios from 'axios';

// Single Axios instance for the whole app.
// Dev: Vite proxies /api → Laravel (vite.config.js).
// Docker/prod: same-origin /api (frontend served alongside backend).
const api = axios.create({
  baseURL: '/api',
  headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
});

// Attach Sanctum bearer token on every request.
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('noteraji_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// A 401 means the token is dead (logout elsewhere / expired):
// drop it so the router sends the user back to /login.
api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401 && localStorage.getItem('noteraji_token')) {
      localStorage.removeItem('noteraji_token');
      localStorage.removeItem('noteraji_user');
      if (!window.location.pathname.startsWith('/login')) {
        window.location.href = '/login';
      }
    }
    return Promise.reject(err);
  },
);

export default api;

// Laravel returns {message, errors:{field:[...]}} — show the first message.
export function apiErrorMessage(err, fallback) {
  const data = err.response?.data;
  if (data?.errors) {
    const first = Object.values(data.errors)[0];
    if (Array.isArray(first) && first[0]) return first[0];
  }
  return data?.message || fallback;
}
