import "server-only";

import { unstable_cache } from "next/cache";
import { cache } from "react";
import { z } from "zod";
import { isConfigured } from "@/lib/env";
import { SITE } from "@/lib/site";
import { supabaseAdmin } from "@/lib/supabase/server";

export const SETTINGS_TAG = "settings";

export const settingsSchema = z.object({
  free_shipping_threshold_eur: z.coerce.number().min(0).max(10_000),
  announcement: z.string().max(160),
  contact_phone: z.string().max(40),
  contact_email: z.string().max(120),
  parcel_weight_kg: z.coerce.number().min(0.01).max(30),
  econt_sender: z.object({
    name: z.string().max(120),
    phone: z.string().max(40),
    officeCode: z.string().max(20),
    /** Econt requires an authorised person when the sender is a company. */
    agent: z.string().max(120).default(""),
  }),
});

export type Settings = z.infer<typeof settingsSchema>;

export const DEFAULT_SETTINGS: Settings = {
  free_shipping_threshold_eur: 80,
  announcement: "",
  contact_phone: SITE.phone,
  contact_email: SITE.email,
  parcel_weight_kg: 0.2,
  econt_sender: { name: "", phone: "", officeCode: "", agent: "" },
};

const loadSettings = unstable_cache(
  async (): Promise<Settings> => {
    if (!isConfigured.supabase()) return DEFAULT_SETTINGS;
    const { data, error } = await supabaseAdmin().from("settings").select("key, value");
    if (error) throw error;
    const stored = Object.fromEntries((data ?? []).map((row) => [row.key, row.value]));
    const parsed = settingsSchema.safeParse({ ...DEFAULT_SETTINGS, ...stored });
    return parsed.success ? parsed.data : DEFAULT_SETTINGS;
  },
  [SETTINGS_TAG],
  { tags: [SETTINGS_TAG], revalidate: 3600 },
);

export const getSettings = cache(loadSettings);
