import type { NextFunction, Request, Response } from 'express';
import cors from 'cors';

/**
 * Metadata-only request logger.
 * NEVER logs request bodies, message text, or image data.
 */
export function metadataLoggerMiddleware(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  const startMs = Date.now();
  res.on('finish', () => {
    const latencyMs = Date.now() - startMs;
    console.log(
      JSON.stringify({
        endpoint: req.path,
        method: req.method,
        status: res.statusCode,
        latencyMs,
      })
    );
  });
  next();
}

/**
 * CORS restricted to the application's own origin(s) and explicit ALLOWED_ORIGIN entries.
 */
export function buildCorsMiddleware() {
  const rawAllowed = process.env.ALLOWED_ORIGIN?.trim() || '';
  const envOrigins = rawAllowed
    .split(',')
    .map((o) => o.trim().replace(/\/$/, ''))
    .filter(Boolean);

  const staticAllowList = new Set<string>(
    [
      ...envOrigins,
      process.env.APP_URL?.trim().replace(/\/$/, ''),
      'http://localhost:3000',
      'http://127.0.0.1:3000',
    ].filter((v): v is string => Boolean(v))
  );

  return cors((req: Request, callback) => {
    const origin = req.headers.origin;
    // Allow same-origin / server-to-server / health probe requests without an Origin header
    if (!origin) {
      callback(null, { origin: true });
      return;
    }

    const normalized = origin.trim().replace(/\/$/, '');

    // Allow requests whose Origin matches the server's own Host / X-Forwarded-Host
    const forwardedHost = (req.headers['x-forwarded-host'] as string | undefined)
      ?.split(',')[0]
      ?.trim();
    const directHost = req.headers.host?.trim();
    const requestHosts = [forwardedHost, directHost].filter((h): h is string => Boolean(h));
    const matchesSameHost = requestHosts.some(
      (host) => normalized === `https://${host}` || normalized === `http://${host}`
    );

    const isAiStudioPreview =
      /^https:\/\/ais-(?:dev|pre)-[a-z0-9-]+\.run\.app$/i.test(normalized);

    if (matchesSameHost || staticAllowList.has(normalized) || isAiStudioPreview) {
      callback(null, {
        origin: true,
        methods: ['GET', 'POST', 'OPTIONS'],
        allowedHeaders: ['Content-Type', 'Authorization'],
        credentials: false,
        maxAge: 600,
      });
      return;
    }

    callback(new Error('Origin not allowed by CORS policy.'));
  });
}

interface RateBucket {
  timestamps: number[];
}

const RATE_LIMIT_WINDOW_MS = 60_000;
const RATE_LIMIT_MAX_REQUESTS = 30;

/**
 * In-memory per-IP sliding-window rate limiter (30 requests per minute).
 */
export function createRateLimitMiddleware(
  maxRequests = RATE_LIMIT_MAX_REQUESTS,
  windowMs = RATE_LIMIT_WINDOW_MS
) {
  const buckets = new Map<string, RateBucket>();

  // Periodic cleanup to keep memory bounded
  const cleanupTimer = setInterval(() => {
    const cutoff = Date.now() - windowMs;
    for (const [ip, bucket] of buckets.entries()) {
      bucket.timestamps = bucket.timestamps.filter((t) => t > cutoff);
      if (bucket.timestamps.length === 0) {
        buckets.delete(ip);
      }
    }
  }, windowMs);
  if (typeof cleanupTimer.unref === 'function') {
    cleanupTimer.unref();
  }

  return function rateLimitMiddleware(
    req: Request,
    res: Response,
    next: NextFunction
  ): void {
    const ip = req.ip || req.socket.remoteAddress || 'unknown';
    const now = Date.now();
    const cutoff = now - windowMs;

    const bucket = buckets.get(ip) ?? { timestamps: [] };
    bucket.timestamps = bucket.timestamps.filter((t) => t > cutoff);

    if (bucket.timestamps.length >= maxRequests) {
      const oldest = bucket.timestamps[0] ?? now;
      const retryAfterSec = Math.max(1, Math.ceil((oldest + windowMs - now) / 1000));
      res.setHeader('Retry-After', String(retryAfterSec));
      res.status(429).json({
        error: 'Too many requests right now. Please pause for a few seconds and try again.',
        retryAfterSeconds: retryAfterSec,
      });
      return;
    }

    bucket.timestamps.push(now);
    buckets.set(ip, bucket);
    next();
  };
}
