import type { NextFunction, Request, Response } from 'express';
import { getAuthenticatedUser } from '../../middleware/auth.middleware';
import { sendSuccess } from '../../utils/response';
import { bookingService, type BookingService } from './booking.service';
import type { CreateBookingInput } from './booking.validation';

export class BookingController {
  constructor(private readonly service: BookingService = bookingService) {}

  bookTickets = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const user = getAuthenticatedUser(req);
      const payload = req.body as CreateBookingInput;
      const booking = await this.service.bookTickets(payload, user);
      sendSuccess(res, 201, 'Tickets booked successfully', booking);
    } catch (error) {
      next(error);
    }
  };

  getUserBookings = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const user = getAuthenticatedUser(req);
      const bookings = await this.service.getUserBookings(user);
      sendSuccess(res, 200, 'Bookings retrieved successfully', bookings);
    } catch (error) {
      next(error);
    }
  };

  cancelBooking = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const user = getAuthenticatedUser(req);
      const bookingId = Number(req.params.id);
      const cancelled = await this.service.cancelBooking(bookingId, user);
      sendSuccess(res, 200, 'Booking cancelled successfully', cancelled);
    } catch (error) {
      next(error);
    }
  };
}

export const bookingController = new BookingController();