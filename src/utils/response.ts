import type { Response } from 'express';

export interface SuccessResponseBody<T> {
  success: true;
  message: string;
  data: T;
}

export function sendSuccess<T>(
  res: Response,
  statusCode: number,
  message: string,
  data: T
): Response<SuccessResponseBody<T>> {
  return res.status(statusCode).json({
    success: true,
    message,
    data,
  });
}

export function formatDecimal(value: string | number): string {
  const numericValue = typeof value === 'string' ? Number(value) : value;
  return numericValue.toFixed(2);
}

export function toIsoString(value: Date | string): string {
  return value instanceof Date ? value.toISOString() : new Date(value).toISOString();
}