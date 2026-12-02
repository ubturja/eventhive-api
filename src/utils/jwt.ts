import jwt from 'jsonwebtoken';
import { env } from '../config/env';
import type { AuthUserPayload, UserRole } from '../types/express';
import { AppError } from './AppError';

export function signToken(payload: AuthUserPayload): string {
  return jwt.sign(
    { id: payload.id, role: payload.role },
    env.JWT_SECRET,
    { expiresIn: env.JWT_EXPIRES_IN }
  );
}

function isValidRole(role: unknown): role is UserRole {
  return role === 'attendee' || role === 'organizer';
}

export function verifyToken(token: string): AuthUserPayload {
  try {
    const decoded = jwt.verify(token, env.JWT_SECRET);
    if (
      typeof decoded !== 'object' ||
      decoded === null ||
      typeof decoded.id !== 'number' ||
      !Number.isInteger(decoded.id) ||
      !isValidRole(decoded.role)
    ) {
      throw new AppError(401, 'Invalid or expired authentication token');
    }

    return {
      id: decoded.id,
      role: decoded.role,
    };
  } catch (error) {
    if (error instanceof AppError) {
      throw error;
    }
    throw new AppError(401, 'Invalid or expired authentication token');
  }
}