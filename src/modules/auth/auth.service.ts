import bcrypt from 'bcrypt';
import { env } from '../../config/env';
import type { UserRole } from '../../types/express';
import { AppError } from '../../utils/AppError';
import { signToken } from '../../utils/jwt';
import { toIsoString } from '../../utils/response';
import { authRepository, type AuthRepository } from './auth.repository';
import type { LoginInput, SignupInput } from './auth.validation';

export interface RegisteredUserResponse {
  id: number;
  name: string;
  email: string;
  role: UserRole;
  created_at: string;
  updated_at: string;
}

export interface LoginResponse {
  token: string;
  user: {
    id: number;
    name: string;
    email: string;
    role: UserRole;
  };
}

export class AuthService {
  constructor(private readonly repository: AuthRepository = authRepository) {}

  async signup(input: SignupInput): Promise<RegisteredUserResponse> {
    const existingUser = await this.repository.findByEmail(input.email);
    if (existingUser) {
      throw new AppError(409, 'Email is already registered');
    }

    const passwordHash = await bcrypt.hash(input.password, env.BCRYPT_SALT_ROUNDS);

    try {
      const user = await this.repository.createUser({
        name: input.name,
        email: input.email,
        passwordHash,
        role: input.role,
      });

      return {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        created_at: toIsoString(user.created_at),
        updated_at: toIsoString(user.updated_at),
      };
    } catch (error) {
      if (
        typeof error === 'object' &&
        error !== null &&
        'code' in error &&
        (error as { code?: unknown }).code === '23505'
      ) {
        throw new AppError(409, 'Email is already registered');
      }
      throw error;
    }
  }

  async login(input: LoginInput): Promise<LoginResponse> {
    const invalidCredentialsError = new AppError(401, 'Invalid email or password');

    const user = await this.repository.findByEmail(input.email);
    if (!user) {
      throw invalidCredentialsError;
    }

    const isPasswordValid = await bcrypt.compare(input.password, user.password);
    if (!isPasswordValid) {
      throw invalidCredentialsError;
    }

    const token = signToken({
      id: user.id,
      role: user.role,
    });

    return {
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    };
  }
}

export const authService = new AuthService();