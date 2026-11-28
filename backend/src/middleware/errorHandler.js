import env from '../config/env.js';

/**
 * Handle unmatched routes with a structured 404 JSON response.
 */
export function notFoundHandler(req, res) {
  res.status(404).json({
    status: 'error',
    message: `Route not found: ${req.method} ${req.originalUrl}`,
  });
}

/**
 * Central Express error-handling middleware with safe error sanitization.
 */
export function errorHandler(err, req, res, next) {
  if (err?.type === 'entity.parse.failed' || err instanceof SyntaxError) {
    return res.status(400).json({
      status: 'error',
      message: 'Malformed JSON request payload.',
    });
  }

  if (err?.type === 'entity.too.large') {
    return res.status(413).json({
      status: 'error',
      message: 'Request payload exceeds maximum allowed size.',
    });
  }

  const statusCode = err?.statusCode || 500;
  const isServerError = statusCode >= 500;
  const message =
    isServerError && env.nodeEnv === 'production'
      ? 'Internal server error'
      : err?.message || 'Internal server error';

  return res.status(statusCode).json({
    status: 'error',
    message,
  });
}
