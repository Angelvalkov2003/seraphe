import type { FieldErrors } from "@/lib/validation";

/** The shape every admin form action returns (used with useActionState). */
export type ActionState =
  | { status: "idle" }
  | { status: "success"; message: string }
  | { status: "error"; message: string; errors?: FieldErrors };

export const IDLE: ActionState = { status: "idle" };

export const NO_DATABASE: ActionState = {
  status: "error",
  message: "Базата данни (Supabase) не е свързана: попълни ключовете в .env.local / Vercel.",
};
