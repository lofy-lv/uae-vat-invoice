import { AppError } from './errorHandler.js';

export const toFieldErrors = (zodError) =>
  zodError.issues.map((issue) => ({
    field: issue.path.join('.'),
    message: issue.message,
  }));

/** Parses data with a Zod schema, or throws 400 VALIDATION_ERROR listing each bad field. */
export const parseOrThrow = (schema, data) => {
  const result = schema.safeParse(data);
  if (!result.success) {
    throw new AppError(
      400,
      'VALIDATION_ERROR',
      'Some fields are invalid',
      toFieldErrors(result.error),
    );
  }
  return result.data;
};

export const validate = (schema) => (req, _res, next) => {
  req.body = parseOrThrow(schema, req.body);
  next();
};

// Express 5 makes req.query read-only, so the parsed query goes on its own property.
export const validateQuery = (schema) => (req, _res, next) => {
  req.validatedQuery = parseOrThrow(schema, req.query);
  next();
};
