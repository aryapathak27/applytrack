import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { env } from './env.js';
import { ensureDemoAccountSeeded } from '../utils/seedDemo.js';

let memoryServer: MongoMemoryServer | null = null;
let activeDbMode: 'atlas-or-local' | 'in-memory' = 'atlas-or-local';

export function getDatabaseMode(): 'atlas-or-local' | 'in-memory' {
  return activeDbMode;
}

export async function connectDatabase(): Promise<{
  mode: 'atlas-or-local' | 'in-memory';
  uri: string;
}> {
  const configuredUri = env.MONGODB_URI.trim();
  const shouldUseMemory = env.USE_IN_MEMORY_DB || configuredUri.length === 0;

  if (!shouldUseMemory && configuredUri.length > 0) {
    await mongoose.connect(configuredUri);
    activeDbMode = 'atlas-or-local';
    return { mode: 'atlas-or-local', uri: configuredUri };
  }

  memoryServer = await MongoMemoryServer.create();
  const memoryUri = memoryServer.getUri();
  await mongoose.connect(memoryUri);
  activeDbMode = 'in-memory';

  if (env.SEED_DEMO_DATA) {
    const result = await ensureDemoAccountSeeded();
    if (result.seeded && env.NODE_ENV !== 'test') {
      console.log(`Seeded demo account (${result.email} / DemoPass123!) into in-memory MongoDB.`);
    }
  }

  return { mode: 'in-memory', uri: memoryUri };
}

export async function disconnectDatabase(): Promise<void> {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
  if (memoryServer) {
    await memoryServer.stop();
    memoryServer = null;
  }
}
