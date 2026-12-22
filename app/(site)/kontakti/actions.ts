"use server";

import { z } from "zod";
import { emailLayout, escapeHtml, sendInternalEmail } from "@/lib/email/send";
import { env } from "@/lib/env";
import { HONEYPOT_NAME } from "@/lib/honeypot";
import { rateLimit } from "@/lib/rate-limit";
import { clientFingerprint } from "@/lib/request";
import { fieldErrors, type FieldErrors } from "@/lib/validation";

export interface ContactState {
  status: "idle" | "success" | "error";
  message?: string;
  errors?: FieldErrors;
  values?: Record<string, string>;
}

const schema = z.object({
  name: z.string().trim().min(2, "Въведи името си.").max(80),
  contact: z
    .string()
    .trim()
    .min(5, "Въведи имейл или телефон, за да мога да ти отговоря.")
    .max(120),
  message: z.string().trim().min(10, "Напиши поне няколко думи.").max(3000, "Съобщението е твърде дълго."),
});

export async function sendContactMessage(_prev: ContactState, formData: FormData): Promise<ContactState> {
  const values = {
    name: String(formData.get("name") ?? ""),
    contact: String(formData.get("contact") ?? ""),
    message: String(formData.get("message") ?? ""),
  };

  // Honeypot: real visitors never see or fill this field. Pretend success to bots.
  if (String(formData.get(HONEYPOT_NAME) ?? "") !== "") {
    console.warn("[contact] dropped: honeypot filled");
    return { status: "success" };
  }

  const parsed = schema.safeParse(values);
  if (!parsed.success) {
    return { status: "error", message: "Провери отбелязаните полета.", errors: fieldErrors(parsed.error), values };
  }

  if (!(await rateLimit(`contact:${await clientFingerprint()}`, 5, 3600))) {
    return { status: "error", message: "Изпратени са твърде много съобщения. Опитай отново след малко.", values };
  }

  const { name, contact, message } = parsed.data;
  const result = await sendInternalEmail({
    to: env.contactEmail,
    subject: `Ново съобщение от ${name}`,
    replyTo: contact.includes("@") ? contact : undefined,
    text: `Име: ${name}\nКонтакт: ${contact}\n\n${message}`,
    html: emailLayout("Ново съобщение от сайта", [
      ["Име", escapeHtml(name)],
      ["Контакт", escapeHtml(contact)],
      ["Съобщение", escapeHtml(message).replace(/\n/g, "<br>")],
    ]),
  });

  if (!result.ok) {
    return {
      status: "error",
      message: "Съобщението не можа да бъде изпратено. Моля, пиши ми на info@seraphe.bg или се обади.",
      values,
    };
  }
  return { status: "success" };
}
