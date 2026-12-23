import { z } from 'zod';

const email = z.string('Enter your email.').trim().toLowerCase().pipe(z.email('Enter a valid email address.'));

export const registerSchema = z.object({
  name: z.string('Enter your name.').trim().min(1, 'Enter your name.').max(60, 'Use 60 characters or fewer.'),
  email,
  password: z
    .string('Enter a password.')
    .min(8, 'Use at least 8 characters.')
    // bcrypt ignores everything after 72 bytes, so reject it instead of silently cutting it off.
    .refine((value) => Buffer.byteLength(value) <= 72, 'Use a shorter password (72 bytes at most).'),
});

export const loginSchema = z.object({
  email,
  password: z.string('Enter your password.').min(1, 'Enter your password.'),
});
