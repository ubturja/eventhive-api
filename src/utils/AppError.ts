export interface FieldErrorItem {
  field: string;
  message: string;
}

export class AppError extends Error {
  public readonly statusCode: number;
  public readonly isOperational: boolean;
  public readonly errors?: FieldErrorItem[];

  constructor(statusCode: number, message: string, errors?: FieldErrorItem[]) {
    super(message);
    this.name = 'AppError';
    this.statusCode = statusCode;
    this.isOperational = true;
    if (errors && errors.length > 0) {
      this.errors = errors;
    }
    Object.setPrototypeOf(this, new.target.prototype);
    Error.captureStackTrace(this, this.constructor);
  }
}