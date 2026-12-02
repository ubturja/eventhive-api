import { pool, type QueryExecutor } from '../../config/db';
import type { UserRole } from '../../types/express';

export interface UserRow {
  id: number;
  name: string;
  email: string;
  password: string;
  role: UserRole;
  created_at: Date;
  updated_at: Date;
}

export interface PublicUserRow {
  id: number;
  name: string;
  email: string;
  role: UserRole;
  created_at: Date;
  updated_at: Date;
}

export interface CreateUserParams {
  name: string;
  email: string;
  passwordHash: string;
  role: UserRole;
}

export class AuthRepository {
  async findByEmail(email: string, db: QueryExecutor = pool): Promise<UserRow | null> {
    const query = `
      SELECT id, name, email, password, role, created_at, updated_at
      FROM users
      WHERE email = $1
    `;
    const result = await db.query<UserRow>(query, [email]);
    return result.rows[0] ?? null;
  }

  async createUser(params: CreateUserParams, db: QueryExecutor = pool): Promise<PublicUserRow> {
    const query = `
      INSERT INTO users (name, email, password, role)
      VALUES ($1, $2, $3, $4)
      RETURNING id, name, email, role, created_at, updated_at
    `;
    const result = await db.query<PublicUserRow>(query, [
      params.name,
      params.email,
      params.passwordHash,
      params.role,
    ]);

    const created = result.rows[0];
    if (!created) {
      throw new Error('Failed to create user record');
    }
    return created;
  }
}

export const authRepository = new AuthRepository();