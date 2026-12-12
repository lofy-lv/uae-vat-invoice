import app, { logger } from './app.js';
import { env } from './config/env.js';

app.listen(env.port, () => {
  logger.info(`API listening on http://localhost:${env.port} (${env.nodeEnv})`);
});
