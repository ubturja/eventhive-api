import app from './app';
import { ensureDatabaseInitialized, pool } from './config/db';
import { env } from './config/env';

async function bootstrap(): Promise<void> {
  await ensureDatabaseInitialized();

  const server = app.listen(env.PORT, () => {
  console.log(`EventHive server running at http://localhost:${env.PORT}`);
});
  const shutdown = (signal: string): void => {
    console.log(`Received ${signal}. Shutting down gracefully...`);
    server.close(async () => {
      await pool.end();
      process.exit(0);
    });
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

bootstrap().catch((error: unknown) => {
  console.error('Failed to start EventHive server:', error);
  process.exit(1);
});