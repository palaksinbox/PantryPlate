import { AppError } from '../shared/app-error.js';

export function notFound(req) {
  throw new AppError(404, 'NOT_FOUND', `No route for ${req.method} ${req.path}`);
}

function toAppError(err) {
  if (err instanceof AppError) return err;
  if (err.type === 'entity.parse.failed') {
    return new AppError(400, 'INVALID_JSON', 'The request body is not valid JSON.');
  }
  if (err.type === 'entity.too.large') {
    return new AppError(413, 'BODY_TOO_LARGE', 'The request body is too large.');
  }
  return null;
}

/** Every failure leaves the API in one shape: { error: { code, message, fields? } }. */
// Express recognises an error handler by its four arguments.
export function errorHandler(err, req, res, next) {
  if (res.headersSent) return next(err);

  const known = toAppError(err);
  if (!known) console.error(`${req.method} ${req.path} failed:`, err);

  const { status, code, message, fields } =
    known ?? new AppError(500, 'INTERNAL_ERROR', 'Something went wrong. Please try again.');
  res.status(status).json({ error: { code, message, fields } });
}
