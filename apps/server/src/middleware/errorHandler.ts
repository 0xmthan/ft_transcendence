import type { NextFunction, Request, Response } from 'express';
import type { ApiErrorResponse } from '@ft/shared';

// returns a consistent JSON 404 for unknown /api routes or unsupported methods
export function handleApiNotFound(req: Request, res: Response): void {
  void req;
  const body: ApiErrorResponse = { error: 'Not found', code: 'NOT_FOUND' };
  res.status(404).json(body);
}

// express identifies error handlers by their 4-parameter signature (error, req, res, next)
export function handleServerError(error: unknown, req: Request, res: Response, next: NextFunction): void {
  void req;
  void next;
  if (typeof error === 'object' && error !== null && 'type' in error) {
    const bodyError = error as { type?: string };
    if (bodyError.type === 'entity.parse.failed') {
      const body: ApiErrorResponse = { error: 'Malformed JSON body', code: 'INVALID_JSON' };
      res.status(400).json(body);
      return;
    }
    if (bodyError.type === 'entity.too.large') {
      const body: ApiErrorResponse = { error: 'Request body too large', code: 'PAYLOAD_TOO_LARGE' };
      res.status(413).json(body);
      return;
    }
  }
  console.error('unhandled server error:', error);
  const body: ApiErrorResponse = { error: 'Internal server error', code: 'INTERNAL_ERROR' };
  res.status(500).json(body);
}
