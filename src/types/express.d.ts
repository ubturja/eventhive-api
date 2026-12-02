import 'express';

export type UserRole = 'attendee' | 'organizer';

export interface AuthUserPayload {
  id: number;
  role: UserRole;
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthUserPayload;
    }
  }
}