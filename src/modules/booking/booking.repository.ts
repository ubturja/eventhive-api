import { pool, type QueryExecutor } from '../../config/db';

export type BookingStatus = 'confirmed' | 'cancelled';

export interface BookingRow {
  id: number;
  event_id: number;
  attendee_id: number;
  tickets_booked: number;
  total_price: string;
  status: BookingStatus;
  created_at: Date;
  updated_at: Date;
}

export interface UserBookingWithEventRow {
  id: number;
  event_id: number;
  event_title: string;
  event_date: Date;
  event_location: string;
  tickets_booked: number;
  total_price: string;
  status: BookingStatus;
  created_at: Date;
}

export interface CreateBookingParams {
  eventId: number;
  attendeeId: number;
  ticketsBooked: number;
  totalPrice: string;
}

const BOOKING_SELECT_COLUMNS = `
  id, event_id, attendee_id, tickets_booked,
  total_price, status, created_at, updated_at
`;

export class BookingRepository {
  async create(params: CreateBookingParams, db: QueryExecutor): Promise<BookingRow> {
    const query = `
      INSERT INTO bookings (event_id, attendee_id, tickets_booked, total_price, status)
      VALUES ($1, $2, $3, $4, 'confirmed')
      RETURNING ${BOOKING_SELECT_COLUMNS}
    `;

    const result = await db.query<BookingRow>(query, [
      params.eventId,
      params.attendeeId,
      params.ticketsBooked,
      params.totalPrice,
    ]);

    const created = result.rows[0];
    if (!created) {
      throw new Error('Failed to create booking record');
    }
    return created;
  }

  async decrementEventSeats(
    eventId: number,
    ticketsBooked: number,
    db: QueryExecutor
  ): Promise<void> {
    const query = `
      UPDATE events
      SET available_seats = available_seats - $1,
          updated_at = NOW()
      WHERE id = $2
    `;
    await db.query(query, [ticketsBooked, eventId]);
  }

  async incrementEventSeats(
    eventId: number,
    ticketsBooked: number,
    db: QueryExecutor
  ): Promise<void> {
    const query = `
      UPDATE events
      SET available_seats = available_seats + $1,
          updated_at = NOW()
      WHERE id = $2
    `;
    await db.query(query, [ticketsBooked, eventId]);
  }

  async findByAttendeeId(
    attendeeId: number,
    db: QueryExecutor = pool
  ): Promise<UserBookingWithEventRow[]> {
    const query = `
      SELECT
        b.id,
        b.event_id,
        e.title AS event_title,
        e.date AS event_date,
        e.location AS event_location,
        b.tickets_booked,
        b.total_price,
        b.status,
        b.created_at
      FROM bookings b
      INNER JOIN events e ON b.event_id = e.id
      WHERE b.attendee_id = $1
      ORDER BY b.created_at DESC, b.id DESC
    `;

    const result = await db.query<UserBookingWithEventRow>(query, [attendeeId]);
    return result.rows;
  }

  async findByIdForUpdate(bookingId: number, db: QueryExecutor): Promise<BookingRow | null> {
    const query = `
      SELECT ${BOOKING_SELECT_COLUMNS}
      FROM bookings
      WHERE id = $1
      FOR UPDATE
    `;
    const result = await db.query<BookingRow>(query, [bookingId]);
    return result.rows[0] ?? null;
  }

  async markCancelled(bookingId: number, db: QueryExecutor): Promise<BookingRow> {
    const query = `
      UPDATE bookings
      SET status = 'cancelled',
          updated_at = NOW()
      WHERE id = $1
      RETURNING ${BOOKING_SELECT_COLUMNS}
    `;
    const result = await db.query<BookingRow>(query, [bookingId]);
    const updated = result.rows[0];
    if (!updated) {
      throw new Error('Failed to cancel booking record');
    }
    return updated;
  }
}

export const bookingRepository = new BookingRepository();