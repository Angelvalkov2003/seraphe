import type { Metadata } from "next";
import Link from "next/link";
import { Card, PageHeader, StatusBadge } from "@/components/admin/ui";
import { ButtonLink } from "@/components/ui/Button";
import { listOrders } from "@/lib/admin/data";
import { env, isConfigured } from "@/lib/env";
import { formatDateTime, formatPrice } from "@/lib/format";

export const metadata: Metadata = { title: "Начало" };

export default async function AdminHome() {
  const orders = await listOrders({}).catch(() => []);
  const fresh = orders.filter((o) => o.status === "new");

  const checks = [
    { label: "База данни (Supabase)", ok: isConfigured.supabase(), hint: "Каталогът и поръчките се пазят тук." },
    { label: "Снимки (Cloudinary)", ok: isConfigured.cloudinary(), hint: "Нужно за качване на нови снимки." },
    { label: "Имейли (Resend)", ok: isConfigured.resend() && Boolean(env.ordersEmail), hint: "Известие за всяка поръчка." },
    {
      label: `Еконт (${env.econtEnv === "production" ? "продукция" : "demo"})`,
      ok: isConfigured.econt(),
      hint: env.econtEnv === "production" ? "Истински товарителници." : "Тестова среда: товарителниците не са истински.",
    },
  ];

  return (
    <>
      <PageHeader title="Добър ден" description="Кратък преглед на магазина." />
      <div className="grid gap-6 xl:grid-cols-3">
        <Card title="Нови поръчки" className="xl:col-span-2">
          {fresh.length === 0 ? (
            <p className="text-ink-soft">Няма нови поръчки.</p>
          ) : (
            <ul className="divide-y divide-line">
              {fresh.slice(0, 8).map((o) => (
                <li key={o.id}>
                  <Link href={`/admin/porachki/${o.id}`} className="flex flex-wrap items-center justify-between gap-3 py-3 hover:text-plum-800">
                    <span>
                      <span className="font-medium tabular-nums">{o.order_number}</span>
                      <span className="text-ink-soft"> · {o.customer_name}</span>
                    </span>
                    <span className="flex items-center gap-3 text-sm">
                      <span className="text-ink-soft">{formatDateTime(o.created_at)}</span>
                      <span className="tabular-nums">{formatPrice(o.total_eur)}</span>
                      <StatusBadge status={o.status} />
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
          <ButtonLink href="/admin/porachki" variant="ghost" className="mt-4">
            Всички поръчки
          </ButtonLink>
        </Card>
        <Card title="Връзки">
          <ul className="space-y-4">
            {checks.map((c) => (
              <li key={c.label} className="flex gap-3">
                <span
                  aria-hidden="true"
                  className={`mt-1.5 size-2.5 shrink-0 rounded-full ${c.ok ? "bg-success" : "bg-gold-500"}`}
                />
                <span>
                  <span className="block text-[0.9375rem]">
                    {c.label}: <span className={c.ok ? "text-success" : "text-gold-600"}>{c.ok ? "свързано" : "не е настроено"}</span>
                  </span>
                  <span className="block text-[0.8125rem] text-ink-soft">{c.hint}</span>
                </span>
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </>
  );
}
