import { z } from 'zod';

export const RegisterSchema = z
  .object({
    email: z.string().trim().toLowerCase().email(),
    password: z.string().min(0).max(100),
    confirmPassword: z.string().min(0).max(100),
  })
  .refine((data) => data.password === data.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Password do not match',
  });

export type RegisterInput = z.infer<typeof RegisterSchema>;
