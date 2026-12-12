import bcrypt from 'bcryptjs';
import { User } from '../src/models/index.js';
import { SeedError, seedAdmin } from '../src/scripts/seedAdmin.js';

const admin = { email: 'Owner@Example.ae', password: 'correct-horse-battery' };

describe('seedAdmin', () => {
  it('creates the admin with a 12-round bcrypt hash', async () => {
    const { created, user } = await seedAdmin(admin);

    expect(created).toBe(true);
    expect(user.email).toBe('owner@example.ae');
    expect(user.role).toBe('admin');

    const stored = await User.findById(user._id).select('+passwordHash');
    expect(bcrypt.getRounds(stored.passwordHash)).toBe(12);
    expect(await bcrypt.compare(admin.password, stored.passwordHash)).toBe(true);
  });

  it('is idempotent and never resets an existing password', async () => {
    await seedAdmin(admin);
    const before = await User.findOne().select('+passwordHash');

    const second = await seedAdmin({ ...admin, password: 'a-different-password' });

    expect(second.created).toBe(false);
    expect(await User.countDocuments()).toBe(1);
    const after = await User.findOne().select('+passwordHash');
    expect(after.passwordHash).toBe(before.passwordHash);
  });

  it('refuses a second admin with a different email', async () => {
    await seedAdmin(admin);

    await expect(seedAdmin({ ...admin, email: 'other@example.ae' })).rejects.toBeInstanceOf(
      SeedError,
    );
    expect(await User.countDocuments()).toBe(1);
  });

  it('rejects missing or invalid env values', async () => {
    await expect(seedAdmin({ email: '', password: '' })).rejects.toThrow(/ADMIN_EMAIL/);
    await expect(seedAdmin({ ...admin, email: 'nope' })).rejects.toThrow(/ADMIN_EMAIL is invalid/);
    await expect(seedAdmin({ ...admin, password: 'short' })).rejects.toThrow(
      /ADMIN_PASSWORD is invalid/,
    );
    expect(await User.countDocuments()).toBe(0);
  });
});
