/**
 * Lightweight in-memory sliding-window rate limiter for auth and sensitive endpoints.
 */
export function createRateLimiter({
  windowMs = 60_000,
  max = 60,
  message = 'Too many requests. Please try again shortly.',
} = {}) {
  const hits = new Map();

  return (req, res, next) => {
    const key = req.ip || req.socket?.remoteAddress || 'unknown';
    const now = Date.now();
    const record = hits.get(key);

    if (!record || now - record.windowStart >= windowMs) {
      hits.set(key, { windowStart: now, count: 1 });
      return next();
    }

    record.count += 1;
    if (record.count > max) {
      return res.status(429).json({
        status: 'error',
        message,
      });
    }

    return next();
  };
}
