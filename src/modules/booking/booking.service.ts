import { withTransaction } from '../../config/db';
import type { AuthUserPayload } from '../../types/express';
import { AppError } from '../../utils/AppError';
import { formatDecimal, toIsoString } from '../../utils/response';
import { eventRepository, type EventRepository } from '../event/event.repository';
import {
  bookingRepository,
  type BookingRepository,
  type BookingRow,
  type BookingStatus,
  type UserBookingWithEventRow,
} from './booking.repository';
import type { CreateBookingInput } from './booking.validation';

export interface BookingResponse {
  id: number;
  event_id: number;
  attendee_id: number;
  tickets_booked: number;
  total_price: string;
  status: BookingStatus;
  created_at: string;
  updated_at: string;
}

export interface UserBookingListItemResponse {
  id: number;
  event: {
    id: number;
    title: string;
    date: string;
    location: string;
  };
  tickets_booked: number;
  total_price: string;
  status: BookingStatus;
  created_at: string;
}

function mapBookingRow(row: BookingRow): BookingResponse {
  return {
    id: row.id,
    event_id: row.event_id,
    attendee_id: row.attendee_id,
    tickets_booked: row.tickets_booked,
    total_price: formatDecimal(row.total_price),
    status: row.status,
    created_at: toIsoString(row.created_at),
    updated_at: toIsoString(row.updated_at),
  };
}

function mapUserBookingListRow(row: UserBookingWithEventRow): UserBookingListItemResponse {
  return {
    id: row.id,
    event: {
      id: row.event_id,
      title: row.event_title,
      date: toIsoString(row.event_date),
      location: row.event_location,
    },
    tickets_booked: row.tickets_booked,
    total_price: formatDecimal(row.total_price),
    status: row.status,
    created_at: toIsoString(row.created_at),
  };
}

function calculateTotalPrice(unitPrice: string, ticketsBooked: number): string {
  const unitPriceInCents = Math.round(Number(unitPrice) * 100);
  const totalInCents = unitPriceInCents * ticketsBooked;
  return (totalInCents / 100).toFixed(2);
}

export class BookingService {
  constructor(
    private readonly repository: BookingRepository = bookingRepository,
    private readonly events: EventRepository = eventRepository
  ) {}

  async bookTickets(
    input: CreateBookingInput,
    user: AuthUserPayload
  ): Promise<BookingResponse> {
    return withTransaction(async (client) => {
      const event = await this.events.findByIdForUpdate(input.event_id, client);
      if (!event) {
        throw new AppError(404, 'Event not found');
      }

      if (event.organizer_id === user.id) {
        throw new AppError(403, 'Organizers cannot book tickets for their own events');
      }

      if (new Date(event.date).getTime() <= Date.now()) {
        throw new AppError(400, 'Cannot book tickets for an event that has already passed');
      }

      if (event.available_seats < input.tickets_booked) {
        throw new AppError(400, 'Insufficient available seats for this event');
      }

      const totalPrice = calculateTotalPrice(event.price, input.tickets_booked);

      await this.repository.decrementEventSeats(event.id, input.tickets_booked, client);

      const booking = await this.repository.create(
        {
          eventId: event.id,
          attendeeId: user.id,
          ticketsBooked: input.tickets_booked,
          totalPrice,
        },
        client
      );

      return mapBookingRow(booking);
    });
  }

  async getUserBookings(user: AuthUserPayload): Promise<UserBookingListItemResponse[]> {
    const rows = await this.repository.findByAttendeeId(user.id);
    return rows.map(mapUserBookingListRow);
  }

  async cancelBooking(bookingId: number, user: AuthUserPayload): Promise<BookingResponse> {
    return withTransaction(async (client) => {
      const booking = await this.repository.findByIdForUpdate(bookingId, client);
      if (!booking) {
        throw new AppError(404, 'Booking not found');
      }

      if (booking.attendee_id !== user.id) {
        throw new AppError(403, 'You are not authorized to cancel this booking');
      }

      if (booking.status === 'cancelled') {
        throw new AppError(409, 'Booking is already cancelled');
      }

      const event = await this.events.findByIdForUpdate(booking.event_id, client);
      if (!event) {
        throw new AppError(404, 'Associated event not found');
      }

      if (new Date(event.date).getTime() <= Date.now()) {
        throw new AppError(400, 'Cannot cancel booking for an event that has already passed');
      }

      const cancelledBooking = await this.repository.markCancelled(booking.id, client);
      await this.repository.incrementEventSeats(booking.event_id, booking.tickets_booked, client);

      return mapBookingRow(cancelledBooking);
    });
  }
}

export const bookingService = new BookingService();