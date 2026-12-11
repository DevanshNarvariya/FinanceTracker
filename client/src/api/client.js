import axios from 'axios';

const TOKEN_KEY = 'ledger_token';

export function getStoredToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function setStoredToken(token) {
  localStorage.setItem(TOKEN_KEY, token);
}

export function clearStoredToken() {
  localStorage.removeItem(TOKEN_KEY);
}

export const apiClient = axios.create({
  baseURL: '/api',
  headers: {
    'Content-Type': 'application/json',
  },
});

apiClient.interceptors.request.use((config) => {
  const token = getStoredToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error?.response?.status;
    const url = error?.config?.url || '';
    if (status === 401 && !url.includes('/auth/login') && !url.includes('/auth/register')) {
      clearStoredToken();
      window.dispatchEvent(new Event('ledger:unauthorized'));
    }
    return Promise.reject(error);
  }
);

export function getApiErrorMessage(error, fallback = 'Something went wrong') {
  const apiErr = error?.response?.data?.error;
  if (apiErr?.details?.length) {
    return apiErr.details.map((d) => d.message).join('. ');
  }
  return apiErr?.message || error?.message || fallback;
}

export async function registerUser(payload) {
  const { data } = await apiClient.post('/auth/register', payload);
  return data.data;
}

export async function loginUser(payload) {
  const { data } = await apiClient.post('/auth/login', payload);
  return data.data;
}

export async function fetchCurrentUser() {
  const { data } = await apiClient.get('/auth/me');
  return data.data;
}

export async function updateCurrentUser(payload) {
  const { data } = await apiClient.put('/auth/me', payload);
  return data.data;
}

export async function fetchTransactions(params = {}) {
  const { data } = await apiClient.get('/transactions', { params });
  return data.data;
}

export async function createTransaction(payload) {
  const { data } = await apiClient.post('/transactions', payload);
  return data.data;
}

export async function updateTransaction(id, payload) {
  const { data } = await apiClient.put(`/transactions/${id}`, payload);
  return data.data;
}

export async function deleteTransaction(id) {
  const { data } = await apiClient.delete(`/transactions/${id}`);
  return data.data;
}

export async function fetchBudgets(params = {}) {
  const { data } = await apiClient.get('/budgets', { params });
  return data.data;
}

export async function createBudget(payload) {
  const { data } = await apiClient.post('/budgets', payload);
  return data.data;
}

export async function updateBudget(id, payload) {
  const { data } = await apiClient.put(`/budgets/${id}`, payload);
  return data.data;
}

export async function deleteBudget(id) {
  const { data } = await apiClient.delete(`/budgets/${id}`);
  return data.data;
}

export async function fetchAnalyticsSummary(params = {}) {
  const { data } = await apiClient.get('/analytics/summary', { params });
  return data.data;
}
