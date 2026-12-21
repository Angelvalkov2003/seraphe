import "server-only";

import { env, isConfigured } from "@/lib/env";

const BASE_URL = {
  demo: "https://demo.econt.com/ee/services/",
  production: "https://ee.econt.com/services/",
} as const;

export class EcontError extends Error {
  constructor(
    message: string,
    readonly kind: "not-configured" | "unavailable" | "rejected",
  ) {
    super(message);
    this.name = "EcontError";
  }
}

interface EcontErrorBody {
  type?: string;
  message?: string;
  innerErrors?: EcontErrorBody[];
}

/** Econt nests the useful message several levels deep; collect the human-readable parts. */
function describe(error: EcontErrorBody): string {
  const parts: string[] = [];
  const walk = (e: EcontErrorBody) => {
    const text = e.message?.trim().replace(/:$/, "");
    if (text) parts.push(text);
    e.innerErrors?.forEach(walk);
  };
  walk(error);
  return parts.join(": ") || "Еконт отказа заявката.";
}

/**
 * Calls an Econt JSON service. Credentials stay on the server; every caller is a
 * Route Handler, Server Action or Server Component.
 */
export async function econt<T>(service: string, body: unknown, timeoutMs = 10_000): Promise<T> {
  if (!isConfigured.econt()) throw new EcontError("Еконт не е конфигуриран.", "not-configured");

  let response: Response;
  try {
    response = await fetch(`${BASE_URL[env.econtEnv]}${service}.json`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Basic ${Buffer.from(`${env.econtUsername}:${env.econtPassword}`).toString("base64")}`,
      },
      body: JSON.stringify(body),
      cache: "no-store",
      signal: AbortSignal.timeout(timeoutMs),
    });
  } catch {
    throw new EcontError("Еконт не отговаря в момента.", "unavailable");
  }

  const text = await response.text();
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    throw new EcontError("Неочакван отговор от Еконт.", "unavailable");
  }

  if (!response.ok || (json && typeof json === "object" && "type" in json && !("label" in json))) {
    if (response.status >= 500 && !(json && typeof json === "object" && "innerErrors" in json)) {
      throw new EcontError("Еконт не отговаря в момента.", "unavailable");
    }
    throw new EcontError(describe(json as EcontErrorBody), "rejected");
  }
  return json as T;
}
