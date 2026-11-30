// server/utils/responseHelper.js

/**
 * Sends a standardized JSON success response.
 */
export function sendSuccess(res, data, statusCode = 200, message = 'Success') {
  return res.status(statusCode).json({
    success: true,
    message,
    data,
    timestamp: new Date().toISOString()
  });
}

/**
 * Sends a standardized JSON error response.
 */
export function sendError(res, message, statusCode = 400, details = null, code = 'BAD_REQUEST') {
  return res.status(statusCode).json({
    success: false,
    error: {
      message,
      code,
      details,
      statusCode
    },
    timestamp: new Date().toISOString()
  });
}
