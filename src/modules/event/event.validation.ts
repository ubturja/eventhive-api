import { z } from 'zod';

const isoDateString = z
  .string('Date is required')
  .trim()
  .min(1, 'Date cannot be empty')
  .refine((val) => !Number.isNaN(Date.parse(val)), {
    message: 'Date must be a valid ISO 8601 date string',
  });

export const eventIdParamSchema = {
  params: z.object({
    id: z.string().regex(/^[1-9]\d*$/, 'Event ID must be a positive integer'),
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
      .min(1, 'Title cannot be empty')
      .max(255, 'Title must not exceed 255 characters'),
    description: z
      .string('Description is required')
      .trim()
      .min(1, 'Description cannot be empty'),
    category: z
      .string('Category is required')
      .trim()
      .min(1, 'Category cannot be empty')
      .max(100, 'Category must not exceed 100 characters'),
    date: isoDateString,
    location: z
      .string('Location is required')
      .trim()
      .min(1, 'Location cannot be empty')
      .max(255, 'Location must not exceed 255 characters'),
    total_seats: z
      .number('total_seats is required')
      .int('total_seats must be an integer')
      .min(1, 'total_seats must be greater than 0'),
    price: z
      .number('price is required')
      .finite('price must be a finite number')
      .nonnegative('price must be 0 or greater'),
  }),
};

export const updateEventSchema = {
  params: eventIdParamSchema.params,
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
      date: isoDateString.optional(),
      location: z
        .string('Location must be a string')
        .trim()
        .min(1, 'Location cannot be empty')
        .max(255, 'Location must not exceed 255 characters')
        .optional(),
      total_seats: z
        .number('total_seats must be a number')
        .int('total_seats must be an integer')
        .min(1, 'total_seats must be greater than 0')
        .optional(),
      price: z
        .number('price must be a number')
        .finite('price must be a finite number')
        .nonnegative('price must be 0 or greater')
        .optional(),
    })
    .strict()
    .refine((data) => Object.keys(data).length > 0, {
      message: 'At least one updatable field must be provided',
    }),
};

export type CreateEventInput = z.infer<typeof createEventSchema.body>;
export type UpdateEventInput = z.infer<typeof updateEventSchema.body>;