import type { NextFunction, Request, Response } from 'express';
import { ZodError, type ZodTypeAny } from 'zod';
import { AppError, type FieldErrorItem } from '../utils/AppError';

export interface RequestValidationSchema {
  body?: ZodTypeAny;
  params?: ZodTypeAny;
  query?: ZodTypeAny;
}

function formatZodIssues(error: ZodError): FieldErrorItem[] {
  return error.issues.map((issue) => ({
    field: issue.path.length > 0 ? issue.path.join('.') : 'request',
    message: issue.message,
  }));
}

export function validate(schema: RequestValidationSchema) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    const collectedErrors: FieldErrorItem[] = [];

    if (schema.params) {
      const result = schema.params.safeParse(req.params);
      if (!result.success) {
        collectedErrors.push(...formatZodIssues(result.error));
      }
    }

    if (schema.query) {
      const result = schema.query.safeParse(req.query);
      if (!result.success) {
        collectedErrors.push(...formatZodIssues(result.error));
      }
    }

    if (schema.body) {
      const result = schema.body.safeParse(req.body ?? {});
      if (!result.success) {
        collectedErrors.push(...formatZodIssues(result.error));
      } else {
        req.body = result.data;
      }
    }

    if (collectedErrors.length > 0) {
      next(new AppError(400, 'Validation Error', collectedErrors));
      return;
    }

    next();
  };
}