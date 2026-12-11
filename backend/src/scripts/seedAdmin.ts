import { connectDatabase, disconnectDatabase } from '../config/database.js';
import { getEnv } from '../config/env.js';
import { MongooseUserRepository } from '../repositories/user.repository.js';
import { parseAdminSeedEnv, seedInitialAdmin } from '../services/adminSeed.service.js';

async function runSeed(): Promise<void> {
  const env = getEnv();
  if (!env.mongodbUri) {
    throw new Error('MONGODB_URI must be configured before running admin bootstrap');
  }

  const adminInput = parseAdminSeedEnv(process.env);
  await connectDatabase(env.mongodbUri);

  try {
    const result = await seedInitialAdmin(
      new MongooseUserRepository(),
      adminInput,
      env.bcryptRounds,
    );
    console.info(`Admin bootstrap (${result.status}): ${result.admin.email}`);
  } finally {
    await disconnectDatabase();
  }
}

void runSeed().catch((err: unknown) => {
  console.error('Admin bootstrap failed:', err instanceof Error ? err.message : 'Unknown error');
  process.exit(1);
});
