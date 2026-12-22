"use client";

import { useActionState, useEffect } from "react";
import { TextField } from "@/components/forms/Field";
import { Button } from "@/components/ui/Button";
import { saveSettings } from "@/lib/admin/actions/settings";
import { IDLE } from "@/lib/admin/result";
import type { Settings } from "@/lib/settings";
import { ActionMessage } from "./OrderActions";
import { Card } from "./ui";

export function SettingsForm({ settings, readOnly }: { settings: Settings; readOnly: boolean }) {
  const [state, action, pending] = useActionState(saveSettings, IDLE);
  const errors = state.status === "error" ? (state.errors ?? {}) : {};
  const s = settings.econt_sender;

  // A link such as /admin/nastroyki#sender_agent puts the cursor in the field that is missing.
  useEffect(() => {
    const field = document.getElementById(window.location.hash.slice(1));
    if (!(field instanceof HTMLInputElement)) return;
    field.focus({ preventScroll: true });
    field.scrollIntoView({ block: "center", behavior: "instant" });
  }, []);

  return (
    <form action={action} className="max-w-3xl space-y-6">
      <Card title="Магазин">
        <div className="space-y-6">
          <TextField
            id="announcement"
            name="announcement"
            label="Банер с обява"
            hint="Показва се над менюто. Празно = без банер. Напр. „Коледни поръчки до 18.12“."
            maxLength={160}
            defaultValue={settings.announcement}
            error={errors.announcement}
          />
          <TextField
            id="free_shipping_threshold_eur"
            name="free_shipping_threshold_eur"
            label="Безплатна доставка над, €"
            hint="0 = без безплатна доставка. При безплатна доставка магазинът плаща цялата такса, вкл. за наложения платеж."
            inputMode="decimal"
            defaultValue={String(settings.free_shipping_threshold_eur)}
            error={errors.free_shipping_threshold_eur}
          />
        </div>
      </Card>
      <Card title="Контакти във футъра и на страница Контакти">
        <div className="grid gap-6 sm:grid-cols-2">
          <TextField id="contact_phone" name="contact_phone" label="Телефон" defaultValue={settings.contact_phone} error={errors.contact_phone} />
          <TextField id="contact_email" name="contact_email" label="Имейл" type="email" defaultValue={settings.contact_email} error={errors.contact_email} />
        </div>
      </Card>
      <Card title="Подател за Еконт">
        <div className="grid gap-6 sm:grid-cols-2">
          <TextField id="sender_name" name="sender_name" label="Име / фирма" defaultValue={s.name} placeholder="Михайлови Партнърс ООД" />
          <TextField id="sender_agent" name="sender_agent" label="Човек, който предава пратките" hint="Име и фамилия. Еконт го иска, когато подателят е фирма („упълномощено лице“)." defaultValue={s.agent} />
          <TextField id="sender_phone" name="sender_phone" label="Телефон" defaultValue={s.phone} />
          <TextField id="sender_office" name="sender_office" label="Код на офиса за подаване" hint="От сайта на Еконт, напр. 3700 за Видин." defaultValue={s.officeCode} />
          <TextField
            id="parcel_weight_kg"
            name="parcel_weight_kg"
            label="Тегло на пратка, кг"
            inputMode="decimal"
            defaultValue={String(settings.parcel_weight_kg)}
            error={errors.parcel_weight_kg}
          />
        </div>
        <p className="mt-4 text-[0.8125rem] text-ink-soft">Празните полета взимат стойностите от ECONT_SENDER_* в средата.</p>
      </Card>
      <ActionMessage state={state} />
      <Button type="submit" disabled={pending || readOnly}>
        {pending ? "Записване…" : "Запази настройките"}
      </Button>
    </form>
  );
}
