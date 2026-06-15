import axios from 'axios';

const api = axios.create({
  baseURL: '/api',
  headers: { 'Content-Type': 'application/json' },
  withCredentials: true,
});

// Attach token to every request
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('attendx_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Handle token expiry
api.interceptors.response.use(
  (response) => response,
  (error) => {
    console.log('[Axios Interceptor Error]', {
      status: error.response?.status,
      url: error.config?.url,
      method: error.config?.method,
      data: error.response?.data
    });
    const isPublicAuthRoute = error.config?.url?.includes('/auth/') && !error.config?.url?.includes('/auth/me');
    console.log('[Axios Interceptor Error] isPublicAuthRoute:', isPublicAuthRoute);
    if (error.response?.status === 401 && !isPublicAuthRoute) {
      console.log('[Axios Interceptor Error] Redirecting to /login due to 401');
      localStorage.removeItem('attendx_token');
      localStorage.removeItem('attendx_user');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

export default api;
