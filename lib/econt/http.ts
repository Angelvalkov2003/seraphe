import "server-only";

import { EcontError } from "./client";

export function econtErrorResponse(error: unknown): Response {
  if (error instanceof EcontError) {
    const status = error.kind === "not-configured" ? 503 : error.kind === "unavailable" ? 502 : 400;
    return Response.json({ error: error.message, kind: error.kind }, { status });
  }
  console.error("[econt]", error);
  return Response.json({ error: "Неочаквана грешка." }, { status: 500 });
}
