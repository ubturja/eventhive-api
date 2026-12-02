import { z } from 'zod';

const futureDateSchema = z
  .string('Date is required')
  .refine((val) => !Number.isNaN(Date.parse(val)), {
    message: 'Invalid date format',
  })
  .refine((val) => new Date(val).getTime() > Date.now(), {
    message: 'Event date must be in the future',
  });

export const eventIdParamSchema = {
  params: z.object({
    id: z.string().regex(/^\d+$/, 'Event ID must be a positive integer'),
  }),
};

export const getAllEventsSchema = {
  query: z.object({
    search: z.string().optional(),
  }),
};

export const createEventSchema = {
  body: z.object({
    title: z
      .string('Title is required')
      .trim()
      .min(1, 'Title is required')
      .max(255, 'Title must not exceed 255 characters'),
    description: z
      .string('Description is required')
      .trim()
      .min(1, 'Description is required'),
    category: z
      .string('Category is required')
      .trim()
      .min(1, 'Category is required')
      .max(100, 'Category must not exceed 100 characters'),
    date: futureDateSchema,
    location: z
      .string('Location is required')
      .trim()
      .min(1, 'Location is required')
      .max(255, 'Location must not exceed 255 characters'),
    total_seats: z
      .number('total_seats is required')
      .int('total_seats must be an integer')
      .min(1, 'total_seats must be at least 1'),
    price: z
      .number('price is required')
      .min(0, 'price cannot be negative'),
  }),
};

export const updateEventSchema = {
  params: z.object({
    id: z.string().regex(/^\d+$/, 'Event ID must be a positive integer'),
  }),
  body: z
    .object({
      title: z
        .string('Title must be a string')
        .trim()
        .min(1, 'Title cannot be empty')
        .max(255, 'Title must not exceed 255 characters')
        .optional(),
      description: z
        .string('Description must be a string')
        .trim()
        .min(1, 'Description cannot be empty')
        .optional(),
      category: z
        .string('Category must be a string')
        .trim()
        .min(1, 'Category cannot be empty')
        .max(100, 'Category must not exceed 100 characters')
        .optional(),
      date: futureDateSchema.optional(),
      location: z
        .string('Location must be a string')
        .trim()
        .min(1, 'Location cannot be empty')
        .max(255, 'Location must not exceed 255 characters')
        .optional(),
      total_seats: z
        .number('total_seats must be a number')
        .int('total_seats must be an integer')
        .min(1, 'total_seats must be at least 1')
        .optional(),
      price: z
        .number('price must be a number')
        .min(0, 'price cannot be negative')
        .optional(),
    })
    .refine((data) => Object.keys(data).length > 0, {
      message: 'At least one field must be provided for update',
    }),
};

export type CreateEventInput = z.infer<typeof createEventSchema.body>;
export type UpdateEventInput = z.infer<typeof updateEventSchema.body>;
