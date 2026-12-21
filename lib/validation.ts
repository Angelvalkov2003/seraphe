import { z } from "zod";

/** Bulgarian mobile or landline, with or without +359 / 00359; normalised to +359XXXXXXXXX. */
export const bgPhone = z
  .string()
  .trim()
  .transform((v) => v.replace(/[\s\-().]/g, ""))
  .refine((v) => /^(?:\+359|00359|0)\d{8,9}$/.test(v), "Въведи валиден български телефон, напр. 0888 123 456.")
  .transform((v) => v.replace(/^(?:00359|0)/, "+359"));

export const optionalEmail = z
  .string()
  .trim()
  .max(120)
  .refine((v) => v === "" || z.email().safeParse(v).success, "Въведи валиден имейл адрес.");

/** Field errors keyed by input name, first message only: the shape forms render. */
export type FieldErrors = Partial<Record<string, string>>;

export function fieldErrors(error: z.ZodError): FieldErrors {
  const out: FieldErrors = {};
  for (const issue of error.issues) {
    const key = issue.path.join(".");
    out[key] ??= issue.message;
  }
  return out;
}
