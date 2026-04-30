// backend/src/index.ts
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { rateLimit } from 'express-rate-limit';
import { authRouter } from './modules/auth/auth.routes';
import { productRouter } from './modules/products/product.routes';
import { orderRouter } from './modules/orders/order.routes';
import { reportRouter } from './modules/reports/report.routes';
import { customerRouter } from './modules/customers/customer.routes';
import { categoryRouter } from './modules/categories/category.routes';
import { errorHandler } from './middlewares/errorHandler';
import { authMiddleware } from './middlewares/auth';

const app = express();
const PORT = process.env.PORT ?? 3000;

// ─── Middleware ───────────────────────────────────────────────
app.use(helmet());
app.use(cors({ origin: '*' })); // Sesuaikan untuk production
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Rate limiting
app.use('/api/auth', rateLimit({
  windowMs: 15 * 60 * 1000, // 15 menit
  max: 20,
  message: { error: 'Terlalu banyak percobaan login, coba lagi nanti' },
}));

app.use('/api', rateLimit({
  windowMs: 1 * 60 * 1000, // 1 menit
  max: 200,
}));

// ─── Health Check ─────────────────────────────────────────────
app.get('/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// ─── Routes ───────────────────────────────────────────────────
app.use('/api/auth', authRouter);
app.use('/api/products', authMiddleware, productRouter);
app.use('/api/orders', authMiddleware, orderRouter);
app.use('/api/reports', authMiddleware, reportRouter);
app.use('/api/customers', authMiddleware, customerRouter);
app.use('/api/categories', authMiddleware, categoryRouter);

// ─── Error Handler ────────────────────────────────────────────
app.use(errorHandler);

app.listen(PORT, () => {
  console.log(`🚀 RapidPOS Backend berjalan di port ${PORT}`);
});

export default app;
