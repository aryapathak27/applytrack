import crypto from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';
import mongoose from 'mongoose';
import { ZodError } from 'zod';
import { env } from '../config/env.js';
import { AppError, NotFoundError, type ErrorDetail } from '../utils/errors.js';

interface ErrorResponseBody {
  success: false;
  error: {
    code: string;
    message: string;
    details?: ErrorDetail[];
    requestId: string;
  };
}

export function attachRequestId(req: Request, res: Response, next: NextFunction): void {
  const incomingId = req.header('x-request-id');
  const requestId = incomingId && incomingId.trim().length > 0 ? incomingId.trim() : crypto.randomUUID();
  req.requestId = requestId;
  res.setHeader('X-Request-Id', requestId);
  next();
}

export function notFoundHandler(req: Request, _res: Response, next: NextFunction): void {
  next(new NotFoundError(`Route ${req.method} ${req.originalUrl} not found`));
}

function sendErrorResponse(
  res: Response,
  statusCode: number,
  code: string,
  message: string,
  requestId: string,
  details?: ErrorDetail[]
): void {
  const payload: ErrorResponseBody = {
    success: false,
    error: {
      code,
      message,
      requestId,
      ...(details && details.length > 0 ? { details } : {})
    }
  };
  res.status(statusCode).json(payload);
}

export function errorHandler(err: unknown, req: Request, res: Response, _next: NextFunction): void {
  const requestId = req.requestId ?? crypto.randomUUID();

  // Malformed JSON payload from express.json()
  if (err instanceof SyntaxError && 'status' in err && (err as { status?: number }).status === 400) {
    sendErrorResponse(res, 400, 'INVALID_JSON', 'Malformed JSON request body', requestId);
    return;
  }

  // Zod validation error
  if (err instanceof ZodError) {
    const details: ErrorDetail[] = err.issues.map((issue) => ({
      field: issue.path.length > 0 ? issue.path.join('.') : undefined,
      message: issue.message
    }));
    sendErrorResponse(res, 400, 'VALIDATION_ERROR', 'Request validation failed', requestId, details);
    return;
  }

  // Operational AppError hierarchy
  if (err instanceof AppError) {
    sendErrorResponse(res, err.statusCode, err.code, err.message, requestId, err.details);
    return;
  }

  // Mongoose invalid ObjectId / type cast
  if (err instanceof mongoose.Error.CastError) {
    sendErrorResponse(
      res,
      400,
      'INVALID_ID',
      `Invalid value for ${err.path}`,
      requestId,
      [{ field: err.path, message: `Invalid ${err.path} format` }]
    );
    return;
  }

  // Mongoose schema validation error
  if (err instanceof mongoose.Error.ValidationError) {
    const details: ErrorDetail[] = Object.values(err.errors).map((e) => ({
      field: e.path,
      message: e.message
    }));
    sendErrorResponse(res, 400, 'VALIDATION_ERROR', 'Database validation failed', requestId, details);
    return;
  }

  // MongoDB duplicate key error (E11000)
  if (
    typeof err === 'object' &&
    err !== null &&
    'code' in err &&
    (err as { code?: number }).code === 11000
  ) {
    sendErrorResponse(res, 409, 'CONFLICT', 'A record with that unique value already exists', requestId);
    return;
  }

  // JWT verification errors
  if (
    err instanceof Error &&
    (err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError' || err.name === 'NotBeforeError')
  ) {
    sendErrorResponse(res, 401, 'UNAUTHORIZED', 'Invalid or expired authentication token', requestId);
    return;
  }

  // Log unexpected internal errors without leaking stack to client
  if (env.NODE_ENV !== 'test') {
    console.error(
      JSON.stringify({
        level: 'error',
        requestId,
        method: req.method,
        path: req.originalUrl,
        error: err instanceof Error ? err.message : 'Unknown error',
        stack: err instanceof Error ? err.stack : undefined
      })
    );
  }

  sendErrorResponse(res, 500, 'INTERNAL_ERROR', 'Internal server error', requestId);
}
