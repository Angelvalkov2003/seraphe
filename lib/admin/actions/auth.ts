"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { isConfigured } from "@/lib/env";
import { rateLimit } from "@/lib/rate-limit";
import { clientFingerprint } from "@/lib/request";
import { ADMIN_COOKIE, createSessionToken, passwordMatches, SESSION_MAX_AGE } from "../session";

export type LoginState = { error: string | null };

export async function login(_prev: LoginState, formData: FormData): Promise<LoginState> {
  if (!isConfigured.admin()) {
    return { error: "Админът не е настроен: липсват ADMIN_PASSWORD или ADMIN_SESSION_SECRET (поне 32 знака)." };
  }
  // 5 attempts per 15 minutes per IP, successful ones included.
  if (!(await rateLimit(`admin-login:${await clientFingerprint()}`, 5, 15 * 60))) {
    return { error: "Твърде много опити. Опитай отново след 15 минути." };
  }
  const password = String(formData.get("password") ?? "");
  if (!passwordMatches(password)) return { error: "Грешна парола." };

  (await cookies()).set(ADMIN_COOKIE, createSessionToken(), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_MAX_AGE,
  });
  redirect("/admin");
}

export async function logout(): Promise<void> {
  (await cookies()).delete(ADMIN_COOKIE);
  redirect("/admin/vhod");
}
