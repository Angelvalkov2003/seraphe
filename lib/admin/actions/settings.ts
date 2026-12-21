"use server";

import { isConfigured } from "@/lib/env";
import { settingsSchema } from "@/lib/settings";
import { supabaseAdmin } from "@/lib/supabase/server";
import { fieldErrors } from "@/lib/validation";
import { NO_DATABASE, type ActionState } from "../result";
import { refreshSettings } from "../revalidate";
import { assertAdmin } from "../session";

export async function saveSettings(_prev: ActionState, formData: FormData): Promise<ActionState> {
  await assertAdmin();
  if (!isConfigured.supabase()) return NO_DATABASE;
  const f = (k: string) => String(formData.get(k) ?? "").trim();
  const parsed = settingsSchema.safeParse({
    free_shipping_threshold_eur: f("free_shipping_threshold_eur").replace(",", "."),
    announcement: f("announcement"),
    contact_phone: f("contact_phone"),
    contact_email: f("contact_email"),
    parcel_weight_kg: f("parcel_weight_kg").replace(",", "."),
    econt_sender: { name: f("sender_name"), phone: f("sender_phone"), officeCode: f("sender_office"), agent: f("sender_agent") },
  });
  if (!parsed.success) return { status: "error", message: "Провери полетата.", errors: fieldErrors(parsed.error) };

  const rows = Object.entries(parsed.data).map(([key, value]) => ({ key, value }));
  const { error } = await supabaseAdmin().from("settings").upsert(rows);
  if (error) return { status: "error", message: "Настройките не бяха записани." };
  refreshSettings();
  return { status: "success", message: "Настройките са запазени." };
}
