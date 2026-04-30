import { PaymentMethod } from '@/types';

// ─── Format Rupiah ────────────────────────────────────────────
export const formatRupiah = (amount: number): string => {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
};

// ─── Format Angka ─────────────────────────────────────────────
export const formatNumber = (num: number): string => {
  return new Intl.NumberFormat('id-ID').format(num);
};

// ─── Format Tanggal ───────────────────────────────────────────
export const formatDate = (dateStr: string): string => {
  const date = new Date(dateStr);
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(date);
};

export const formatDateTime = (dateStr: string): string => {
  const date = new Date(dateStr);
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
};

export const formatTime = (dateStr: string): string => {
  const date = new Date(dateStr);
  return new Intl.DateTimeFormat('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
};

export const today = (): string => {
  return new Date().toISOString().split('T')[0];
};

// ─── Order Number ─────────────────────────────────────────────
export const generateOrderNumber = (): string => {
  const now = new Date();
  const date = now.toISOString().slice(2, 10).replace(/-/g, '');
  const random = Math.floor(Math.random() * 9999).toString().padStart(4, '0');
  return `INV${date}${random}`;
};

// ─── UUID ─────────────────────────────────────────────────────
export const generateId = (): string => {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
};

// ─── Metode Bayar ─────────────────────────────────────────────
export const paymentMethodLabel: Record<PaymentMethod, string> = {
  cash: 'Tunai',
  qris: 'QRIS',
  transfer: 'Transfer Bank',
  debit: 'Kartu Debit',
  credit: 'Kartu Kredit',
};

export const paymentMethodIcon: Record<PaymentMethod, string> = {
  cash: 'payments',
  qris: 'qr-code',
  transfer: 'account-balance',
  debit: 'credit-card',
  credit: 'credit-score',
};

// ─── Validasi ─────────────────────────────────────────────────
export const isValidPhone = (phone: string): boolean => {
  return /^(\+62|62|0)[0-9]{8,12}$/.test(phone.replace(/\s/g, ''));
};

export const isValidEmail = (email: string): boolean => {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
};

// ─── Stok ─────────────────────────────────────────────────────
export const stockStatus = (stock: number, alert: number) => {
  if (stock === 0) return { label: 'Habis', color: '#EF4444' };
  if (stock <= alert) return { label: 'Stok Rendah', color: '#F59E0B' };
  return { label: 'Tersedia', color: '#10B981' };
};
