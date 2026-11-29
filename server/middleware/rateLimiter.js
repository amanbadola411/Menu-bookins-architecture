// In-memory account lockout store
const failedLoginMap = new Map();

/**
 * Standard IP-based rate limiter middleware
 * Each rateLimiter instance maintains its own dedicated tracking map
 */
function rateLimiter({ windowMs = 60 * 1000, max = 20, message = 'Too many requests, please try again later.' } = {}) {
  const ipMap = new Map();

  return (req, res, next) => {
    const ip = req.ip || req.headers['x-forwarded-for'] || req.socket?.remoteAddress || 'unknown-ip';
    const now = Date.now();

    // Lazy prune expired entries if map grows
    if (ipMap.size > 500) {
      for (const [k, val] of ipMap.entries()) {
        if (now > val.resetTime) {
          ipMap.delete(k);
        }
      }
    }

    const record = ipMap.get(ip) || { count: 0, resetTime: now + windowMs };

    if (now > record.resetTime) {
      record.count = 1;
      record.resetTime = now + windowMs;
    } else {
      record.count += 1;
    }

    ipMap.set(ip, record);

    if (record.count > max) {
      const retryAfterSeconds = Math.max(1, Math.ceil((record.resetTime - now) / 1000));
      res.setHeader('Retry-After', String(retryAfterSeconds));
      return res.status(429).json({
        success: false,
        error: message,
        retryAfterSeconds
      });
    }

    next();
  };
}

/**
 * Account Lockout & Brute-Force Tracker
 * Threshold: 5 failed attempts = 15 minutes lockout cooldown
 */
const MAX_FAILED_ATTEMPTS = 5;
const LOCKOUT_WINDOW_MS = 15 * 60 * 1000;

function checkAccountLockout(identifier) {
  if (!identifier) return { isLocked: false };
  const key = String(identifier).trim().toLowerCase();
  const record = failedLoginMap.get(key);
  if (!record) return { isLocked: false };

  const now = Date.now();
  if (record.lockedUntil && now < record.lockedUntil) {
    const remainingSeconds = Math.ceil((record.lockedUntil - now) / 1000);
    const remainingMinutes = Math.ceil(remainingSeconds / 60);
    return {
      isLocked: true,
      remainingSeconds,
      remainingMinutes,
      message: `Account is temporarily locked due to 5 consecutive failed login attempts. Please try again in ${remainingMinutes} minute${remainingMinutes > 1 ? 's' : ''}.`
    };
  }

  // If lockout window expired, reset
  if (record.lockedUntil && now >= record.lockedUntil) {
    failedLoginMap.delete(key);
    return { isLocked: false };
  }

  return { isLocked: false, attempts: record.count };
}

function recordFailedLogin(identifier) {
  if (!identifier) return;
  const key = String(identifier).trim().toLowerCase();
  const now = Date.now();
  const record = failedLoginMap.get(key) || { count: 0, firstAttempt: now };

  // Reset if window expired without lockout
  if (now - record.firstAttempt > LOCKOUT_WINDOW_MS) {
    record.count = 1;
    record.firstAttempt = now;
  } else {
    record.count += 1;
  }

  if (record.count >= MAX_FAILED_ATTEMPTS) {
    record.lockedUntil = now + LOCKOUT_WINDOW_MS;
  }

  failedLoginMap.set(key, record);
  return { count: record.count, isLocked: record.count >= MAX_FAILED_ATTEMPTS };
}

function resetFailedLogin(identifier) {
  if (!identifier) return;
  const key = String(identifier).trim().toLowerCase();
  failedLoginMap.delete(key);
}

// Cleanup stale lockout entries every 10 minutes
const cleanupTimer = setInterval(() => {
  const now = Date.now();
  for (const [key, record] of failedLoginMap.entries()) {
    if (record.lockedUntil && now > record.lockedUntil + 60000) {
      failedLoginMap.delete(key);
    } else if (!record.lockedUntil && now - record.firstAttempt > LOCKOUT_WINDOW_MS) {
      failedLoginMap.delete(key);
    }
  }
}, 10 * 60 * 1000);

if (cleanupTimer.unref) {
  cleanupTimer.unref();
}

module.exports = {
  rateLimiter,
  checkAccountLockout,
  recordFailedLogin,
  resetFailedLogin
};
