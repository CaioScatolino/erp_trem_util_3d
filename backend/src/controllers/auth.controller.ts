import { NextFunction, Request, Response } from 'express';
import { z } from 'zod';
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
      const expectedEmail = process.env.ADMIN_EMAIL || 'admin@tremutil3d.com.br';
      const expectedPassword = process.env.ADMIN_PASSWORD || 'admin123';

      if (email.toLowerCase() !== expectedEmail.toLowerCase() || password !== expectedPassword) {
        throw new AppError('Credenciais inválidas', 401, 'INVALID_CREDENTIALS');
      }

      const token = signToken({
        sub: 'admin',
        role: 'ADMIN',
        name: 'Engenheiro Responsável',
      });

      res.status(200).json({
        success: true,
        data: {
          token,
          user: {
            email: expectedEmail,
            name: 'Engenheiro Responsável',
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
