import { connectDatabase, disconnectDatabase } from '../config/db.js';
import { DEMO_ACCOUNT, ensureDemoAccountSeeded } from './seedDemo.js';

async function runSeed(): Promise<void> {
  const { mode } = await connectDatabase();
  const result = await ensureDemoAccountSeeded();
  console.log(
    JSON.stringify({
      dbMode: mode,
      seeded: result.seeded,
      demoEmail: DEMO_ACCOUNT.email,
      message: result.seeded
        ? 'Demo internship applications seeded.'
        : 'Demo user already has applications; skipped seeding.'
    })
  );
  await disconnectDatabase();
}

runSeed().catch(async (error) => {
  console.error('Seed failed:', error);
  await disconnectDatabase();
  process.exit(1);
});
