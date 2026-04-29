import axios from 'axios';
import { useAuthStore } from '../stores/authStore';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000/api';

const api = axios.create({ baseURL: API_BASE_URL, headers: { 'Content-Type': 'application/json' } });

api.interceptors.request.use((config) => {
  const token = useAuthStore.getState().token;
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) { useAuthStore.getState().logout(); window.location.href = '/login'; }
    return Promise.reject(error);
  }
);

export const authAPI = {
  login: (email, password) => api.post('/auth/login', { email, password }),
  logout: () => api.post('/auth/logout'),
  register: (data) => api.post('/auth/register', data),
};

export const clientAPI = {
  getTickets: () => api.get('/clients/tickets'),
  getTicket: (id) => api.get(`/clients/tickets/${id}`),
  createTicket: (data) => api.post('/clients/tickets', data),
  updateTicket: (id, data) => api.put(`/clients/tickets/${id}`, data),
  getAnalyses: () => api.get('/clients/analyses'),
  requestAnalysis: (data) => api.post('/clients/analyses', data),
  getProfile: () => api.get('/clients/profile'),
  updateProfile: (data) => api.put('/clients/profile', data),
  getInvoices: () => api.get('/clients/invoices'),
  getInvoice: (id) => api.get(`/clients/invoices/${id}`),
  createInvoice: (data) => api.post('/clients/invoices', data),
};

export const partnerAPI = {
  getClients: () => api.get('/partners/clients'),
  getClient: (id) => api.get(`/partners/clients/${id}`),
  createClient: (data) => api.post('/partners/clients', data),
  getCommissions: () => api.get('/partners/commissions'),
  getReports: () => api.get('/partners/reports'),
  createReport: (data) => api.post('/partners/reports', data),
  downloadReport: (id) => api.get(`/partners/reports/${id}/download`, { responseType: 'blob' }),
  getInvoices: () => api.get('/partners/invoices'),
  getInvoice: (id) => api.get(`/partners/invoices/${id}`),
  reviewInvoice: (id, data) => api.put(`/partners/invoices/${id}`, data),
  analyseInvoice: (id) => api.post(`/partners/invoices/${id}/analyse`),
};

export const adminAPI = {
  getStats: () => api.get('/admin/stats'),
  getUsers: () => api.get('/admin/users'),
  createUser: (data) => api.post('/admin/users', data),
  updateUser: (id, data) => api.put(`/admin/users/${id}`, data),
  deleteUser: (id) => api.delete(`/admin/users/${id}`),
  getAuditLogs: () => api.get('/admin/audit'),
  getSettings: () => api.get('/admin/settings'),
  updateSettings: (data) => api.put('/admin/settings', data),
};

export default api;
