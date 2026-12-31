function createRateLimiter({
  windowMs = 15 * 60 * 1000,
  max = 20,
  message = "Terlalu banyak percobaan, coba lagi nanti",
} = {}) {
  const hits = new Map();

  return function rateLimiter(req, res, next) {
    const key = req.ip || req.socket?.remoteAddress || "unknown";
    const now = Date.now();
    const entry = hits.get(key);

    if (!entry || now - entry.start > windowMs) {
      hits.set(key, { start: now, count: 1 });
      return next();
    }

    entry.count += 1;

    if (entry.count > max) {
      const retryAfter = Math.max(
        1,
        Math.ceil((entry.start + windowMs - now) / 1000),
      );

      res.setHeader("Retry-After", String(retryAfter));

      return res.status(429).json({
        success: false,
        message,
      });
    }

    if (hits.size > 5000) {
      for (const [hitKey, value] of hits) {
        if (now - value.start > windowMs) hits.delete(hitKey);
      }
    }

    return next();
  };
}

module.exports = { createRateLimiter };
