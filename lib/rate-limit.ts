import "server-only";

import { isConfigured } from "@/lib/env";
import { supabaseAdmin } from "@/lib/supabase/server";

/**
 * Fixed-window rate limit. Backed by Postgres (works across serverless instances);
 * falls back to process memory when Supabase is not configured (local development).
 */
// Kept on globalThis so dev hot reloads (and separate route bundles) share one counter.
const store = globalThis as typeof globalThis & { __seraphRateLimit?: Map<string, { start: number; count: number }> };
const memory = (store.__seraphRateLimit ??= new Map());

export async function rateLimit(key: string, limit: number, windowSeconds: number): Promise<boolean> {
  if (isConfigured.supabase()) {
    const { data, error } = await supabaseAdmin().rpc("hit_rate_limit", {
      p_key: key,
      p_limit: limit,
      p_window_seconds: windowSeconds,
    });
    if (error) throw error;
    return data === true;
  }

  const now = Date.now();
  const entry = memory.get(key);
  if (!entry || now - entry.start > windowSeconds * 1000) {
    memory.set(key, { start: now, count: 1 });
    return true;
  }
  entry.count += 1;
  return entry.count <= limit;
}
