import axios from "axios";

// Always use relative `/api` so local dev (Vite proxy) and production (Nginx)
// behave identically. Do not override with env URLs (prevents production 404s
// when env values miss the `/api` prefix).
const API_URL = "/api";

const api = axios.create({
  baseURL: API_URL,
  headers: {
    "Content-Type": "application/json",
  },
});

// Request interceptor to add token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("token");
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  },
);

// Response interceptor to handle errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      const currentPath = window.location.pathname;
      // Don't redirect if already on auth pages or if this was a /auth/me call
      const isAuthPage = currentPath === '/login' || currentPath === '/register' || currentPath.startsWith('/admin');
      const isVerifyCall = error.config?.url?.includes('/auth/me');
      
      if (!isAuthPage && !isVerifyCall) {
        localStorage.removeItem("token");
        localStorage.removeItem("user");
        window.location.href = "/login";
      }
    }
    return Promise.reject(error);
  },
);

export default api;












