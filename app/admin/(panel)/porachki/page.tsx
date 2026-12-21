import type { Metadata } from "next";
import Link from "next/link";
import { Notice, PageHeader, Select, StatusBadge, Td, Th } from "@/components/admin/ui";
import { TextField } from "@/components/forms/Field";
import { Button } from "@/components/ui/Button";
import { listOrders } from "@/lib/admin/data";
import { isConfigured } from "@/lib/env";
import { formatDateTime, formatPrice } from "@/lib/format";
import { DELIVERY_LABEL, ORDER_STATUS_LABEL, ORDER_STATUSES } from "@/lib/orders/types";

export const metadata: Metadata = { title: "Поръчки" };

export default async function OrdersPage({ searchParams }: PageProps<"/admin/porachki">) {
  const params = await searchParams;
  const status = typeof params.status === "string" && (ORDER_STATUSES as readonly string[]).includes(params.status) ? params.status : "";
  const q = typeof params.q === "string" ? params.q.slice(0, 60) : "";
  const orders = await listOrders({ status: status || undefined, q: q || undefined });

  return (
    <>
      <PageHeader title="Поръчки" description="Всички поръчки с наложен платеж, най-новите първи." />
      {!isConfigured.supabase() && <Notice tone="warning">Базата данни не е свързана, затова няма поръчки за показване.</Notice>}

      <form className="mb-6 grid gap-4 sm:grid-cols-[1fr_14rem_auto] sm:items-end">
        <TextField id="q" name="q" label="Търсене" placeholder="Номер, име или телефон" defaultValue={q} />
        <div>
          <label htmlFor="status" className="nav-label block text-ink">
            Статус
          </label>
          <Select id="status" name="status" defaultValue={status} className="mt-2.5">
            <option value="">Всички</option>
            {ORDER_STATUSES.map((s) => (
              <option key={s} value={s}>
                {ORDER_STATUS_LABEL[s]}
              </option>
            ))}
          </Select>
        </div>
        <Button type="submit" variant="secondary">
          Покажи
        </Button>
      </form>

      {orders.length === 0 ? (
        <p className="border border-dashed border-line px-6 py-12 text-center text-ink-soft">
          {q || status ? "Няма поръчки по тези критерии." : "Все още няма поръчки."}
        </p>
      ) : (
        <div className="overflow-x-auto border border-line">
          <table className="w-full min-w-[46rem] text-[0.9375rem]">
            <thead className="border-b border-line bg-cream-50">
              <tr>
                <Th>Номер</Th>
                <Th>Дата</Th>
                <Th>Клиентка</Th>
                <Th>Телефон</Th>
                <Th>Доставка</Th>
                <Th className="text-right">Сума</Th>
                <Th>Статус</Th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {orders.map((o) => (
                <tr key={o.id} className="hover:bg-cream-50">
                  <Td>
                    <Link href={`/admin/porachki/${o.id}`} className="font-medium text-plum-800 tabular-nums underline-offset-4 hover:underline">
                      {o.order_number}
                    </Link>
                  </Td>
                  <Td className="whitespace-nowrap text-ink-soft">{formatDateTime(o.created_at)}</Td>
                  <Td>{o.customer_name}</Td>
                  <Td className="whitespace-nowrap tabular-nums">
                    <a href={`tel:${o.phone}`} className="hover:text-plum-800">
                      {o.phone}
                    </a>
                  </Td>
                  <Td className="text-ink-soft">{DELIVERY_LABEL[o.delivery_type]}</Td>
                  <Td className="text-right tabular-nums">{formatPrice(o.total_eur)}</Td>
                  <Td>
                    <StatusBadge status={o.status} />
                  </Td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
