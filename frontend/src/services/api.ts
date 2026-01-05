import axios from 'axios';

// Base URL - will be replaced with actual backend URL
const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor to add auth token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('authToken');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor for error handling
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('authToken');
      window.location.href = '/auth';
    }
    return Promise.reject(error);
  }
);

// Auth endpoints
export const authAPI = {
  login: (email: string, password: string) =>
    api.post('/auth/login', { email, password }),
  signup: (data: { name: string; email: string; password: string }) =>
    api.post('/auth/signup', data),
  logout: () => api.post('/auth/logout'),
  getProfile: () => api.get('/auth/profile'),
};

// Stock endpoints
export const stockAPI = {
  search: (query: string) => api.get(`/stocks/search?q=${query}`),
  getDetails: (symbol: string) => api.get(`/stocks/${symbol}`),
  getPrice: (symbol: string) => api.get(`/stocks/${symbol}/price`),
  getIndicators: (symbol: string) => api.get(`/stocks/${symbol}/indicators`),
  getHistory: (symbol: string, period: string) =>
    api.get(`/stocks/${symbol}/history?period=${period}`),
};

// AI Signal endpoints
export const signalAPI = {
  getSignal: (symbol: string) => api.get(`/signals/${symbol}`),
  getExplanation: (symbol: string) => api.get(`/signals/${symbol}/explain`),
  getFeatureImportance: (symbol: string) => api.get(`/signals/${symbol}/features`),
};

// Sentiment endpoints
export const sentimentAPI = {
  getSentiment: (symbol: string) => api.get(`/sentiment/${symbol}`),
  getNews: (symbol: string) => api.get(`/sentiment/${symbol}/news`),
};

// Risk endpoints
export const riskAPI = {
  getRiskMetrics: (symbol: string) => api.get(`/risk/${symbol}`),
  getVIX: () => api.get('/risk/vix'),
};

// Watchlist endpoints
export const watchlistAPI = {
  getWatchlist: () => api.get('/watchlist'),
  addStock: (symbol: string) => api.post('/watchlist', { symbol }),
  removeStock: (symbol: string) => api.delete(`/watchlist/${symbol}`),
};

// Demo trading endpoints
export const tradingAPI = {
  getPortfolio: () => api.get('/trading/portfolio'),
  getTrades: () => api.get('/trading/trades'),
  placeTrade: (data: { symbol: string; type: 'buy' | 'sell'; quantity: number }) =>
    api.post('/trading/trade', data),
};

// Alerts endpoints
export const alertsAPI = {
  getAlerts: () => api.get('/alerts'),
  createAlert: (data: { symbol: string; condition: string; value: number }) =>
    api.post('/alerts', data),
  deleteAlert: (id: string) => api.delete(`/alerts/${id}`),
};

export default api;
