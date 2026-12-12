import app, { logger } from './app.js';
import { env } from './config/env.js';
import { connectDB } from './config/db.js';

if (!env.jwtSecret) {
  logger.fatal('JWT_SECRET is not set. Add it to .env (see .env.example).');
  process.exit(1);
}

await connectDB(env.mongodbUri, logger);

app.listen(env.port, () => {
  logger.info(`API listening on http://localhost:${env.port} (${env.nodeEnv})`);
});
