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
  // Anyone who guesses the secret can sign in as anyone, admins included.
  .refine(
    (env) => env.NODE_ENV !== 'production' || env.JWT_SECRET.length >= 32,
    {
      message:
        'JWT_SECRET must be at least 32 random characters in production (e.g. openssl rand -base64 48)',
      path: ['JWT_SECRET'],
    },
  )
  .refine((env) => env.NODE_ENV !== 'production' || Boolean(env.CORS_ORIGINS), {
    message: 'CORS_ORIGINS is required in production',
    path: ['CORS_ORIGINS'],
  })
  // Reminders need Redis and photos need Cloudinary: in production, fail at
  // start-up rather than on a traveler's first upload.
  .refine(
    (env) =>
      env.NODE_ENV !== 'production' || Boolean(env.REDIS_URL || env.REDIS_HOST),
    {
      message: 'REDIS_URL (or REDIS_HOST) is required in production',
      path: ['REDIS_URL'],
    },
  )
  .refine(
    (env) =>
      env.NODE_ENV !== 'production' ||
      [
        'CLOUDINARY_CLOUD_NAME',
        'CLOUDINARY_API_KEY',
        'CLOUDINARY_API_SECRET',
      ].every((key) => Boolean(env[key])),
    {
      message:
        'CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY and CLOUDINARY_API_SECRET are required in production',
      path: ['CLOUDINARY_CLOUD_NAME'],
    },
  );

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
