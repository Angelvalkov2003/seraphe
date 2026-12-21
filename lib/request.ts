import "server-only";

import { createHash } from "node:crypto";
import { headers } from "next/headers";

/** The caller's IP (first hop set by Vercel / the proxy), hashed so it is never stored raw. */
export async function clientFingerprint(): Promise<string> {
  const h = await headers();
  const ip = h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "unknown";
  return createHash("sha256").update(ip).digest("hex").slice(0, 32);
}
