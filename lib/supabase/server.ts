import "server-only";

import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { env, isConfigured } from "@/lib/env";

let client: SupabaseClient | null = null;

/**
 * Service-role client. Bypasses RLS, so it must never reach the browser:
 * this module is `server-only` and every caller is a Server Component, Action or Route Handler.
 */
export function supabaseAdmin(): SupabaseClient {
  if (!isConfigured.supabase()) {
    throw new Error("Supabase не е конфигуриран (NEXT_PUBLIC_SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY).");
  }
  client ??= createClient(env.supabaseUrl!, env.supabaseServiceRoleKey!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  return client;
}
