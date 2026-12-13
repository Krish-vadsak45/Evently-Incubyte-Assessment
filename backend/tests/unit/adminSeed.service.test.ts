import { describe, expect, it, vi } from 'vitest';
import { ConflictError } from '../../src/errors/AppError.js';
import { IUserRepository } from '../../src/repositories/user.repository.js';
import { parseAdminSeedEnv, seedInitialAdmin } from '../../src/services/adminSeed.service.js';

describe('Admin Bootstrap Service (Unit)', () => {
  function createMockRepo(): IUserRepository {
    return {
      findByEmail: vi.fn(),
      findByEmailWithPassword: vi.fn(),
      findById: vi.fn(),
      createUser: vi.fn(),
      updatePasswordHash: vi.fn(),
    };
  }

  it('validates required ADMIN_NAME, ADMIN_EMAIL, and ADMIN_PASSWORD env variables', () => {
    expect(() => parseAdminSeedEnv({})).toThrow(/ADMIN_/i);
    expect(() =>
      parseAdminSeedEnv({
        ADMIN_NAME: 'Admin',
        ADMIN_EMAIL: 'admin@example.com',
        ADMIN_PASSWORD: 'short',
      }),
    ).toThrow(/ADMIN_PASSWORD/i);

    const parsed = parseAdminSeedEnv({
      ADMIN_NAME: '  Evently Admin  ',
      ADMIN_EMAIL: '  Admin@Evently.Dev ',
      ADMIN_PASSWORD: 'StrongAdminPassword123',
    });

    expect(parsed).toEqual({
      name: 'Evently Admin',
      email: 'admin@evently.dev',
      password: 'StrongAdminPassword123',
    });
  });

  it('creates an admin with hashed password when none exists and is idempotent on repeat runs', async () => {
    const repo = createMockRepo();
    vi.mocked(repo.findByEmail)
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce({
        id: 'admin-1',
        name: 'Evently Admin',
        email: 'admin@evently.dev',
        role: 'admin',
        createdAt: new Date(),
      });
    vi.mocked(repo.createUser).mockResolvedValue({
      id: 'admin-1',
      name: 'Evently Admin',
      email: 'admin@evently.dev',
      role: 'admin',
      createdAt: new Date(),
    });

    const first = await seedInitialAdmin(
      repo,
      { name: 'Evently Admin', email: 'admin@evently.dev', password: 'StrongAdminPassword123' },
      4,
    );
    expect(first.status).toBe('created');
    expect(vi.mocked(repo.createUser).mock.calls[0]?.[0]?.role).toBe('admin');
    expect(vi.mocked(repo.createUser).mock.calls[0]?.[0]?.passwordHash).not.toBe(
      'StrongAdminPassword123',
    );

    const second = await seedInitialAdmin(
      repo,
      { name: 'Evently Admin', email: 'admin@evently.dev', password: 'StrongAdminPassword123' },
      4,
    );
    expect(second.status).toBe('already_exists');
    expect(repo.createUser).toHaveBeenCalledTimes(1);
  });

  it('refuses to silently escalate an existing regular user account', async () => {
    const repo = createMockRepo();
    vi.mocked(repo.findByEmail).mockResolvedValue({
      id: 'user-1',
      name: 'Regular User',
      email: 'user@evently.dev',
      role: 'user',
      createdAt: new Date(),
    });

    await expect(
      seedInitialAdmin(
        repo,
        { name: 'Admin', email: 'user@evently.dev', password: 'StrongAdminPassword123' },
        4,
      ),
    ).rejects.toBeInstanceOf(ConflictError);
  });
});
