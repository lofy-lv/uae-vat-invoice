import express from 'express';
import helmet from 'helmet';
import compression from 'compression';
import pinoHttp from 'pino-http';
import { env } from './config/env.js';
import routes from './routes/index.js';
import { errorHandler, notFound } from './middleware/errorHandler.js';

const httpLogger = pinoHttp({ level: env.isTest ? 'silent' : 'info' });

export const logger = httpLogger.logger;

const app = express();

app.use(helmet());
app.use(compression());
app.use(httpLogger);
app.use(express.json({ limit: '100kb' }));

app.use('/api', routes);

app.use(notFound);
app.use(errorHandler);

export default app;
