import { env } from '../config/env.js';

export class AppError extends Error {
  constructor(status, code, message, details = null) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

const sendError = (res, status, code, message, details = null) =>
  res.status(status).json({ error: { code, message, details } });

export const notFound = (req, _res, next) => {
  next(new AppError(404, 'NOT_FOUND', `Route not found: ${req.method} ${req.originalUrl}`));
};

// Express recognises error middleware by its four arguments, so `_next` must stay.
export const errorHandler = (err, req, res, _next) => {
  if (err instanceof AppError) {
    return sendError(res, err.status, err.code, err.message, err.details);
  }

  // Errors thrown by express.json(): bad JSON syntax or a body over the size limit.
  if (err.type === 'entity.parse.failed' || err.type === 'entity.too.large') {
    const message =
      err.type === 'entity.too.large'
        ? 'Request body is too large'
        : 'Request body is not valid JSON';
    return sendError(res, err.status, 'VALIDATION_ERROR', message);
  }

  req.log?.error({ err }, 'Unhandled error');
  const details = env.isProduction ? null : { stack: err.stack };
  return sendError(res, 500, 'INTERNAL_ERROR', 'Something went wrong', details);
};
