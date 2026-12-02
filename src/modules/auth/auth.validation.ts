import { z } from 'zod';

export const signupSchema = {
  body: z.object({
    name: z
      .string('Name is required')
      .trim()
      .min(1, 'Name cannot be empty')
      .max(255, 'Name must not exceed 255 characters'),
    email: z
      .string('Email is required')
      .trim()
      .toLowerCase()
      .email('Invalid email address')
      .max(255, 'Email must not exceed 255 characters'),
    password: z
      .string('Password is required')
      .min(6, 'Password must be at least 6 characters long')
      .max(255, 'Password must not exceed 255 characters'),
    role: z
      .enum(['attendee', 'organizer'], 'Role must be either attendee or organizer')
      .optional()
      .default('attendee'),
  }),
};

export const loginSchema = {
  body: z.object({
    email: z
      .string('Email is required')
      .trim()
      .toLowerCase()
      .email('Invalid email address'),
    password: z
      .string('Password is required')
      .min(1, 'Password is required'),
  }),
};

export type SignupInput = z.infer<typeof signupSchema.body>;
export type LoginInput = z.infer<typeof loginSchema.body>;