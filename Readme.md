# EventHive – Event & Ticket Booking Platform

Modular REST API built with Node.js, TypeScript (`strict: true`), Express 5, and PostgreSQL (`pg` native driver with parameterized raw SQL).

## Setup

1. Install dependencies:
   ```bash
   npm install
Configure environment variables:

Bash
cp .env.example .env
Update DATABASE_URL, JWT_SECRET, JWT_EXPIRES_IN, and PORT in .env.

Build and start:

Bash
npm run build
npm start
For development with auto-reload:

Bash
npm run dev
Database tables, constraints, indexes, and updated_at triggers are created automatically on startup (schema.sql is also provided for manual provisioning).


---

### Core Types, Configuration & Utilities

#### `src/types/express.d.ts`
```typescript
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

export {};