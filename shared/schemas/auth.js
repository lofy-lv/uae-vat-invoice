import { z } from 'zod';
import { emailSchema } from './common.js';

export const PASSWORD_MIN_LENGTH = 8;
// bcrypt only uses the first 72 bytes of a password, so longer ones would be silently truncated.
export const PASSWORD_MAX_LENGTH = 72;

export const passwordSchema = z
  .string({ error: 'Password is required' })
  .min(PASSWORD_MIN_LENGTH, { error: `Use at least ${PASSWORD_MIN_LENGTH} characters` })
  .max(PASSWORD_MAX_LENGTH, { error: `Use at most ${PASSWORD_MAX_LENGTH} characters` });

export const loginSchema = z.strictObject({
  email: emailSchema,
  password: z
    .string({ error: 'Password is required' })
    .min(1, { error: 'Password is required' })
    .max(PASSWORD_MAX_LENGTH, { error: 'Email or password is incorrect' }),
});

const changePasswordShape = {
  currentPassword: z
    .string({ error: 'Current password is required' })
    .min(1, { error: 'Current password is required' }),
  newPassword: passwordSchema,
};

const isDifferentPassword = [
  (body) => body.newPassword !== body.currentPassword,
  { path: ['newPassword'], error: 'New password must be different from the current one' },
];

export const changePasswordSchema = z
  .strictObject(changePasswordShape)
  .refine(...isDifferentPassword);

/** The Settings form adds a confirmation box, checked in the browser only. */
export const changePasswordFormSchema = z
  .strictObject({
    ...changePasswordShape,
    confirmPassword: z.string({ error: 'Confirm the new password' }),
  })
  .refine(...isDifferentPassword)
  .refine((body) => body.confirmPassword === body.newPassword, {
    path: ['confirmPassword'],
    error: 'The passwords do not match',
  });
