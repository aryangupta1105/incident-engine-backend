const response = require('../utils/response');
const {
  ValidationError,
  UnauthorizedError,
  ForbiddenError,
  NotFoundError,
  ConflictError,
} = require('../utils/errors');

module.exports = function errorHandler(err, req, res, next) {
  if (res.headersSent) return next(err);

  if (err instanceof ValidationError) {
    return response.error(res, { code: err.code, message: err.message, details: err.details, statusCode: 400 });
  }
  if (err instanceof UnauthorizedError) {
    return response.error(res, { code: err.code, message: err.message, statusCode: 401 });
  }
  if (err instanceof ForbiddenError) {
    return response.error(res, { code: err.code, message: err.message, statusCode: 403 });
  }
  if (err instanceof NotFoundError) {
    return response.error(res, { code: err.code, message: err.message, statusCode: 404 });
  }
  if (err instanceof ConflictError) {
    return response.error(res, { code: err.code, message: err.message, details: err.details, statusCode: 409 });
  }

  console.error('[ERROR HANDLER] Internal error:', err.message);
  console.error('[ERROR HANDLER] Stack:', err.stack);

  return response.error(res, { code: 'INTERNAL_ERROR', message: 'Internal Server Error', statusCode: 500 });
};
