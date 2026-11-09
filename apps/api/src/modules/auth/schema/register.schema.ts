import { z } from 'zod';

export const RegisterSchema = z
  .object({
    email: z.string().trim().toLowerCase().email(),
    // bcrypt only reads the first 72 bytes, so longer adds nothing.
    password: z
      .string()
      .min(8, 'Use at least 8 characters')
      .max(72, 'Use at most 72 characters'),
    confirmPassword: z.string().max(72),
  })
  .refine((data) => data.password === data.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Password do not match',
  });

export type RegisterInput = z.infer<typeof RegisterSchema>;
