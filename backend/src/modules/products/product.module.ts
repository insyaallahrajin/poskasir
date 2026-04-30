// backend/src/modules/products/product.routes.ts
import { Router } from 'express';
import {
  listProducts, getProduct, createProduct,
  updateProduct, deleteProduct, syncProducts,
} from './product.controller';
import { requireRole } from '../../middlewares/auth';

export const productRouter = Router();

productRouter.get('/', listProducts);
productRouter.get('/sync', syncProducts);
productRouter.get('/:id', getProduct);
productRouter.post('/', requireRole('owner', 'manager'), createProduct);
productRouter.put('/:id', requireRole('owner', 'manager'), updateProduct);
productRouter.delete('/:id', requireRole('owner', 'manager'), deleteProduct);

// ─────────────────────────────────────────────────────────────

// backend/src/modules/products/product.controller.ts
import { Request, Response, NextFunction } from 'express';
import { PrismaClient } from '@prisma/client';
import { z } from 'zod';

const prisma = new PrismaClient();

const productSchema = z.object({
  name: z.string().min(1, 'Nama produk wajib diisi'),
  sku: z.string().optional(),
  barcode: z.string().optional(),
  price: z.number().min(0),
  cost_price: z.number().min(0).default(0),
  stock: z.number().int().min(0).default(0),
  low_stock_alert: z.number().int().min(0).default(5),
  category_id: z.string().uuid().optional(),
  image_url: z.string().url().optional(),
  is_active: z.boolean().default(true),
});

export const listProducts = async (req: any, res: Response, next: NextFunction) => {
  try {
    const { search, category_id, page = '1', limit = '50' } = req.query;
    const skip = (parseInt(page) - 1) * parseInt(limit);

    const where: any = { outlet_id: req.user.outletId };
    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { barcode: search },
        { sku: { contains: search, mode: 'insensitive' } },
      ];
    }
    if (category_id) where.category_id = category_id;

    const [data, total] = await Promise.all([
      prisma.product.findMany({
        where,
        include: { category: true, variants: true },
        orderBy: { name: 'asc' },
        skip,
        take: parseInt(limit),
      }),
      prisma.product.count({ where }),
    ]);

    return res.json({ data, total, page: parseInt(page) });
  } catch (error) {
    next(error);
  }
};

export const getProduct = async (req: any, res: Response, next: NextFunction) => {
  try {
    const product = await prisma.product.findFirst({
      where: { id: req.params.id, outlet_id: req.user.outletId },
      include: { category: true, variants: true },
    });
    if (!product) return res.status(404).json({ message: 'Produk tidak ditemukan' });
    return res.json(product);
  } catch (error) {
    next(error);
  }
};

export const createProduct = async (req: any, res: Response, next: NextFunction) => {
  try {
    const data = productSchema.parse(req.body);
    const product = await prisma.product.create({
      data: { ...data, outlet_id: req.user.outletId },
      include: { category: true },
    });
    return res.status(201).json(product);
  } catch (error) {
    next(error);
  }
};

export const updateProduct = async (req: any, res: Response, next: NextFunction) => {
  try {
    const data = productSchema.partial().parse(req.body);
    const product = await prisma.product.update({
      where: { id: req.params.id },
      data,
      include: { category: true },
    });
    return res.json(product);
  } catch (error) {
    next(error);
  }
};

export const deleteProduct = async (req: any, res: Response, next: NextFunction) => {
  try {
    await prisma.product.update({
      where: { id: req.params.id },
      data: { is_active: false }, // Soft delete
    });
    return res.json({ message: 'Produk berhasil dihapus' });
  } catch (error) {
    next(error);
  }
};

// Sync: kirim semua produk yang diupdate setelah timestamp
export const syncProducts = async (req: any, res: Response, next: NextFunction) => {
  try {
    const { since } = req.query;
    const products = await prisma.product.findMany({
      where: {
        outlet_id: req.user.outletId,
        updated_at: since ? { gte: new Date(since) } : undefined,
      },
      include: { category: true, variants: true },
      orderBy: { updated_at: 'asc' },
    });
    return res.json(products);
  } catch (error) {
    next(error);
  }
};
