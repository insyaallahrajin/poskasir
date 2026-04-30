import { open, QuickSQLiteConnection } from 'react-native-quick-sqlite';
import { Product, Order, OrderItem, SyncQueueItem } from '@/types';

let db: QuickSQLiteConnection;

// ─── Inisialisasi Database ────────────────────────────────────
export const initDatabase = async (): Promise<void> => {
  db = open({ name: 'rapidpos.db' });

  // Buat tabel jika belum ada
  await db.executeAsync(`
    CREATE TABLE IF NOT EXISTS categories (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      parent_id TEXT,
      outlet_id TEXT NOT NULL,
      icon TEXT
    );
  `);

  await db.executeAsync(`
    CREATE TABLE IF NOT EXISTS products (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      sku TEXT,
      barcode TEXT,
      price REAL NOT NULL,
      cost_price REAL DEFAULT 0,
      stock INTEGER DEFAULT 0,
      low_stock_alert INTEGER DEFAULT 5,
      category_id TEXT,
      outlet_id TEXT,
      image_url TEXT,
      is_active INTEGER DEFAULT 1,
      has_variants INTEGER DEFAULT 0,
      updated_at TEXT,
      synced_at TEXT
    );
  `);

  await db.executeAsync(`
    CREATE TABLE IF NOT EXISTS orders (
      id TEXT PRIMARY KEY,
      local_id TEXT,
      order_number TEXT NOT NULL,
      cashier_id TEXT NOT NULL,
      customer_id TEXT,
      subtotal REAL NOT NULL,
      discount_amount REAL DEFAULT 0,
      tax_amount REAL DEFAULT 0,
      total REAL NOT NULL,
      payment_method TEXT NOT NULL,
      payment_received REAL NOT NULL,
      change_amount REAL DEFAULT 0,
      status TEXT DEFAULT 'paid',
      notes TEXT,
      created_at TEXT NOT NULL,
      synced INTEGER DEFAULT 0
    );
  `);

  await db.executeAsync(`
    CREATE TABLE IF NOT EXISTS order_items (
      id TEXT PRIMARY KEY,
      order_id TEXT NOT NULL,
      product_id TEXT NOT NULL,
      variant_id TEXT,
      product_name TEXT NOT NULL,
      qty INTEGER NOT NULL,
      unit_price REAL NOT NULL,
      discount_amount REAL DEFAULT 0,
      subtotal REAL NOT NULL
    );
  `);

  await db.executeAsync(`
    CREATE TABLE IF NOT EXISTS sync_queue (
      id TEXT PRIMARY KEY,
      table_name TEXT NOT NULL,
      record_id TEXT NOT NULL,
      action TEXT NOT NULL,
      payload TEXT NOT NULL,
      created_at TEXT NOT NULL,
      retry_count INTEGER DEFAULT 0
    );
  `);

  // Index untuk performa
  await db.executeAsync(`CREATE INDEX IF NOT EXISTS idx_products_barcode ON products(barcode);`);
  await db.executeAsync(`CREATE INDEX IF NOT EXISTS idx_orders_created ON orders(created_at);`);
  await db.executeAsync(`CREATE INDEX IF NOT EXISTS idx_orders_synced ON orders(synced);`);
};

// ─── Products ─────────────────────────────────────────────────
export const localProductService = {
  getAll: async (search?: string, categoryId?: string): Promise<Product[]> => {
    let query = 'SELECT * FROM products WHERE is_active = 1';
    const params: any[] = [];

    if (search) {
      query += ' AND (name LIKE ? OR barcode = ? OR sku LIKE ?)';
      params.push(`%${search}%`, search, `%${search}%`);
    }
    if (categoryId) {
      query += ' AND category_id = ?';
      params.push(categoryId);
    }

    query += ' ORDER BY name ASC';
    const result = await db.executeAsync(query, params);
    return result.rows?._array ?? [];
  },

  getByBarcode: async (barcode: string): Promise<Product | null> => {
    const result = await db.executeAsync(
      'SELECT * FROM products WHERE barcode = ? AND is_active = 1',
      [barcode],
    );
    return result.rows?._array?.[0] ?? null;
  },

  upsert: async (product: Product): Promise<void> => {
    await db.executeAsync(
      `INSERT OR REPLACE INTO products
       (id, name, sku, barcode, price, cost_price, stock, low_stock_alert,
        category_id, outlet_id, image_url, is_active, has_variants, updated_at, synced_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        product.id, product.name, product.sku, product.barcode ?? null,
        product.price, product.cost_price, product.stock, product.low_stock_alert,
        product.category_id, product.outlet_id, product.image_url ?? null,
        product.is_active ? 1 : 0, product.has_variants ? 1 : 0,
        product.updated_at, new Date().toISOString(),
      ],
    );
  },

  updateStock: async (productId: string, newStock: number): Promise<void> => {
    await db.executeAsync(
      'UPDATE products SET stock = ? WHERE id = ?',
      [newStock, productId],
    );
  },

  getLowStock: async (threshold = 5): Promise<Product[]> => {
    const result = await db.executeAsync(
      'SELECT * FROM products WHERE stock <= ? AND is_active = 1 ORDER BY stock ASC',
      [threshold],
    );
    return result.rows?._array ?? [];
  },
};

// ─── Orders ───────────────────────────────────────────────────
export const localOrderService = {
  save: async (order: Order, items: OrderItem[]): Promise<void> => {
    // Simpan order
    await db.executeAsync(
      `INSERT INTO orders
       (id, local_id, order_number, cashier_id, customer_id, subtotal, discount_amount,
        tax_amount, total, payment_method, payment_received, change_amount, status, notes, created_at, synced)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        order.id, order.local_id ?? null, order.order_number,
        order.cashier_id, order.customer_id ?? null,
        order.subtotal, order.discount_amount, order.tax_amount, order.total,
        order.payment_method, order.payment_received, order.change,
        order.status, order.notes ?? null, order.created_at, 0,
      ],
    );

    // Simpan order items
    for (const item of items) {
      await db.executeAsync(
        `INSERT INTO order_items
         (id, order_id, product_id, variant_id, product_name, qty, unit_price, discount_amount, subtotal)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          item.id, item.order_id, item.product_id, item.variant_id ?? null,
          item.product?.name ?? '', item.qty, item.unit_price,
          item.discount_amount, item.subtotal,
        ],
      );

      // Kurangi stok
      await db.executeAsync(
        'UPDATE products SET stock = MAX(0, stock - ?) WHERE id = ?',
        [item.qty, item.product_id],
      );
    }
  },

  getUnsync: async (): Promise<any[]> => {
    const result = await db.executeAsync(
      'SELECT * FROM orders WHERE synced = 0 ORDER BY created_at ASC LIMIT 50',
    );
    return result.rows?._array ?? [];
  },

  markSynced: async (orderId: string): Promise<void> => {
    await db.executeAsync('UPDATE orders SET synced = 1 WHERE id = ?', [orderId]);
  },

  getByDate: async (date: string): Promise<any[]> => {
    const result = await db.executeAsync(
      "SELECT * FROM orders WHERE date(created_at) = ? ORDER BY created_at DESC",
      [date],
    );
    return result.rows?._array ?? [];
  },

  getTodaySummary: async (): Promise<{ total: number; count: number; profit: number }> => {
    const today = new Date().toISOString().split('T')[0];
    const result = await db.executeAsync(
      `SELECT
        COALESCE(SUM(total), 0) as total,
        COUNT(*) as count
       FROM orders
       WHERE date(created_at) = ? AND status = 'paid'`,
      [today],
    );
    const row = result.rows?._array?.[0];
    return { total: row?.total ?? 0, count: row?.count ?? 0, profit: 0 };
  },
};

// ─── Sync Queue ───────────────────────────────────────────────
export const syncQueueService = {
  add: async (item: Omit<SyncQueueItem, 'id' | 'created_at' | 'retry_count'>): Promise<void> => {
    const id = `sync_${Date.now()}_${Math.random().toString(36).slice(2)}`;
    await db.executeAsync(
      `INSERT INTO sync_queue (id, table_name, record_id, action, payload, created_at, retry_count)
       VALUES (?, ?, ?, ?, ?, ?, 0)`,
      [id, item.table_name, item.record_id, item.action, item.payload, new Date().toISOString()],
    );
  },

  getAll: async (): Promise<SyncQueueItem[]> => {
    const result = await db.executeAsync(
      'SELECT * FROM sync_queue WHERE retry_count < 5 ORDER BY created_at ASC',
    );
    return result.rows?._array ?? [];
  },

  remove: async (id: string): Promise<void> => {
    await db.executeAsync('DELETE FROM sync_queue WHERE id = ?', [id]);
  },

  incrementRetry: async (id: string): Promise<void> => {
    await db.executeAsync('UPDATE sync_queue SET retry_count = retry_count + 1 WHERE id = ?', [id]);
  },
};

export default { initDatabase, localProductService, localOrderService, syncQueueService };
