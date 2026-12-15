import { NextFunction, Request, Response } from 'express';
import { MulterError } from 'multer';
import { ZodError } from 'zod';
import { AppError } from '../utils/appError';
import { env } from '../config/env';

interface MysqlLikeError {
  code?: string;
  errno?: number;
  sqlMessage?: string;
}

export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction
): void {
  if (err instanceof AppError) {
    res.status(err.statusCode).json({
      success: false,
      error: {
        code: err.code,
        message: err.message,
        ...(err.details !== undefined ? { details: err.details } : {}),
      },
    });
    return;
  }

  if (err instanceof ZodError) {
    res.status(400).json({
      success: false,
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Dados de entrada inválidos',
        details: err.issues.map((issue) => ({
          path: issue.path.join('.'),
          message: issue.message,
        })),
      },
    });
    return;
  }

  if (err instanceof MulterError) {
    res.status(400).json({
      success: false,
      error: {
        code: 'UPLOAD_ERROR',
        message: err.message,
      },
    });
    return;
  }

  const mysqlErr = err as MysqlLikeError | null;
  if (mysqlErr && typeof mysqlErr === 'object' && mysqlErr.code === 'ER_DUP_ENTRY') {
    res.status(409).json({
      success: false,
      error: {
        code: 'DUPLICATE_ENTRY',
        message: 'Registro duplicado já existe no banco de dados',
      },
    });
    return;
  }

  if (mysqlErr && typeof mysqlErr === 'object' && mysqlErr.code === 'ER_NO_REFERENCED_ROW_2') {
    res.status(400).json({
      success: false,
      error: {
        code: 'INVALID_REFERENCE',
        message: 'Referência de chave estrangeira não encontrada',
      },
    });
    return;
  }

  const errCode = (err as { code?: string } | null)?.code;
  if (errCode === 'ECONNREFUSED') {
    res.status(503).json({
      success: false,
      error: {
        code: 'DATABASE_UNAVAILABLE',
        message: 'Banco de dados MySQL indisponível (verifique se o MySQL está rodando)',
      },
    });
    return;
  }

  const message =
    err instanceof Error && err.message
      ? err.message
      : 'Erro interno inesperado no servidor';

  if (env.NODE_ENV !== 'test') {
    console.error('[ErrorHandler]', err);
  }

  res.status(500).json({
    success: false,
    error: {
      code: 'INTERNAL_SERVER_ERROR',
      message: env.NODE_ENV === 'production' ? 'Erro interno no servidor' : message,
    },
  });
}
