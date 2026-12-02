import { withTransaction } from '../../config/db';
import type { AuthUserPayload } from '../../types/express';
import { AppError } from '../../utils/AppError';
import { formatDecimal, toIsoString } from '../../utils/response';
import {
  eventRepository,
  type EventRepository,
  type EventRow,
  type EventWithOrganizerRow,
  type UpdateEventFields,
} from './event.repository';
import type { CreateEventInput, UpdateEventInput } from './event.validation';

export interface EventResponse {
  id: number;
  title: string;
  description: string;
  category: string;
  date: string;
  location: string;
  total_seats: number;
  available_seats: number;
  price: string;
  organizer_id: number;
  created_at: string;
  updated_at: string;
}

export interface EventDetailResponse extends EventResponse {
  organizer: {
    id: number;
    name: string;
    email: string;
  };
}

function mapEventRow(row: EventRow): EventResponse {
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    category: row.category,
    date: toIsoString(row.date),
    location: row.location,
    total_seats: row.total_seats,
    available_seats: row.available_seats,
    price: formatDecimal(row.price),
    organizer_id: row.organizer_id,
    created_at: toIsoString(row.created_at),
    updated_at: toIsoString(row.updated_at),
  };
}

function mapEventWithOrganizerRow(row: EventWithOrganizerRow): EventDetailResponse {
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    category: row.category,
    date: toIsoString(row.date),
    location: row.location,
    total_seats: row.total_seats,
    available_seats: row.available_seats,
    price: formatDecimal(row.price),
    organizer_id: row.organizer_id,
    organizer: {
      id: row.organizer_id,
      name: row.organizer_name,
      email: row.organizer_email,
    },
    created_at: toIsoString(row.created_at),
    updated_at: toIsoString(row.updated_at),
  };
}

export class EventService {
  constructor(private readonly repository: EventRepository = eventRepository) {}

  async createEvent(input: CreateEventInput, user: AuthUserPayload): Promise<EventResponse> {
    if (user.role !== 'organizer') {
      throw new AppError(403, 'Only organizers can create events');
    }

    const created = await this.repository.create({
      title: input.title,
      description: input.description,
      category: input.category,
      date: input.date,
      location: input.location,
      totalSeats: input.total_seats,
      price: input.price,
      organizerId: user.id,
    });

    return mapEventRow(created);
  }

  async getAllEvents(search?: string): Promise<EventResponse[]> {
    const rows = await this.repository.findAll(search);
    return rows.map(mapEventRow);
  }

  async getEventById(eventId: number): Promise<EventDetailResponse> {
    const row = await this.repository.findByIdWithOrganizer(eventId);
    if (!row) {
      throw new AppError(404, 'Event not found');
    }
    return mapEventWithOrganizerRow(row);
  }

  async updateEvent(
    eventId: number,
    input: UpdateEventInput,
    user: AuthUserPayload
  ): Promise<EventResponse> {
    return withTransaction(async (client) => {
      const existingEvent = await this.repository.findByIdForUpdate(eventId, client);
      if (!existingEvent) {
        throw new AppError(404, 'Event not found');
      }

      if (user.role !== 'organizer' || existingEvent.organizer_id !== user.id) {
        throw new AppError(403, 'You are not authorized to update this event');
      }

      const fieldsToUpdate: UpdateEventFields = {
        ...input,
      };

      if (input.total_seats !== undefined) {
        const confirmedSold = await this.repository.getConfirmedTicketsSold(eventId, client);
        const recalculatedAvailableSeats = input.total_seats - confirmedSold;

        if (recalculatedAvailableSeats < 0) {
          throw new AppError(
            400,
            'New total_seats cannot be lower than tickets already sold'
          );
        }

        fieldsToUpdate.available_seats = recalculatedAvailableSeats;
      }

      const updatedEvent = await this.repository.updateDynamic(eventId, fieldsToUpdate, client);
      return mapEventRow(updatedEvent);
    });
  }

  async deleteEvent(eventId: number, user: AuthUserPayload): Promise<void> {
    await withTransaction(async (client) => {
      const existingEvent = await this.repository.findByIdForUpdate(eventId, client);
      if (!existingEvent) {
        throw new AppError(404, 'Event not found');
      }

      if (user.role !== 'organizer' || existingEvent.organizer_id !== user.id) {
        throw new AppError(403, 'You are not authorized to delete this event');
      }

      const hasConfirmed = await this.repository.hasConfirmedBookings(eventId, client);
      if (hasConfirmed) {
        throw new AppError(400, 'Cannot delete event with active confirmed bookings');
      }

      await this.repository.deleteById(eventId, client);
    });
  }
}

export const eventService = new EventService();