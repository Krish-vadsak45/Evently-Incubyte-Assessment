import { ConflictError } from '../errors/AppError.js';
import { User, UserDocument, UserRole } from '../models/User.js';

export interface PublicUserRecord {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  createdAt: Date;
}

export interface UserWithPasswordRecord extends PublicUserRecord {
  passwordHash: string;
}

export interface CreateUserInput {
  name: string;
  email: string;
  passwordHash: string;
  role: UserRole;
}

export interface IUserRepository {
  findByEmail(email: string): Promise<PublicUserRecord | null>;
  findByEmailWithPassword(email: string): Promise<UserWithPasswordRecord | null>;
  findById(id: string): Promise<PublicUserRecord | null>;
  createUser(input: CreateUserInput): Promise<PublicUserRecord>;
}

function toPublicUserRecord(doc: UserDocument): PublicUserRecord {
  return {
    id: doc._id.toString(),
    name: doc.name,
    email: doc.email,
    role: doc.role,
    createdAt: doc.createdAt,
  };
}

function isDuplicateKeyError(err: unknown): boolean {
  return typeof err === 'object' && err !== null && 'code' in err && err.code === 11000;
}

export class MongooseUserRepository implements IUserRepository {
  async findByEmail(email: string): Promise<PublicUserRecord | null> {
    const doc = await User.findOne({ email: email.trim().toLowerCase() });
    return doc ? toPublicUserRecord(doc) : null;
  }

  async findByEmailWithPassword(email: string): Promise<UserWithPasswordRecord | null> {
    const doc = await User.findOne({ email: email.trim().toLowerCase() }).select('+passwordHash');
    if (!doc) {
      return null;
    }

    return {
      ...toPublicUserRecord(doc),
      passwordHash: doc.passwordHash,
    };
  }

  async findById(id: string): Promise<PublicUserRecord | null> {
    const doc = await User.findById(id);
    return doc ? toPublicUserRecord(doc) : null;
  }

  async createUser(input: CreateUserInput): Promise<PublicUserRecord> {
    try {
      const created = await User.create({
        name: input.name,
        email: input.email,
        passwordHash: input.passwordHash,
        role: input.role,
      });
      return toPublicUserRecord(created);
    } catch (err) {
      if (isDuplicateKeyError(err)) {
        throw new ConflictError('Email is already registered');
      }
      throw err;
    }
  }
}
