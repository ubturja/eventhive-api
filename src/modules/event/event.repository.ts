import { pool, type QueryExecutor } from '../../config/db';
import { formatDecimal } from '../../utils/response';

export interface EventRow {
  id: number;
  title: string;
  description: string;
  category: string;
  date: Date;
  location: string;
  total_seats: number;
  available_seats: number;
  price: string;
  organizer_id: number;
  created_at: Date;
  updated_at: Date;
}

export interface EventWithOrganizerRow extends EventRow {
  organizer_name: string;
  organizer_email: string;
}

export interface CreateEventParams {
  title: string;
  description: string;
  category: string;
  date: string;
  location: string;
  totalSeats: number;
  price: number;
  organizerId: number;
}

export interface UpdateEventFields {
  title?: string;
  description?: string;
  category?: string;
  date?: string;
  location?: string;
  total_seats?: number;
  available_seats?: number;
  price?: number;
}

const EVENT_SELECT_COLUMNS = `
  id, title, description, category, date, location,
  total_seats, available_seats, price, organizer_id,
  created_at, updated_at
`;

function escapeLikePattern(value: string): string {
  return value.replace(/[\\%_]/g, '\\$&');
}

export class EventRepository {
  async create(params: CreateEventParams, db: QueryExecutor = pool): Promise<EventRow> {
    const query = `
      INSERT INTO events (
        title, description, category, date, location,
        total_seats, available_seats, price, organizer_id
      )
      VALUES ($1, $2, $3, $4, $5, $6, $6, $7, $8)
      RETURNING ${EVENT_SELECT_COLUMNS}
    `;

    const result = await db.query<EventRow>(query, [
      params.title,
      params.description,
      params.category,
      new Date(params.date).toISOString(),
      params.location,
      params.totalSeats,
      formatDecimal(params.price),
      params.organizerId,
    ]);

    const created = result.rows[0];
    if (!created) {
      throw new Error('Failed to create event record');
    }
    return created;
  }

  async findAll(search?: string, db: QueryExecutor = pool): Promise<EventRow[]> {
    const trimmedSearch = search?.trim();

    if (trimmedSearch && trimmedSearch.length > 0) {
      const pattern = `%${escapeLikePattern(trimmedSearch)}%`;
      const query = `
        SELECT ${EVENT_SELECT_COLUMNS}
        FROM events
        WHERE title ILIKE $1 ESCAPE '\\' OR description ILIKE $1 ESCAPE '\\'
        ORDER BY created_at DESC, id DESC
      `;
      const result = await db.query<EventRow>(query, [pattern]);
      return result.rows;
    }

    const query = `
      SELECT ${EVENT_SELECT_COLUMNS}
      FROM events
      ORDER BY created_at DESC, id DESC
    `;
    const result = await db.query<EventRow>(query);
    return result.rows;
  }

  async findByIdWithOrganizer(
    eventId: number,
    db: QueryExecutor = pool
  ): Promise<EventWithOrganizerRow | null> {
    const query = `
      SELECT
        e.id,
        e.title,
        e.description,
        e.category,
        e.date,
        e.location,
        e.total_seats,
        e.available_seats,
        e.price,
        e.organizer_id,
        e.created_at,
        e.updated_at,
        u.name AS organizer_name,
        u.email AS organizer_email
      FROM events e
      INNER JOIN users u ON e.organizer_id = u.id
      WHERE e.id = $1
    `;

    const result = await db.query<EventWithOrganizerRow>(query, [eventId]);
    return result.rows[0] ?? null;
  }

  async findByIdForUpdate(eventId: number, db: QueryExecutor): Promise<EventRow | null> {
    const query = `
      SELECT ${EVENT_SELECT_COLUMNS}
      FROM events
      WHERE id = $1
      FOR UPDATE
    `;
    const result = await db.query<EventRow>(query, [eventId]);
    return result.rows[0] ?? null;
  }

  async getConfirmedTicketsSold(eventId: number, db: QueryExecutor): Promise<number> {
    const query = `
      SELECT COALESCE(SUM(tickets_booked), 0)::int AS sold
      FROM bookings
      WHERE event_id = $1 AND status = 'confirmed'
    `;
    const result = await db.query<{ sold: number }>(query, [eventId]);
    return result.rows[0]?.sold ?? 0;
  }

  async hasConfirmedBookings(eventId: number, db: QueryExecutor): Promise<boolean> {
    const query = `
      SELECT EXISTS (
        SELECT 1
        FROM bookings
        WHERE event_id = $1 AND status = 'confirmed'
      ) AS has_confirmed
    `;
    const result = await db.query<{ has_confirmed: boolean }>(query, [eventId]);
    return result.rows[0]?.has_confirmed ?? false;
  }

  async updateDynamic(
    eventId: number,
    fields: UpdateEventFields,
    db: QueryExecutor
  ): Promise<EventRow> {
    const setClauses: string[] = [];
    const values: unknown[] = [];
    let paramIndex = 1;

    if (fields.title !== undefined) {
      setClauses.push(`title = $${paramIndex++}`);
      values.push(fields.title);
    }
    if (fields.description !== undefined) {
      setClauses.push(`description = $${paramIndex++}`);
      values.push(fields.description);
    }
    if (fields.category !== undefined) {
      setClauses.push(`category = $${paramIndex++}`);
      values.push(fields.category);
    }
    if (fields.date !== undefined) {
      setClauses.push(`date = $${paramIndex++}`);
      values.push(new Date(fields.date).toISOString());
    }
    if (fields.location !== undefined) {
      setClauses.push(`location = $${paramIndex++}`);
      values.push(fields.location);
    }
    if (fields.total_seats !== undefined) {
      setClauses.push(`total_seats = $${paramIndex++}`);
      values.push(fields.total_seats);
    }
    if (fields.available_seats !== undefined) {
      setClauses.push(`available_seats = $${paramIndex++}`);
      values.push(fields.available_seats);
    }
    if (fields.price !== undefined) {
      setClauses.push(`price = $${paramIndex++}`);
      values.push(formatDecimal(fields.price));
    }

    setClauses.push('updated_at = NOW()');
    values.push(eventId);

    const query = `
      UPDATE events
      SET ${setClauses.join(', ')}
      WHERE id = $${paramIndex}
      RETURNING ${EVENT_SELECT_COLUMNS}
    `;

    const result = await db.query<EventRow>(query, values);
    const updated = result.rows[0];
    if (!updated) {
      throw new Error('Failed to update event record');
    }
    return updated;
  }

  async deleteById(eventId: number, db: QueryExecutor): Promise<void> {
    const query = `
      DELETE FROM events
      WHERE id = $1
    `;
    await db.query(query, [eventId]);
  }
}

export const eventRepository = new EventRepository();