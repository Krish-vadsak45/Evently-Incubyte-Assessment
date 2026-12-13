import { EnvConfig } from '../config/env.js';
import { ConflictError, UnauthorizedError } from '../errors/AppError.js';
import { IUserRepository, PublicUserRecord } from '../repositories/user.repository.js';
import { signAccessToken } from '../utils/jwt.js';
import { hashPassword, isVersionedPasswordHash, verifyPassword } from '../utils/password.js';
import { LoginInput, RegisterInput } from '../validators/auth.validator.js';

export interface AuthResult {
  token: string;
  user: PublicUserRecord;
}

const INVALID_CREDENTIALS_MESSAGE = 'Invalid email or password';

export class AuthService {
  constructor(
    private readonly userRepository: IUserRepository,
    private readonly env: EnvConfig,
  ) {}

  async register(input: RegisterInput): Promise<AuthResult> {
    const normalizedEmail = input.email.trim().toLowerCase();
    const existing = await this.userRepository.findByEmail(normalizedEmail);
    if (existing) {
      throw new ConflictError('Email is already registered');
    }

    const passwordHash = await hashPassword(input.password, this.env.bcryptRounds);
    const user = await this.userRepository.createUser({
      name: input.name.trim(),
      email: normalizedEmail,
      passwordHash,
      role: 'user',
    });

    const token = signAccessToken(
      { sub: user.id, role: user.role },
      this.env.jwtSecret,
      this.env.jwtExpiresIn,
    );

    return { token, user };
  }

  async login(input: LoginInput): Promise<AuthResult> {
    const normalizedEmail = input.email.trim().toLowerCase();
    const userRecord = await this.userRepository.findByEmailWithPassword(normalizedEmail);

    if (!userRecord) {
      throw new UnauthorizedError(INVALID_CREDENTIALS_MESSAGE);
    }

    const isPasswordValid = await verifyPassword(input.password, userRecord.passwordHash);
    if (!isPasswordValid) {
      throw new UnauthorizedError(INVALID_CREDENTIALS_MESSAGE);
    }

    if (!isVersionedPasswordHash(userRecord.passwordHash)) {
      const upgradedHash = await hashPassword(input.password, this.env.bcryptRounds);
      await this.userRepository.updatePasswordHash(userRecord.id, upgradedHash);
    }

    const user: PublicUserRecord = {
      id: userRecord.id,
      name: userRecord.name,
      email: userRecord.email,
      role: userRecord.role,
      createdAt: userRecord.createdAt,
    };

    const token = signAccessToken(
      { sub: user.id, role: user.role },
      this.env.jwtSecret,
      this.env.jwtExpiresIn,
    );

    return { token, user };
  }
}
