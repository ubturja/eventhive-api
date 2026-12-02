import { Router } from 'express';
import { authenticate, authorizeRoles } from '../../middleware/auth.middleware';
import { validate } from '../../middleware/validate.middleware';
import { bookingController } from './booking.controller';
import { bookingIdParamSchema, createBookingSchema } from './booking.validation';

const bookingRouter = Router();

bookingRouter.post(
  '/',
  authenticate,
  authorizeRoles('attendee', 'organizer'),
  validate(createBookingSchema),
  bookingController.bookTickets
);

bookingRouter.get('/', authenticate, bookingController.getUserBookings);

bookingRouter.patch(
  '/:id/cancel',
  authenticate,
  validate(bookingIdParamSchema),
  bookingController.cancelBooking
);

export default bookingRouter;