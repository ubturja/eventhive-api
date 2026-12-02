import type { NextFunction, Request, Response } from 'express';
import { getAuthenticatedUser } from '../../middleware/auth.middleware';
import { sendSuccess } from '../../utils/response';
import { eventService, type EventService } from './event.service';
import type { CreateEventInput, UpdateEventInput } from './event.validation';

export class EventController {
  constructor(private readonly service: EventService = eventService) {}

  createEvent = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const user = getAuthenticatedUser(req);
      const payload = req.body as CreateEventInput;
      const event = await this.service.createEvent(payload, user);
      sendSuccess(res, 201, 'Event created successfully', event);
    } catch (error) {
      next(error);
    }
  };

  getAllEvents = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const search = typeof req.query.search === 'string' ? req.query.search : undefined;
      const events = await this.service.getAllEvents(search);
      sendSuccess(res, 200, 'Events retrieved successfully', events);
    } catch (error) {
      next(error);
    }
  };

  getEventById = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const eventId = Number(req.params.id);
      const event = await this.service.getEventById(eventId);
      sendSuccess(res, 200, 'Event retrieved successfully', event);
    } catch (error) {
      next(error);
    }
  };

  updateEvent = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const user = getAuthenticatedUser(req);
      const eventId = Number(req.params.id);
      const payload = req.body as UpdateEventInput;
      const updated = await this.service.updateEvent(eventId, payload, user);
      sendSuccess(res, 200, 'Event updated successfully', updated);
    } catch (error) {
      next(error);
    }
  };

  deleteEvent = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const user = getAuthenticatedUser(req);
      const eventId = Number(req.params.id);
      await this.service.deleteEvent(eventId, user);
      sendSuccess(res, 200, 'Event deleted successfully', null);
    } catch (error) {
      next(error);
    }
  };
}

export const eventController = new EventController();