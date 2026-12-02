import type { NextFunction, Request, Response } from 'express';
import type { AuthUserPayload, UserRole } from '../types/express';
import { AppError } from '../utils/AppError';
import { verifyToken } from '../utils/jwt';

function extractTokenFromHeader(authorizationHeader: string | undefined): string {
  if (!authorizationHeader || typeof authorizationHeader !== 'string') {
    throw new AppError(401, 'Authentication token is missing');
  }

  const trimmed = authorizationHeader.trim();
  if (trimmed.length === 0) {
    throw new AppError(401, 'Authentication token is missing');
  }

  const token = /^bearer\s+/i.test(trimmed)
    ? trimmed.replace(/^bearer\s+/i, '').trim()
    : trimmed;

  if (token.length === 0 || /\s/.test(token)) {
    throw new AppError(401, 'Malformed authentication token');
  }

  return token;
}

export function authenticate(req: Request, _res: Response, next: NextFunction): void {
  try {
    const token = extractTokenFromHeader(req.headers.authorization);
    req.user = verifyToken(token);
    next();
  } catch (error) {
    next(error);
  }
}

export function authorizeRoles(...allowedRoles: UserRole[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      next(new AppError(401, 'Authentication required'));
      return;
    }

    if (!allowedRoles.includes(req.user.role)) {
      next(new AppError(403, 'You do not have permission to perform this action'));
      return;
    }

    next();
  };
}

export function getAuthenticatedUser(req: Request): AuthUserPayload {
  if (!req.user) {
    throw new AppError(401, 'Authentication required');
  }
  return req.user;
}