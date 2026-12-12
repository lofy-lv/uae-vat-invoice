import {
  changePasswordFormSchema,
  changePasswordSchema,
  loginSchema,
  passwordSchema,
} from './auth.js';

const fieldErrors = (result) =>
  Object.fromEntries(result.error.issues.map((issue) => [issue.path.join('.'), issue.message]));

describe('loginSchema', () => {
  it('trims and lowercases the email', () => {
    const result = loginSchema.parse({ email: '  Admin@Example.COM ', password: 'secret' });
    expect(result).toEqual({ email: 'admin@example.com', password: 'secret' });
  });

  it('requires a valid email and a password', () => {
    const result = loginSchema.safeParse({ email: 'nope', password: '' });
    expect(Object.keys(fieldErrors(result)).sort()).toEqual(['email', 'password']);
  });

  it('rejects unknown keys', () => {
    const result = loginSchema.safeParse({ email: 'a@b.co', password: 'x', role: 'admin' });
    expect(result.success).toBe(false);
  });

  it('rejects MongoDB operators in place of strings', () => {
    const result = loginSchema.safeParse({ email: { $gt: '' }, password: { $gt: '' } });
    expect(Object.keys(fieldErrors(result)).sort()).toEqual(['email', 'password']);
  });
});

describe('passwordSchema', () => {
  it('accepts 8 to 72 characters', () => {
    expect(passwordSchema.safeParse('a'.repeat(7)).success).toBe(false);
    expect(passwordSchema.safeParse('a'.repeat(8)).success).toBe(true);
    expect(passwordSchema.safeParse('a'.repeat(72)).success).toBe(true);
    expect(passwordSchema.safeParse('a'.repeat(73)).success).toBe(false);
  });
});

describe('changePasswordSchema', () => {
  it('accepts a valid change', () => {
    const body = { currentPassword: 'old-password', newPassword: 'new-password' };
    expect(changePasswordSchema.parse(body)).toEqual(body);
  });

  it('rejects a new password equal to the current one', () => {
    const result = changePasswordSchema.safeParse({
      currentPassword: 'same-password',
      newPassword: 'same-password',
    });
    expect(fieldErrors(result)).toEqual({
      newPassword: 'New password must be different from the current one',
    });
  });

  it('rejects a short new password and unknown keys', () => {
    expect(
      changePasswordSchema.safeParse({ currentPassword: 'old-password', newPassword: 'short' })
        .success,
    ).toBe(false);
    expect(
      changePasswordSchema.safeParse({
        currentPassword: 'old-password',
        newPassword: 'new-password',
        extra: true,
      }).success,
    ).toBe(false);
  });
});

describe('changePasswordFormSchema', () => {
  const form = {
    currentPassword: 'old-password',
    newPassword: 'new-password',
    confirmPassword: 'new-password',
  };

  it('accepts matching passwords', () => {
    expect(changePasswordFormSchema.parse(form)).toEqual(form);
  });

  it('rejects a confirmation that does not match', () => {
    const result = changePasswordFormSchema.safeParse({ ...form, confirmPassword: 'other' });
    expect(fieldErrors(result)).toEqual({ confirmPassword: 'The passwords do not match' });
  });

  it('still rejects reusing the current password', () => {
    const same = {
      currentPassword: 'old-password',
      newPassword: 'old-password',
      confirmPassword: 'old-password',
    };
    expect(fieldErrors(changePasswordFormSchema.safeParse(same))).toEqual({
      newPassword: 'New password must be different from the current one',
    });
  });
});
