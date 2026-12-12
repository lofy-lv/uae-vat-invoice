import express from 'express';
import helmet from 'helmet';
import compression from 'compression';
import pinoHttp from 'pino-http';
import cookieParser from 'cookie-parser';
import { env } from './config/env.js';
import routes from './routes/index.js';
import { errorHandler, notFound } from './middleware/errorHandler.js';

const httpLogger = pinoHttp({ level: env.isTest ? 'silent' : 'info' });

export const logger = httpLogger.logger;

const app = express();

// Render sits one proxy in front of the app; without this every visitor shares the proxy's
// IP and the login rate limit would lock everyone out together.
if (env.isProduction) app.set('trust proxy', 1);

app.use(helmet());
app.use(compression());
app.use(httpLogger);
app.use(express.json({ limit: '100kb' }));
app.use(cookieParser());

app.use('/api', routes);

app.use(notFound);
app.use(errorHandler);

export default app;
