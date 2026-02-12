import type { Request, Response, NextFunction } from "express";
import { AppError } from "../errors/AppError.js";

// eslint-disable-next-line @typescript-eslint/no-unused-vars
export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  next: NextFunction
): void {
  if (res.headersSent) {
    next(err);
    return;
  }

  if (err instanceof AppError) {
    const body: Record<string, unknown> = {
      error: err.message,
    };
    if (err.code) {
      body.code = err.code;
    }
    if (err.details) {
      body.details = err.details;
    }

    res.status(err.statusCode).json(body);
    return;
  }
  
  const message =
    err instanceof Error ? err.message : "Ocurrió un error interno del servidor";

  if (process.env.NODE_ENV !== "production" && err instanceof Error) {
    // eslint-disable-next-line no-console
    console.error(err);
  }

  res.status(500).json({
    error: message,
  });
}

