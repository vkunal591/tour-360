import type { NextFunction, Request, Response } from 'express';

const windowHits = new Map<string, { count: number; resetAt: number }>();

export function securityHeadersMiddleware(
  _req: Request,
  res: Response,
  next: NextFunction,
) {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader(
    'Permissions-Policy',
    'xr-spatial-tracking=(self), microphone=(self), camera=(self), geolocation=()',
  );
  if (process.env.NODE_ENV === 'production') {
    res.setHeader(
      'Strict-Transport-Security',
      'max-age=31536000; includeSubDomains; preload',
    );
  }
  next();
}

export function authRateLimitMiddleware(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  if (process.env.NODE_ENV === 'test') {
    return next();
  }
  if (!req.path.startsWith('/api/v1/auth')) {
    return next();
  }

  const maxRequests = Number(process.env.AUTH_RATE_LIMIT_MAX ?? 60);
  const windowMs = 60_000;
  const now = Date.now();
  const key = req.ip || 'unknown';
  const entry = windowHits.get(key);

  if (!entry || entry.resetAt <= now) {
    windowHits.set(key, { count: 1, resetAt: now + windowMs });
    return next();
  }

  entry.count += 1;
  if (entry.count > maxRequests) {
    return res.status(429).json({
      success: false,
      error: {
        code: 'RATE_LIMITED',
        message: 'Too many authentication attempts. Please retry shortly.',
      },
    });
  }

  return next();
}
