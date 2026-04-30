// ─── User & Auth ─────────────────────────────────────────────
export type UserRole = 'owner' | 'manager' | 'cashier';

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  outlet_id: string;
  avatar_url?: string;
  created_at: string;
}

export interface AuthState {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
}

// ─── Outlet / Toko ───────────────────────────────────────────
export interface Outlet {
  id: string;
  name: string;
  address: string;
  phone: string;
  logo_url?: string;
  tax_rate: number; // e.g. 11 = 11%
  receipt_header?: string;
  receipt_footer?: string;
  npwp?: string;
}

// ─── Kategori ────────────────────────────────────────────────
export interface Category {
  id: string;
  name: string;
  parent_id?: string;
  outlet_id: string;
  icon?: string;
}

// ─── Produk ──────────────────────────────────────────────────
export interface Product {
  id: string;
  name: string;
  sku: string;
  barcode?: string;
  price: number;
  cost_price: number;
  stock: number;
  low_stock_alert: number;
  category_id: string;
  category?: Category;
  outlet_id: string;
  image_url?: string;
  is_active: boolean;
  has_variants: boolean;
  variants?: ProductVariant[];
  created_at: string;
  updated_at: string;
}

export interface ProductVariant {
  id: string;
  product_id: string;
  name: string;   // e.g. "Ukuran"
  value: string;  // e.g. "L"
  price_modifier: number;
  stock: number;
}

// ─── Keranjang / Cart ────────────────────────────────────────
export interface CartItem {
  product: Product;
  variant?: ProductVariant;
  qty: number;
  unit_price: number;
  discount_amount: number;
  discount_percent: number;
  subtotal: number;
  note?: string;
}

export interface Cart {
  items: CartItem[];
  customer?: Customer;
  discount_amount: number;
  discount_percent: number;
  tax_rate: number;
  subtotal: number;
  discount_total: number;
  tax_amount: number;
  total: number;
}

// ─── Pembayaran ──────────────────────────────────────────────
export type PaymentMethod = 'cash' | 'qris' | 'transfer' | 'debit' | 'credit';

export interface PaymentData {
  method: PaymentMethod;
  amount_received: number;
  change: number;
  reference?: string; // untuk transfer/QRIS
}

// ─── Transaksi / Order ───────────────────────────────────────
export type OrderStatus = 'pending' | 'paid' | 'cancelled' | 'refunded';

export interface Order {
  id: string;
  local_id?: string;
  order_number: string;
  outlet_id: string;
  cashier_id: string;
  cashier?: User;
  customer_id?: string;
  customer?: Customer;
  items: OrderItem[];
  subtotal: number;
  discount_amount: number;
  tax_amount: number;
  total: number;
  payment_method: PaymentMethod;
  payment_received: number;
  change: number;
  status: OrderStatus;
  notes?: string;
  created_at: string;
  synced: boolean;
}

export interface OrderItem {
  id: string;
  order_id: string;
  product_id: string;
  product?: Product;
  variant_id?: string;
  variant?: ProductVariant;
  qty: number;
  unit_price: number;
  discount_amount: number;
  subtotal: number;
}

// ─── Pelanggan ───────────────────────────────────────────────
export interface Customer {
  id: string;
  name: string;
  phone?: string;
  email?: string;
  points: number;
  outlet_id: string;
  created_at: string;
}

// ─── Stok ────────────────────────────────────────────────────
export type StockMovementType = 'in' | 'out' | 'adjustment' | 'sale' | 'void';

export interface StockMovement {
  id: string;
  product_id: string;
  product?: Product;
  type: StockMovementType;
  qty: number;
  note?: string;
  user_id: string;
  created_at: string;
}

// ─── Laporan ─────────────────────────────────────────────────
export interface SummaryReport {
  total_sales: number;
  total_transactions: number;
  avg_transaction: number;
  gross_profit: number;
  top_products: TopProduct[];
  sales_by_hour: SalesByHour[];
  payment_breakdown: PaymentBreakdown[];
}

export interface TopProduct {
  product_id: string;
  product_name: string;
  qty_sold: number;
  total_revenue: number;
}

export interface SalesByHour {
  hour: number;
  total: number;
  count: number;
}

export interface PaymentBreakdown {
  method: PaymentMethod;
  total: number;
  count: number;
}

// ─── Sync ────────────────────────────────────────────────────
export type SyncAction = 'insert' | 'update' | 'delete';

export interface SyncQueueItem {
  id: string;
  table_name: string;
  record_id: string;
  action: SyncAction;
  payload: string; // JSON
  created_at: string;
  retry_count: number;
}

// ─── Navigation ──────────────────────────────────────────────
export type RootStackParamList = {
  Auth: undefined;
  Main: undefined;
};

export type AuthStackParamList = {
  Login: undefined;
  PinUnlock: undefined;
};

export type MainTabParamList = {
  POS: undefined;
  Products: undefined;
  Orders: undefined;
  Reports: undefined;
  Settings: undefined;
};

export type ProductsStackParamList = {
  ProductList: undefined;
  ProductDetail: { id: string };
  ProductForm: { id?: string };
  CategoryList: undefined;
  StockManagement: { productId: string };
};

export type OrdersStackParamList = {
  OrderList: undefined;
  OrderDetail: { id: string };
};
