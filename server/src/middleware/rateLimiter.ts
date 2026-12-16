import { rateLimit } from 'express-rate-limit';

export const generalApiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 300,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: 'Too many requests from this IP. Please wait a few minutes and try again.',
    code: 'RATE_LIMITED',
    retryable: true,
  },
});

export const aiRateLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 20, // Protect Gemini free/paid tier quotas against burst abuse
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: 'AI request rate limit reached (20 requests/minute). Please wait a moment before retrying.',
    code: 'AI_RATE_LIMITED',
    retryable: true,
  },
});
