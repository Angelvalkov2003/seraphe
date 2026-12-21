import "server-only";

import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { env, isConfigured } from "@/lib/env";

export const ADMIN_COOKIE = "seraphe_admin";
export const SESSION_MAX_AGE = 60 * 60 * 24 * 30;

const sha256 = (value: string) => createHash("sha256").update(value).digest();

function sign(payload: string): string {
  return createHmac("sha256", env.adminSessionSecret ?? "").update(payload).digest("base64url");
}

/**
 * `v1.<expires>.<signature>`. The password's hash is part of the signed payload, so changing
 * ADMIN_PASSWORD (or the secret) logs every device out.
 */
function payloadFor(expires: number): string {
  return `v1.${expires}.${sha256(env.adminPassword ?? "").toString("base64url")}`;
}

export function createSessionToken(now = Date.now()): string {
  const expires = Math.floor(now / 1000) + SESSION_MAX_AGE;
  return `v1.${expires}.${sign(payloadFor(expires))}`;
}

export function verifySessionToken(token: string | undefined, now = Date.now()): boolean {
  if (!token || !isConfigured.admin()) return false;
  const [version, expiresRaw, signature] = token.split(".");
  const expires = Number(expiresRaw);
  if (version !== "v1" || !Number.isInteger(expires) || !signature) return false;
  if (expires * 1000 <= now) return false;
  const expected = Buffer.from(sign(payloadFor(expires)));
  const given = Buffer.from(signature);
  return expected.length === given.length && timingSafeEqual(expected, given);
}

/** Constant-time: both sides are hashed to equal length before comparing. */
export function passwordMatches(input: string): boolean {
  if (!isConfigured.admin()) return false;
  return timingSafeEqual(sha256(input), sha256(env.adminPassword ?? ""));
}

export async function isAdmin(): Promise<boolean> {
  return verifySessionToken((await cookies()).get(ADMIN_COOKIE)?.value);
}

/** For admin pages: no session → the login screen. */
export async function requireAdmin(): Promise<void> {
  if (!(await isAdmin())) redirect("/admin/vhod");
}

/** For admin Server Actions and Route Handlers: they are public endpoints and must check on their own. */
export async function assertAdmin(): Promise<void> {
  if (!(await isAdmin())) throw new Error("Unauthorized");
}
