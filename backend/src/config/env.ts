import 'dotenv/config';
import { z } from 'zod';

const envSchema = z
  .object({
    NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
    PORT: z.coerce.number().int().positive().default(3333),
    DATABASE_URL: z
      .string()
      .min(1)
      .default('mysql://root:password@localhost:3306/trem_util_3d'),
    REDIS_URL: z.string().optional().transform((val) => (val && val.trim() !== '' ? val.trim() : undefined)),
    UPLOAD_DIR: z.string().min(1).default('./uploads'),
    JWT_SECRET: z.string().min(16).default('dev-secret-change-me-min-16-chars'),
    WHATSAPP_API_URL: z.string().optional(),
    WHATSAPP_API_KEY: z.string().optional(),
    CORS_ORIGIN: z.string().default('*'),
    ADMIN_EMAIL: z.string().email().default('admin@tremutil3d.com.br'),
    ADMIN_PASSWORD: z.string().min(4).default('admin123'),
    SHOPEE_APP_ID: z.string().optional(),
    SHOPEE_SECRET: z.string().optional(),
    TRENDS_CRON_ENABLED: z
      .string()
      .optional()
      .default('true')
      .transform((v) => v.toLowerCase() !== 'false'),
    TRENDS_CRON_SCHEDULE: z.string().default('0 6 * * *'),
  })
  .superRefine((data, ctx) => {
    if (data.NODE_ENV === 'production') {
      if (!process.env.DATABASE_URL) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['DATABASE_URL'],
          message: 'DATABASE_URL is required in production',
        });
      }
      if (!process.env.JWT_SECRET || data.JWT_SECRET === 'dev-secret-change-me-min-16-chars') {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['JWT_SECRET'],
          message: 'A custom JWT_SECRET (min 16 chars) is required in production',
        });
      }
    }
  });

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error('❌ Invalid environment variables:', parsed.error.flatten().fieldErrors);
  process.exit(1);
}

export const env = parsed.data;
export type Env = typeof env;
