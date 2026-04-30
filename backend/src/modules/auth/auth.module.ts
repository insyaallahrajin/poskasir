// backend/src/modules/auth/auth.routes.ts
import { Router } from 'express';
import { login, logout, me, refresh } from './auth.controller';
import { authMiddleware } from '../../middlewares/auth';

export const authRouter = Router();

authRouter.post('/login', login);
authRouter.post('/logout', authMiddleware, logout);
authRouter.get('/me', authMiddleware, me);
authRouter.post('/refresh', refresh);

// ─────────────────────────────────────────────────────────────

// backend/src/modules/auth/auth.controller.ts
import { Request, Response, NextFunction } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { PrismaClient } from '@prisma/client';
import { z } from 'zod';

const prisma = new PrismaClient();
const JWT_SECRET = process.env.JWT_SECRET ?? 'change-this-in-production';
const JWT_EXPIRES = '7d';

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
});

export const login = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { email, password } = loginSchema.parse(req.body);

    const user = await prisma.user.findUnique({
      where: { email },
      include: { outlet: true },
    });

    if (!user || !user.is_active) {
      return res.status(401).json({ message: 'Email atau password salah' });
    }

    const valid = await bcrypt.compare(password, user.password);
    if (!valid) {
      return res.status(401).json({ message: 'Email atau password salah' });
    }

    const token = jwt.sign(
      { userId: user.id, role: user.role, outletId: user.outlet_id },
      JWT_SECRET,
      { expiresIn: JWT_EXPIRES },
    );

    const { password: _, ...userWithoutPassword } = user;
    return res.json({ user: userWithoutPassword, token });
  } catch (error) {
    next(error);
  }
};

export const logout = async (_req: Request, res: Response) => {
  res.json({ message: 'Logout berhasil' });
};

export const me = async (req: any, res: Response, next: NextFunction) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user.userId },
      select: {
        id: true, name: true, email: true, role: true,
        avatar_url: true, outlet_id: true,
        outlet: { select: { name: true, logo_url: true, tax_rate: true } },
      },
    });
    if (!user) return res.status(404).json({ message: 'User tidak ditemukan' });
    return res.json(user);
  } catch (error) {
    next(error);
  }
};

export const refresh = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { token } = req.body;
    if (!token) return res.status(401).json({ message: 'Token diperlukan' });

    const decoded: any = jwt.verify(token, JWT_SECRET);
    const newToken = jwt.sign(
      { userId: decoded.userId, role: decoded.role, outletId: decoded.outletId },
      JWT_SECRET,
      { expiresIn: JWT_EXPIRES },
    );
    return res.json({ token: newToken });
  } catch (_) {
    return res.status(401).json({ message: 'Token tidak valid' });
  }
};

// ─────────────────────────────────────────────────────────────

// backend/src/middlewares/auth.ts
import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';

const JWT_SECRET = process.env.JWT_SECRET ?? 'change-this-in-production';

export const authMiddleware = (req: any, res: Response, next: NextFunction) => {
  const authHeader = req.headers.authorization;
  if (!authHeader?.startsWith('Bearer ')) {
    return res.status(401).json({ message: 'Tidak terautentikasi' });
  }

  const token = authHeader.split(' ')[1];
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = decoded;
    next();
  } catch (_) {
    return res.status(401).json({ message: 'Token tidak valid atau expired' });
  }
};

// Middleware cek role
export const requireRole = (...roles: string[]) => {
  return (req: any, res: Response, next: NextFunction) => {
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ message: 'Akses ditolak' });
    }
    next();
  };
};

// ─────────────────────────────────────────────────────────────

// backend/src/middlewares/errorHandler.ts
import { Request, Response, NextFunction } from 'express';
import { ZodError } from 'zod';

export const errorHandler = (
  error: any,
  _req: Request,
  res: Response,
  _next: NextFunction,
) => {
  if (error instanceof ZodError) {
    return res.status(400).json({
      message: 'Data tidak valid',
      errors: error.errors.map(e => ({
        field: e.path.join('.'),
        message: e.message,
      })),
    });
  }

  console.error('Server Error:', error);
  return res.status(500).json({
    message: error.message ?? 'Terjadi kesalahan server',
  });
};
