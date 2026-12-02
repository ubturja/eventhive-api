import type { NextFunction, Request, Response } from 'express';
import { AppError } from '../utils/AppError';

interface PostgresErrorLike {
  code?: string;
}

function isPostgresError(error: unknown): error is PostgresErrorLike {
  return typeof error === 'object' && error !== null && 'code' in error;
}

function isSyntaxErrorWithBody(error: unknown): boolean {
  return (
    error instanceof SyntaxError &&
    typeof error === 'object' &&
    error !== null &&
    'status' in error &&
    (error as { status?: unknown }).status === 400 &&
    'body' in error
  );
}

export function notFoundHandler(req: Request, _res: Response, next: NextFunction): void {
  next(new AppError(404, `Route ${req.method} ${req.originalUrl} not found`));
}

export function globalErrorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction
): void {
  if (err instanceof AppError) {
    const body: {
      success: false;
      message: string;
      errors?: AppError['errors'];
    } = {
      success: false,
      message: err.message,
    };

    if (err.errors && err.errors.length > 0) {
      body.errors = err.errors;
    }

    res.status(err.statusCode).json(body);
    return;
  }

  if (isSyntaxErrorWithBody(err)) {
    res.status(400).json({
      success: false,
      message: 'Invalid JSON payload',
    });
    return;
  }

  if (isPostgresError(err)) {
    if (err.code === '23505') {
      res.status(409).json({
        success: false,
        message: 'Resource already exists',
      });
      return;
    }

    if (err.code === '23514' || err.code === '22P02' || err.code === '23503') {
      res.status(400).json({
        success: false,
        message: 'Invalid request data or constraint violation',
      });
      return;
    }
  }

  console.error('Unhandled error:', err);
  res.status(500).json({
    success: false,
    message: 'Internal Server Error',
  });
}