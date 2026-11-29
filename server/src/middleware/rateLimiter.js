const config = require('../config');

/**
 * Sliding-window rate limiter (in-memory, per user).
 *
 * Each user's send timestamps are kept in an array.  On every call
 * we discard entries older than the window and check whether the
 * remaining count exceeds the limit.
 *
 * Works for both REST (keyed by req.user.id) and Socket.io
 * (keyed by socket.user.id).
 */

/** userId → timestamp[] */
const windows = new Map();

/**
 * Returns `{ allowed: boolean, remaining: number, retryAfterMs?: number }`
 */
function checkRate(userId) {
  const now = Date.now();
  const { max, windowMs } = config.rateLimit;

  if (!windows.has(userId)) windows.set(userId, []);

  const timestamps = windows.get(userId);

  // Prune entries outside the window
  while (timestamps.length > 0 && timestamps[0] <= now - windowMs) {
    timestamps.shift();
  }

  if (timestamps.length >= max) {
    const oldestInWindow = timestamps[0];
    const retryAfterMs = oldestInWindow + windowMs - now;
    return { allowed: false, remaining: 0, retryAfterMs };
  }

  timestamps.push(now);
  return { allowed: true, remaining: max - timestamps.length };
}

/**
 * Express middleware version — returns 429 when the user is throttled.
 */
function rateLimiterMiddleware(req, res, next) {
  if (!req.user) return next(); // no user context → skip

  const result = checkRate(req.user.id);

  res.set('X-RateLimit-Limit', String(config.rateLimit.max));
  res.set('X-RateLimit-Remaining', String(result.remaining));

  if (!result.allowed) {
    res.set('Retry-After', String(Math.ceil(result.retryAfterMs / 1000)));
    return res.status(429).json({
      success: false,
      message: 'Rate limit exceeded. Please slow down.',
      retryAfterMs: result.retryAfterMs,
    });
  }

  next();
}

/**
 * Reset all rate-limit state (for tests).
 */
function resetRateLimiter() {
  windows.clear();
}

module.exports = { checkRate, rateLimiterMiddleware, resetRateLimiter };
