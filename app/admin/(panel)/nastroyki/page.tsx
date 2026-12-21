import type { Metadata } from "next";
import { SettingsForm } from "@/components/admin/SettingsForm";
import { Notice, PageHeader } from "@/components/admin/ui";
import { isConfigured } from "@/lib/env";
import { getSettings } from "@/lib/settings";

export const metadata: Metadata = { title: "Настройки" };

export default async function SettingsPage() {
  const settings = await getSettings();
  const readOnly = !isConfigured.supabase();
  return (
    <>
      <PageHeader title="Настройки" />
      {readOnly && <Notice tone="warning">Базата не е свързана: показани са стойностите по подразбиране.</Notice>}
      <SettingsForm settings={settings} readOnly={readOnly} />
    </>
  );
}
