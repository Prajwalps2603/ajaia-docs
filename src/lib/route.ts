import { NextResponse } from "next/server";
import { z } from "zod";
import { AppError } from "./errors";

/** Runs a route handler and turns anything it throws into a JSON response. */
export async function route(handler: () => Promise<unknown>): Promise<Response> {
  try {
    const result = await handler();
    if (result instanceof Response) return result;
    return NextResponse.json(result ?? { ok: true });
  } catch (error) {
    if (error instanceof AppError) {
      return NextResponse.json(
        { error: error.message, code: error.code, ...error.details },
        { status: error.status },
      );
    }
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: error.issues[0]?.message ?? "Invalid request.", code: "invalid" },
        { status: 400 },
      );
    }
    console.error(error);
    return NextResponse.json(
      { error: "Something went wrong. Please try again.", code: "internal" },
      { status: 500 },
    );
  }
}

export async function readJson<T extends z.ZodType>(request: Request, schema: T): Promise<z.infer<T>> {
  const body = await request.json().catch(() => {
    throw new AppError(400, "invalid", "The request body must be JSON.");
  });
  return schema.parse(body);
}
