export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
  ) {
    super(message);
  }
}

/** Calls the app's own API. Throws ApiError with a message fit to display. */
export async function api<T = unknown>(path: string, init: RequestInit & { json?: unknown } = {}): Promise<T> {
  const { json, ...rest } = init;
  let response: Response;
  try {
    response = await fetch(path, {
      ...rest,
      ...(json !== undefined && {
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(json),
      }),
    });
  } catch {
    throw new ApiError(0, "offline", "Couldn't reach the server. Check your connection.");
  }
  const body = await response.json().catch(() => null);
  if (!response.ok) {
    throw new ApiError(
      response.status,
      body?.code ?? "unknown",
      body?.error ?? "Something went wrong. Please try again.",
    );
  }
  return body as T;
}
