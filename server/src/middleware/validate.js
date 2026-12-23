import { AppError } from '../shared/app-error.js';

/** Replaces req.body with parsed data, so unknown fields never reach a controller. */
export const validateBody = (schema) => (req, res, next) => {
  const result = schema.safeParse(req.body ?? {});
  if (!result.success) {
    const fields = {};
    for (const issue of result.error.issues) {
      fields[issue.path.join('.') || 'body'] ??= issue.message;
    }
    throw new AppError(400, 'VALIDATION_ERROR', 'Please check the highlighted fields.', fields);
  }
  req.body = result.data;
  next();
};
