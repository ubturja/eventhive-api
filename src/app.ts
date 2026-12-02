import express, { type NextFunction, type Request, type Response } from 'express';
import { ensureDatabaseInitialized } from './config/db';
import { globalErrorHandler, notFoundHandler } from './middleware/error.middleware';
import authRouter from './modules/auth/auth.route';
import bookingRouter from './modules/booking/booking.route';
import eventRouter from './modules/event/event.route';

const app = express();

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use(async (_req: Request, _res: Response, next: NextFunction): Promise<void> => {
  try {
    await ensureDatabaseInitialized();
    next();
  } catch (error) {
    next(error);
  }
});

app.use('/api/v1/auth', authRouter);
app.use('/api/v1/events', eventRouter);
app.use('/api/v1/bookings', bookingRouter);

app.use(notFoundHandler);
app.use(globalErrorHandler);

export default app;