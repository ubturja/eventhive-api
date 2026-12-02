import dotenv from 'dotenv';
import type { SignOptions } from 'jsonwebtoken';

dotenv.config();

interface EnvConfig {
  PORT: number;
  DATABASE_URL: string;
  JWT_SECRET: string;
  JWT_EXPIRES_IN: NonNullable<SignOptions['expiresIn']>;
  BCRYPT_SALT_ROUNDS: number;
}

function getRequiredEnv(name: string): string {
  const value = process.env[name];
  if (!value || value.trim().length === 0) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value.trim();
}

function parsePort(rawPort: string | undefined): number {
  if (!rawPort || rawPort.trim().length === 0) {
    return 5000;
  }
  const parsed = Number(rawPort);
  if (!Number.isInteger(parsed) || parsed <= 0 || parsed > 65535) {
    throw new Error(`Invalid PORT environment variable: ${rawPort}`);
  }
  return parsed;
}

function parseSaltRounds(rawRounds: string | undefined): number {
  if (!rawRounds || rawRounds.trim().length === 0) {
    return 10;
  }
  const parsed = Number(rawRounds);
  if (!Number.isInteger(parsed) || parsed < 8 || parsed > 12) {
    throw new Error('BCRYPT_SALT_ROUNDS must be an integer between 8 and 12');
  }
  return parsed;
}

function parseExpiresIn(rawExpiresIn: string | undefined): NonNullable<SignOptions['expiresIn']> {
  const value = rawExpiresIn && rawExpiresIn.trim().length > 0 ? rawExpiresIn.trim() : '7d';
  if (/^\d+$/.test(value)) {
    return Number(value);
  }
  return value as NonNullable<SignOptions['expiresIn']>;
}

export const env: EnvConfig = {
  PORT: parsePort(process.env.PORT),
  DATABASE_URL: getRequiredEnv('DATABASE_URL'),
  JWT_SECRET: getRequiredEnv('JWT_SECRET'),
  JWT_EXPIRES_IN: parseExpiresIn(process.env.JWT_EXPIRES_IN),
  BCRYPT_SALT_ROUNDS: parseSaltRounds(process.env.BCRYPT_SALT_ROUNDS),
};