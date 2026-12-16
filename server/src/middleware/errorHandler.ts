import { NextFunction, Request, Response } from 'express';

export class AppError extends Error {
  statusCode: number;
  code: string;
  retryable: boolean;

  constructor(statusCode: number, message: string, code = 'INTERNAL_ERROR', retryable = false) {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
    this.retryable = retryable;
    Object.setPrototypeOf(this, AppError.prototype);
  }
}

export function notFoundHandler(req: Request, res: Response): void {
  res.status(404).json({
    error: `Endpoint not found: ${req.method} ${req.originalUrl}`,
    code: 'NOT_FOUND',
  });
}

export function errorHandler(err: unknown, req: Request, res: Response, _next: NextFunction): void {
  if (err instanceof AppError) {
    res.status(err.statusCode).json({
      error: err.message,
      code: err.code,
      retryable: err.retryable,
    });
    return;
  }

  // Handle malformed JSON body from express.json()
  if (err && typeof err === 'object' && 'type' in err && (err as any).type === 'entity.parse.failed') {
    res.status(400).json({
      error: 'Invalid JSON request body.',
      code: 'INVALID_JSON',
      retryable: false,
    });
    return;
  }

  // Handle payload too large
  if (err && typeof err === 'object' && 'type' in err && (err as any).type === 'entity.too.large') {
    res.status(413).json({
      error: 'Request payload is too large.',
      code: 'PAYLOAD_TOO_LARGE',
      retryable: false,
    });
    return;
  }

  console.error('[Server Error]', err instanceof Error ? err.message : err);
  res.status(500).json({
    error: 'An unexpected server error occurred. Please try again.',
    code: 'INTERNAL_ERROR',
    retryable: true,
  });
}
