import { NextFunction, Request, Response } from 'express';
import { z } from 'zod';
import { env } from '../config/env';
import { AuthenticatedRequest, signToken } from '../middlewares/auth';
import { AppError } from '../utils/appError';

export const loginBodySchema = z.object({
  email: z.string().email(),
  password: z.string().min(4),
});

export class AuthController {
  public async login(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { email, password } = req.body as z.infer<typeof loginBodySchema>;

      if (
        email.toLowerCase() !== env.ADMIN_EMAIL.toLowerCase() ||
        password !== env.ADMIN_PASSWORD
      ) {
        throw new AppError('E-mail ou senha inválidos', 401, 'INVALID_CREDENTIALS');
      }

      const token = signToken({
        sub: 'admin',
        role: 'ADMIN',
        name: 'Administrador',
      });

      res.status(200).json({
        success: true,
        data: {
          token,
          user: {
            email: env.ADMIN_EMAIL,
            name: 'Administrador',
            role: 'ADMIN',
          },
        },
      });
    } catch (error) {
      next(error);
    }
  }

  public async me(req: AuthenticatedRequest, res: Response): Promise<void> {
    res.status(200).json({
      success: true,
      data: req.user,
    });
  }
}

export const authController = new AuthController();
