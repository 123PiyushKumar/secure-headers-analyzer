import axios from 'axios';

const baseURL = import.meta.env.VITE_API_URL || '/api';

export const api = axios.create({
  baseURL,
  timeout: 15000
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('hg_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (res) => res,
  async (err) => {
    const original = err.config;
    if (err.response?.status === 401 && !original?._retry) {
      const refreshToken = localStorage.getItem('hg_refresh_token');
      if (refreshToken) {
        original._retry = true;
        try {
          const { data } = await axios.post(`${baseURL}/auth/refresh`, { refreshToken });
          localStorage.setItem('hg_token', data.token);
          localStorage.setItem('hg_refresh_token', data.refreshToken);
          original.headers.Authorization = `Bearer ${data.token}`;
          return api(original);
        } catch {
          localStorage.removeItem('hg_token');
          localStorage.removeItem('hg_refresh_token');
          localStorage.removeItem('hg_user');
        }
      }
    }
    return Promise.reject(err);
  }
);
