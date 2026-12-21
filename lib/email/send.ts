import "server-only";

import { Resend } from "resend";
import { env, isConfigured } from "@/lib/env";

/**
 * Resend without a verified domain may only deliver to the account's own address,
 * so every message goes to ORDERS_EMAIL / CONTACT_EMAIL. Customers never get e-mail (TASK.md §11).
 */
export type EmailResult = { ok: true } | { ok: false; reason: string };

export async function sendInternalEmail(input: {
  to: string | undefined;
  subject: string;
  html: string;
  text: string;
  replyTo?: string;
}): Promise<EmailResult> {
  if (!isConfigured.resend() || !input.to) {
    console.warn(`[email] not sent (Resend or recipient not configured): ${input.subject}`);
    return { ok: false, reason: "not-configured" };
  }
  const resend = new Resend(env.resendApiKey);
  const { error } = await resend.emails.send({
    from: env.resendFrom,
    to: input.to,
    subject: input.subject,
    html: input.html,
    text: input.text,
    replyTo: input.replyTo,
  });
  if (error) {
    console.error("[email] Resend error", error);
    return { ok: false, reason: error.message };
  }
  return { ok: true };
}

const ESCAPES: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };

export function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (ch) => ESCAPES[ch]!);
}

/** A plain, robust e-mail layout (tables + inline styles, as mail clients require). */
export function emailLayout(title: string, rows: [string, string][], footer = ""): string {
  const body = rows
    .map(
      ([label, value]) =>
        `<tr><td style="padding:8px 16px 8px 0;color:#6e6270;font-size:13px;vertical-align:top;white-space:nowrap">${escapeHtml(label)}</td>` +
        `<td style="padding:8px 0;color:#2a1f2b;font-size:14px">${value}</td></tr>`,
    )
    .join("");
  return `<!doctype html><html lang="bg"><body style="margin:0;background:#fbf7f1;font-family:Arial,sans-serif">
<table role="presentation" width="100%" style="padding:32px 16px"><tr><td align="center">
<table role="presentation" width="600" style="max-width:600px;background:#ffffff;border-top:3px solid #402742">
<tr><td style="padding:28px 32px 8px"><p style="margin:0;color:#9b713d;font-size:11px;letter-spacing:2px;text-transform:uppercase">Seraphè</p>
<h1 style="margin:8px 0 0;color:#402742;font-family:Georgia,serif;font-weight:normal;font-size:24px">${escapeHtml(title)}</h1></td></tr>
<tr><td style="padding:16px 32px 28px"><table role="presentation" width="100%">${body}</table>${footer}</td></tr>
</table></td></tr></table></body></html>`;
}
