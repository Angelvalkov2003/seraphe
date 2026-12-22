"use client";

import Link from "next/link";
import { useActionState } from "react";
import { FormAlert } from "@/components/forms/Field";
import { Button, buttonClasses } from "@/components/ui/Button";
import { cancelOrderWaybill, createOrderWaybill, updateOrderStatus } from "@/lib/admin/actions/orders";
import { IDLE, type ActionState } from "@/lib/admin/result";
import type { SenderGap } from "@/lib/econt/shipping";
import { ORDER_STATUS_LABEL, ORDER_STATUSES, type OrderStatus } from "@/lib/orders/types";
import { Select } from "./ui";

export function ActionMessage({ state }: { state: ActionState }) {
  if (state.status === "idle") return null;
  return <FormAlert tone={state.status === "success" ? "success" : "error"}>{state.message}</FormAlert>;
}

export function OrderStatusForm({ orderId, status }: { orderId: string; status: OrderStatus }) {
  const [state, action, pending] = useActionState(updateOrderStatus, IDLE);
  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="orderId" value={orderId} />
      <label htmlFor="order-status" className="sr-only">
        Нов статус
      </label>
      <Select id="order-status" name="status" defaultValue={status}>
        {ORDER_STATUSES.map((s) => (
          <option key={s} value={s}>
            {ORDER_STATUS_LABEL[s]}
          </option>
        ))}
      </Select>
      <label htmlFor="order-note" className="sr-only">
        Бележка
      </label>
      <input
        id="order-note"
        name="note"
        placeholder="Бележка (по желание)"
        maxLength={500}
        className="block h-12 w-full border border-line bg-cream-50 px-3 outline-none focus:border-plum-800 focus:bg-white"
      />
      <ActionMessage state={state} />
      <Button type="submit" variant="secondary" className="w-full" disabled={pending}>
        {pending ? "Записване…" : "Смени статуса"}
      </Button>
    </form>
  );
}

export function WaybillPanel({
  orderId,
  shipmentNumber,
  labelUrl,
  trackingUrl,
  econtEnabled,
  senderGaps,
}: {
  orderId: string;
  shipmentNumber: string | null;
  labelUrl: string | null;
  trackingUrl: string | null;
  econtEnabled: boolean;
  senderGaps: SenderGap[];
}) {
  const [created, create, creating] = useActionState(createOrderWaybill, IDLE);
  const [cancelled, cancel, cancelling] = useActionState(cancelOrderWaybill, IDLE);

  if (!shipmentNumber && econtEnabled && senderGaps.length > 0) {
    return (
      <div className="space-y-4">
        <ActionMessage state={cancelled} />
        <div className="border-l-2 border-gold-500 bg-cream-100 px-4 py-4">
          <p className="font-medium text-ink">Преди товарителницата попълни:</p>
          <ul className="mt-3 space-y-3">
            {senderGaps.map((gap) => (
              <li key={gap.field}>
                <span className="block text-[0.9375rem] text-ink">{gap.label}</span>
                <span className="block text-[0.8125rem] text-ink-soft">{gap.help}</span>
              </li>
            ))}
          </ul>
        </div>
        <Link href={`/admin/nastroyki#${senderGaps[0].field}`} className={buttonClasses("primary", "md", "w-full")}>
          Попълни в Настройки
        </Link>
        <p className="text-[0.8125rem] text-ink-soft">Прави се само веднъж. После се върни тук и създай товарителницата.</p>
      </div>
    );
  }

  if (!shipmentNumber) {
    return (
      <form action={create} className="space-y-4">
        <input type="hidden" name="orderId" value={orderId} />
        <p className="text-[0.875rem] text-ink-soft">
          Товарителница с наложен платеж за сумата на бижутата. Статусът става „Изпратена“.
        </p>
        <ActionMessage state={cancelled.status === "success" ? cancelled : created} />
        <Button type="submit" className="w-full" disabled={!econtEnabled || creating}>
          {creating ? "Създаване…" : "Създай товарителница"}
        </Button>
        {!econtEnabled && <p className="text-[0.8125rem] text-ink-soft">Еконт не е настроен.</p>}
      </form>
    );
  }

  return (
    <div className="space-y-4">
      <p>
        <span className="block text-[0.8125rem] text-ink-soft">Номер на товарителницата</span>
        <span className="font-medium tabular-nums">{shipmentNumber}</span>
      </p>
      <div className="flex flex-wrap gap-x-5 gap-y-2 text-[0.9375rem]">
        {labelUrl && (
          <a href={labelUrl} target="_blank" rel="noopener noreferrer" className="text-plum-800 underline underline-offset-4">
            Етикет (PDF)
          </a>
        )}
        {trackingUrl && (
          <a href={trackingUrl} target="_blank" rel="noopener noreferrer" className="text-plum-800 underline underline-offset-4">
            Проследяване
          </a>
        )}
      </div>
      <ActionMessage state={created.status === "success" ? created : cancelled} />
      <form
        action={cancel}
        onSubmit={(e) => {
          if (!confirm(`Да анулирам ли товарителница ${shipmentNumber}?`)) e.preventDefault();
        }}
      >
        <input type="hidden" name="orderId" value={orderId} />
        <Button type="submit" variant="ghost" disabled={cancelling}>
          {cancelling ? "Анулиране…" : "Анулирай товарителницата"}
        </Button>
      </form>
    </div>
  );
}
