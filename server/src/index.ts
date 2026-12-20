import { createApp } from './app.js';
import { connectDatabase, disconnectDatabase } from './config/db.js';
import { env } from './config/env.js';

async function bootstrap(): Promise<void> {
  const { mode } = await connectDatabase();
  const app = createApp();

  const server = app.listen(env.PORT, () => {
    console.log(
      `ApplyTrack API running on http://localhost:${env.PORT} (${env.NODE_ENV}, db=${mode})`
    );
  });

  const shutdown = async (signal: string) => {
    console.log(`Received ${signal}, shutting down gracefully...`);
    server.close(async () => {
      await disconnectDatabase();
      process.exit(0);
    });
  };

  process.on('SIGINT', () => void shutdown('SIGINT'));
  process.on('SIGTERM', () => void shutdown('SIGTERM'));
}

bootstrap().catch((error) => {
  console.error('Failed to start ApplyTrack server:', error);
  process.exit(1);
});
