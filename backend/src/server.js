import app from './app.js';
import env from './config/env.js';
import { initDatabase } from './db/database.js';
import { seedDatabase } from './db/seed.js';

const db = initDatabase();
seedDatabase(db);

app.listen(env.port, () => {
  console.log(`CredChain backend running on http://localhost:${env.port} (${env.nodeEnv})`);
});
