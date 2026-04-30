// backend/src/modules/orders/order.routes.ts
import { Router } from 'express';
import { listOrders, createOrder, bulkCreateOrders, getOrder, voidOrder } from './order.controller';
import { requireRole } from '../../middlewares/auth';

export const orderRouter = Router();

orderRouter.get('/', listOrders);
orderRouter.post('/', createOrder);
orderRouter.post('/bulk', bulkCreateOrders);
orderRouter.get('/:id', getOrder);
orderRouter.post('/:id/void', requireRole('owner', 'manager'), voidOrder);

// ─────────────────────────────────────────────────────────────

// backend/src/modules/orders/order.controller.ts
import { Request, Response, NextFunction } from 'express';
import { PrismaClient } from '@prisma/client';
import { z } from 'zod';

const prisma = new PrismaClient();

const orderItemSchema = z.object({
  product_id: z.string(),
  variant_id: z.string().optional(),
  qty: z.number().int().min(1),
  unit_price: z.number().min(0),
  discount_amount: z.number().min(0).default(0),
  subtotal: z.number().min(0),
});

const createOrderSchema = z.object({
  order_number: z.string(),
  customer_id: z.string().optional(),
  subtotal: z.number().min(0),
  discount_amount: z.number().min(0).default(0),
  tax_amount: z.number().min(0).default(0),
  total: z.number().min(0),
  payment_method: z.enum(['cash', 'qris', 'transfer', 'debit', 'credit']),
  payment_received: z.number().min(0),
  change: z.number().min(0).default(0),
  status: z.enum(['pending', 'paid', 'cancelled', 'refunded']).default('paid'),
  notes: z.string().optional(),
  items: z.array(orderItemSchema),
  created_at: z.string().optional(),
});

export const listOrders = async (req: any, res: Response, next: NextFunction) => {
  try {
    const { start_date, end_date, cashier_id, payment_method, status, page = '1' } = req.query;
    const skip = (parseInt(page) - 1) * 20;

    const where: any = { outlet_id: req.user.outletId };
    if (start_date && end_date) {
      where.created_at = { gte: new Date(start_date), lte: new Date(end_date + 'T23:59:59') };
    }
    if (cashier_id) where.cashier_id = cashier_id;
    if (payment_method) where.payment_method = payment_method;
    if (status) where.status = status;

    const [data, total] = await Promise.all([
      prisma.order.findMany({
        where,
        include: {
          cashier: { select: { id: true, name: true } },
          customer: { select: { id: true, name: true } },
          items: { include: { product: { select: { id: true, name: true } } } },
        },
        orderBy: { created_at: 'desc' },
        skip,
        take: 20,
      }),
      prisma.order.count({ where }),
    ]);

    return res.json({ data, total });
  } catch (error) {
    next(error);
  }
};

export const createOrder = async (req: any, res: Response, next: NextFunction) => {
  try {
    const data = createOrderSchema.parse(req.body);
    const { items, ...orderData } = data;

    const order = await prisma.$transaction(async tx => {
      // Buat order
      const newOrder = await tx.order.create({
        data: {
          ...orderData,
          outlet_id: req.user.outletId,
          cashier_id: req.user.userId,
          created_at: orderData.created_at ? new Date(orderData.created_at) : new Date(),
          items: {
            create: items.map(item => ({
              product_id: item.product_id,
              variant_id: item.variant_id,
              qty: item.qty,
              unit_price: item.unit_price,
              discount_amount: item.discount_amount,
              subtotal: item.subtotal,
            })),
          },
        },
        include: { items: true },
      });

      // Update stok
      for (const item of items) {
        await tx.product.update({
          where: { id: item.product_id },
          data: { stock: { decrement: item.qty } },
        });

        // Log stok
        await tx.stockMovement.create({
          data: {
            product_id: item.product_id,
            type: 'sale',
            qty: -item.qty,
            note: `Penjualan: ${newOrder.order_number}`,
            user_id: req.user.userId,
          },
        });
      }

      return newOrder;
    });

    return res.status(201).json(order);
  } catch (error) {
    next(error);
  }
};

export const bulkCreateOrders = async (req: any, res: Response, next: NextFunction) => {
  try {
    const { orders } = req.body;
    if (!Array.isArray(orders) || orders.length === 0) {
      return res.status(400).json({ message: 'Data orders tidak valid' });
    }

    let created = 0;
    for (const orderData of orders) {
      try {
        await createOrder({ ...req, body: orderData } as any, res, () => {});
        created++;
      } catch (_) {
        // Skip order yang error (mungkin sudah ada)
      }
    }

    return res.json({ created, total: orders.length });
  } catch (error) {
    next(error);
  }
};

export const getOrder = async (req: any, res: Response, next: NextFunction) => {
  try {
    const order = await prisma.order.findFirst({
      where: { id: req.params.id, outlet_id: req.user.outletId },
      include: {
        cashier: { select: { id: true, name: true } },
        customer: true,
        items: {
          include: {
            product: true,
            variant: true,
          },
        },
      },
    });
    if (!order) return res.status(404).json({ message: 'Transaksi tidak ditemukan' });
    return res.json(order);
  } catch (error) {
    next(error);
  }
};

export const voidOrder = async (req: any, res: Response, next: NextFunction) => {
  try {
    const { reason } = req.body;
    const order = await prisma.order.findFirst({
      where: { id: req.params.id, outlet_id: req.user.outletId },
      include: { items: true },
    });

    if (!order) return res.status(404).json({ message: 'Transaksi tidak ditemukan' });
    if (order.status !== 'paid') {
      return res.status(400).json({ message: 'Transaksi ini tidak bisa di-void' });
    }

    await prisma.$transaction(async tx => {
      await tx.order.update({
        where: { id: order.id },
        data: { status: 'cancelled' },
      });

      // Kembalikan stok
      for (const item of order.items) {
        await tx.product.update({
          where: { id: item.product_id },
          data: { stock: { increment: item.qty } },
        });

        await tx.stockMovement.create({
          data: {
            product_id: item.product_id,
            type: 'void',
            qty: item.qty,
            note: `Void: ${order.order_number} - ${reason ?? 'Tanpa alasan'}`,
            user_id: req.user.userId,
          },
        });
      }
    });

    return res.json({ message: 'Transaksi berhasil di-void' });
  } catch (error) {
    next(error);
  }
};

// ─── Reports ──────────────────────────────────────────────────
// backend/src/modules/reports/report.routes.ts
import { Router } from 'express';
export const reportRouter = Router();
import { getSummary, getSalesReport, getTopProducts } from './report.controller';
reportRouter.get('/summary', getSummary);
reportRouter.get('/sales', getSalesReport);
reportRouter.get('/products', getTopProducts);

// backend/src/modules/reports/report.controller.ts
export const getSummary = async (req: any, res: Response, next: NextFunction) => {
  try {
    const { period = 'today' } = req.query;
    const outletId = req.user.outletId;

    const now = new Date();
    let start: Date, end: Date;

    if (period === 'today') {
      start = new Date(now.setHours(0, 0, 0, 0));
      end = new Date(now.setHours(23, 59, 59, 999));
    } else if (period === 'week') {
      const day = now.getDay();
      start = new Date(now);
      start.setDate(now.getDate() - day);
      start.setHours(0, 0, 0, 0);
      end = new Date();
    } else {
      start = new Date(now.getFullYear(), now.getMonth(), 1);
      end = new Date();
    }

    const [orders, topProducts] = await Promise.all([
      prisma.order.findMany({
        where: { outlet_id: outletId, status: 'paid', created_at: { gte: start, lte: end } },
        include: { items: { include: { product: { select: { cost_price: true } } } } },
      }),
      prisma.orderItem.groupBy({
        by: ['product_id'],
        where: {
          order: { outlet_id: outletId, status: 'paid', created_at: { gte: start, lte: end } },
        },
        _sum: { qty: true, subtotal: true },
        orderBy: { _sum: { subtotal: 'desc' } },
        take: 10,
      }),
    ]);

    const total_sales = orders.reduce((sum, o) => sum + o.total, 0);
    const total_transactions = orders.length;
    const avg_transaction = total_transactions ? total_sales / total_transactions : 0;
    const gross_profit = orders.reduce((sum, o) => {
      const cost = o.items.reduce((c, i) => c + (i.product?.cost_price ?? 0) * i.qty, 0);
      return sum + o.total - cost;
    }, 0);

    return res.json({
      total_sales,
      total_transactions,
      avg_transaction,
      gross_profit,
      top_products: topProducts,
    });
  } catch (error) {
    next(error);
  }
};

export const getSalesReport = async (req: any, res: Response, next: NextFunction) => {
  try {
    const { start_date, end_date } = req.query;
    const orders = await prisma.order.findMany({
      where: {
        outlet_id: req.user.outletId,
        status: 'paid',
        created_at: {
          gte: new Date(start_date),
          lte: new Date(end_date + 'T23:59:59'),
        },
      },
      orderBy: { created_at: 'desc' },
    });
    return res.json(orders);
  } catch (error) {
    next(error);
  }
};

export const getTopProducts = async (req: any, res: Response, next: NextFunction) => {
  try {
    const { start_date, end_date, limit = '10' } = req.query;
    const result = await prisma.orderItem.groupBy({
      by: ['product_id'],
      where: {
        order: {
          outlet_id: req.user.outletId,
          status: 'paid',
          created_at: { gte: new Date(start_date), lte: new Date(end_date + 'T23:59:59') },
        },
      },
      _sum: { qty: true, subtotal: true },
      orderBy: { _sum: { subtotal: 'desc' } },
      take: parseInt(limit),
    });
    return res.json(result);
  } catch (error) {
    next(error);
  }
};
