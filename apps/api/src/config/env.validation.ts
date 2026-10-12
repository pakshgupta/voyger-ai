import { z } from 'zod';

const EnvSchema = z
  .object({
    NODE_ENV: z
      .enum(['development', 'test', 'production'])
      .default('development'),
    PORT: z.coerce.number().int().positive().default(5000),
    MONGODB_URI: z.string().min(1),
    JWT_SECRET: z.string().min(16, 'JWT_SECRET must be at least 16 characters'),
    OPENAI_API_KEY: z.string().min(1),
    CORS_ORIGINS: z.string().optional(),
  })
  .passthrough()
  .refine((env) => env.NODE_ENV !== 'production' || Boolean(env.CORS_ORIGINS), {
    message: 'CORS_ORIGINS is required in production',
    path: ['CORS_ORIGINS'],
  });

export function validateEnv(config: Record<string, unknown>) {
  const result = EnvSchema.safeParse(config);

  if (!result.success) {
    const issues = result.error.issues
      .map((issue) => `${issue.path.join('.')}: ${issue.message}`)
      .join('; ');

    throw new Error(`Invalid environment configuration - ${issues}`);
  }

  return result.data;
}
