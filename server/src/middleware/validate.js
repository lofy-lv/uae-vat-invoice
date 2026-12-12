import { AppError } from './errorHandler.js';

export const toFieldErrors = (zodError) =>
  zodError.issues.map((issue) => ({
    field: issue.path.join('.'),
    message: issue.message,
  }));

export const validate = (schema) => (req, _res, next) => {
  const result = schema.safeParse(req.body);
  if (!result.success) {
    return next(
      new AppError(400, 'VALIDATION_ERROR', 'Some fields are invalid', toFieldErrors(result.error)),
    );
  }
  req.body = result.data;
  next();
};
