import { z } from 'zod';

export const bookingIdParamSchema = {
  params: z.object({
    id: z.string().regex(/^[1-9]\d*$/, 'Booking ID must be a positive integer'),
  }),
};

export const createBookingSchema = {
  body: z.object({
    event_id: z
      .number('event_id is required')
      .int('event_id must be an integer')
      .min(1, 'event_id must be a positive integer'),
    tickets_booked: z
      .number('Must be at least 1')
      .int('Must be at least 1')
      .min(1, 'Must be at least 1'),
  }),
};

export type CreateBookingInput = z.infer<typeof createBookingSchema.body>;