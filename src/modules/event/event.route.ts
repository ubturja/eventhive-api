import { Router } from 'express';
import { authenticate, authorizeRoles } from '../../middleware/auth.middleware';
import { validate } from '../../middleware/validate.middleware';
import { eventController } from './event.controller';
import {
  createEventSchema,
  eventIdParamSchema,
  getAllEventsSchema,
  updateEventSchema,
} from './event.validation';

const eventRouter = Router();

eventRouter.post(
  '/',
  authenticate,
  authorizeRoles('organizer'),
  validate(createEventSchema),
  eventController.createEvent
);

eventRouter.get('/', validate(getAllEventsSchema), eventController.getAllEvents);

eventRouter.get('/:id', validate(eventIdParamSchema), eventController.getEventById);

eventRouter.patch(
  '/:id',
  authenticate,
  validate(updateEventSchema),
  eventController.updateEvent
);

eventRouter.delete(
  '/:id',
  authenticate,
  validate(eventIdParamSchema),
  eventController.deleteEvent
);

export default eventRouter;