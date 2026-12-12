import app, { logger } from './app.js';
import { env } from './config/env.js';
import { connectDB } from './config/db.js';

await connectDB(env.mongodbUri, logger);

app.listen(env.port, () => {
  logger.info(`API listening on http://localhost:${env.port} (${env.nodeEnv})`);
});
