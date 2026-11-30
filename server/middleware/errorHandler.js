// server/middleware/errorHandler.js
import { sendError } from '../utils/responseHelper.js';

/**
 * Central Error Handler Middleware.
 * Strictly guarantees that internal stack traces and server internals are NEVER leaked to clients.
 */
export function errorHandler(err, req, res, next) {
  // If response has already started streaming, delegate to default express handler
  if (res.headersSent) {
    return next(err);
  }

  // Handle express.json() payload size limit error
  if (err.type === 'entity.too.large' || err.status === 413) {
    return sendError(
      res,
      'Payload size limit exceeded. Please reduce request body size.',
      413,
      null,
      'PAYLOAD_TOO_LARGE'
    );
  }

  // Handle JSON syntax parse error
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return sendError(
      res,
      'Malformed JSON payload in request body.',
      400,
      null,
      'MALFORMED_JSON'
    );
  }

  // Handle CORS policy rejection
  if (err.message && err.message.includes('CORS request blocked')) {
    return sendError(
      res,
      'Cross-Origin Request Blocked by LabLink Security Policy.',
      403,
      null,
      'CORS_ORIGIN_DENIED'
    );
  }

  const statusCode = Number(err.statusCode || err.status) || (res.statusCode >= 400 ? res.statusCode : 500);

  // Default error message sanitization
  let message = err.message || 'An unexpected server error occurred.';
  if (statusCode >= 500) {
    // Shield internal error details in production or unhandled exceptions
    message = 'An unexpected internal error occurred on the server.';
  }

  const code = err.code || (
    statusCode === 400 ? 'BAD_REQUEST' :
    statusCode === 401 ? 'UNAUTHORIZED' :
    statusCode === 403 ? 'FORBIDDEN' :
    statusCode === 404 ? 'NOT_FOUND' :
    statusCode === 409 ? 'CONFLICT' :
    statusCode === 429 ? 'RATE_LIMIT_EXCEEDED' :
    'INTERNAL_SERVER_ERROR'
  );

  const details = err.reasons || err.details || null;

  // Never leak err.stack in response JSON
  return sendError(res, message, statusCode, details, code);
}
