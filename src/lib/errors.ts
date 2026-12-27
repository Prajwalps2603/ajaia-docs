/** An expected failure whose message is safe to show to the user. */
export class AppError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    readonly details?: Record<string, unknown>,
  ) {
    super(message);
  }
}

export const unauthorized = () =>
  new AppError(401, "unauthorized", "Please sign in to continue.");

/**
 * Also used when the document exists but the caller has no access to it, so
 * that a guessed URL does not reveal which documents exist.
 */
export const notFound = () =>
  new AppError(404, "not_found", "This document doesn't exist, or you don't have access to it.");

export const forbidden = (message: string) => new AppError(403, "forbidden", message);

export const invalid = (message: string) => new AppError(400, "invalid", message);
