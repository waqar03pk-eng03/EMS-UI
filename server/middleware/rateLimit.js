// Small in-memory limiter (per logged-in user). Fine for a single API instance.
function rateLimit({ windowMs, max }) {
  const hits = new Map();

  // Drop old entries now and then so the map can't grow forever.
  setInterval(() => {
    const now = Date.now();
    for (const [key, times] of hits) {
      if (!times.some(t => now - t < windowMs)) hits.delete(key);
    }
  }, windowMs).unref();

  return (req, res, next) => {
    const key = (req.user && req.user.id) || req.ip;
    const now = Date.now();
    const recent = (hits.get(key) || []).filter(t => now - t < windowMs);
    if (recent.length >= max) {
      res.set('Retry-After', String(Math.ceil((recent[0] + windowMs - now) / 1000)));
      return res.status(429).json({ message: 'You’re sending messages quickly. Please wait a moment and try again.' });
    }
    recent.push(now);
    hits.set(key, recent);
    next();
  };
}

module.exports = { rateLimit };
