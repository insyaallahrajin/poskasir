import { apiClient } from './client';
import { Product, Order, SummaryReport, Category, Customer } from '@/types';

// ─── Auth ─────────────────────────────────────────────────────
export const authApi = {
  login: (email: string, password: string) =>
    apiClient.post<{ user: any; token: string }>('/auth/login', { email, password }),

  logout: () => apiClient.post('/auth/logout'),

  me: () => apiClient.get('/auth/me'),

  refresh: () => apiClient.post('/auth/refresh'),
};

// ─── Produk ───────────────────────────────────────────────────
export const productApi = {
  list: (params?: { search?: string; category_id?: string; page?: number }) =>
    apiClient.get<{ data: Product[]; total: number }>('/products', { params }),

  detail: (id: string) =>
    apiClient.get<Product>(`/products/${id}`),

  create: (data: Partial<Product>) =>
    apiClient.post<Product>('/products', data),

  update: (id: string, data: Partial<Product>) =>
    apiClient.put<Product>(`/products/${id}`, data),

  delete: (id: string) =>
    apiClient.delete(`/products/${id}`),

  sync: (since: string) =>
    apiClient.get<Product[]>('/products/sync', { params: { since } }),

  importCsv: (formData: FormData) =>
    apiClient.post('/products/import', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),
};

// ─── Kategori ─────────────────────────────────────────────────
export const categoryApi = {
  list: () => apiClient.get<Category[]>('/categories'),
  create: (data: Partial<Category>) => apiClient.post<Category>('/categories', data),
  update: (id: string, data: Partial<Category>) => apiClient.put<Category>(`/categories/${id}`, data),
  delete: (id: string) => apiClient.delete(`/categories/${id}`),
};

// ─── Orders ───────────────────────────────────────────────────
export const orderApi = {
  list: (params?: {
    start_date?: string;
    end_date?: string;
    cashier_id?: string;
    payment_method?: string;
    status?: string;
    page?: number;
  }) => apiClient.get<{ data: Order[]; total: number }>('/orders', { params }),

  create: (data: Partial<Order>) =>
    apiClient.post<Order>('/orders', data),

  bulkCreate: (orders: Partial<Order>[]) =>
    apiClient.post<{ created: number }>('/orders/bulk', { orders }),

  detail: (id: string) =>
    apiClient.get<Order>(`/orders/${id}`),

  void: (id: string, reason: string) =>
    apiClient.post(`/orders/${id}/void`, { reason }),

  receipt: (id: string) =>
    apiClient.get(`/orders/${id}/receipt`),
};

// ─── Laporan ──────────────────────────────────────────────────
export const reportApi = {
  summary: (params: { period: 'today' | 'week' | 'month'; date?: string }) =>
    apiClient.get<SummaryReport>('/reports/summary', { params }),

  sales: (params: { start_date: string; end_date: string }) =>
    apiClient.get('/reports/sales', { params }),

  topProducts: (params: { start_date: string; end_date: string; limit?: number }) =>
    apiClient.get('/reports/products', { params }),

  exportPdf: (params: { start_date: string; end_date: string }) =>
    apiClient.get('/reports/export', { params, responseType: 'blob' }),
};

// ─── Pelanggan ────────────────────────────────────────────────
export const customerApi = {
  list: (search?: string) =>
    apiClient.get<Customer[]>('/customers', { params: { search } }),

  create: (data: Partial<Customer>) =>
    apiClient.post<Customer>('/customers', data),

  update: (id: string, data: Partial<Customer>) =>
    apiClient.put<Customer>(`/customers/${id}`, data),

  history: (id: string) =>
    apiClient.get<Order[]>(`/customers/${id}/orders`),
};

// ─── Sync ─────────────────────────────────────────────────────
export const syncApi = {
  push: (payload: any) => apiClient.post('/sync', payload),
};
