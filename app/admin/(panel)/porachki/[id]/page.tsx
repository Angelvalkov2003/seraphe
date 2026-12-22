import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { OrderStatusForm, WaybillPanel } from "@/components/admin/OrderActions";
import { Card, PageHeader, StatusBadge } from "@/components/admin/ui";
import { getOrder } from "@/lib/admin/data";
import { senderGaps, trackingUrl } from "@/lib/econt/shipping";
import { env, isConfigured } from "@/lib/env";
import { formatDateTime, formatPrice } from "@/lib/format";
import { getSettings } from "@/lib/settings";
import { DELIVERY_LABEL, ORDER_STATUS_LABEL, type OrderStatus } from "@/lib/orders/types";

export const metadata: Metadata = { title: "Поръчка" };

export default async function OrderPage({ params }: PageProps<"/admin/porachki/[id]">) {
  const { id } = await params;
  const found = await getOrder(id);
  if (!found) notFound();
  const { order, items, history } = found;
  const { econt_sender: sender } = await getSettings();

  const destination =
    order.delivery_type === "address"
      ? [order.econt_post_code, order.econt_city_name, order.address_json?.street, order.address_json?.num, order.address_json?.other]
          .filter(Boolean)
          .join(", ")
      : `${order.econt_city_name ?? ""}, ${order.econt_office_name ?? ""}${order.econt_office_code ? ` (код ${order.econt_office_code})` : " (въведен ръчно)"}`;

  return (
    <>
      <Link href="/admin/porachki" className="nav-label inline-flex min-h-11 items-center text-ink-soft hover:text-plum-800">
        ← Поръчки
      </Link>
      <PageHeader
        title={`Поръчка ${order.order_number}`}
        description={formatDateTime(order.created_at)}
        actions={<StatusBadge status={order.status} />}
      />

      <div className="grid gap-6 xl:grid-cols-3">
        <div className="space-y-6 xl:col-span-2">
          <Card title="Бижута">
            <ul className="divide-y divide-line">
              {items.map((item) => (
                <li key={item.id} className="flex justify-between gap-4 py-3">
                  <div>
                    <Link href={`/produkt/${item.product_slug}`} target="_blank" className="font-serif text-lg text-plum-800 hover:text-gold-600">
                      {item.product_name}
                    </Link>
                    <span className="text-ink-soft"> × {item.qty}</span>
                    {Object.entries(item.options).map(([k, v]) => (
                      <p key={k} className="text-[0.8125rem] text-ink-soft">
                        {k}: {v}
                      </p>
                    ))}
                    {item.custom_text && (
                      <p className="mt-1 text-[0.875rem] text-plum-800">Персонализация: „{item.custom_text}“</p>
                    )}
                  </div>
                  <span className="shrink-0 tabular-nums">{formatPrice(item.unit_price_eur * item.qty)}</span>
                </li>
              ))}
            </ul>
            <dl className="mt-3 space-y-1.5 border-t border-line pt-3 text-[0.9375rem]">
              <div className="flex justify-between">
                <dt className="text-ink-soft">Бижута</dt>
                <dd className="tabular-nums">{formatPrice(order.subtotal_eur)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-ink-soft">Доставка</dt>
                <dd className="tabular-nums">
                  {order.shipping_eur === null ? "по тарифа на Еконт" : order.shipping_eur === 0 ? "безплатна (плаща магазинът)" : formatPrice(order.shipping_eur)}
                </dd>
              </div>
              <div className="flex justify-between pt-1 font-medium">
                <dt>Общо (наложен платеж)</dt>
                <dd className="tabular-nums">{formatPrice(order.total_eur)}</dd>
              </div>
            </dl>
          </Card>

          <Card title="Клиентка и доставка">
            <dl className="grid gap-4 text-[0.9375rem] sm:grid-cols-2">
              <div>
                <dt className="text-[0.8125rem] text-ink-soft">Име</dt>
                <dd>{order.customer_name}</dd>
              </div>
              <div>
                <dt className="text-[0.8125rem] text-ink-soft">Телефон</dt>
                <dd>
                  <a href={`tel:${order.phone}`} className="text-plum-800 underline underline-offset-4">
                    {order.phone}
                  </a>
                </dd>
              </div>
              <div>
                <dt className="text-[0.8125rem] text-ink-soft">Имейл</dt>
                <dd>{order.email ? <a href={`mailto:${order.email}`} className="text-plum-800 underline underline-offset-4">{order.email}</a> : "—"}</dd>
              </div>
              <div>
                <dt className="text-[0.8125rem] text-ink-soft">{DELIVERY_LABEL[order.delivery_type]}</dt>
                <dd>{destination}</dd>
              </div>
              {order.note && (
                <div className="sm:col-span-2">
                  <dt className="text-[0.8125rem] text-ink-soft">Бележка</dt>
                  <dd className="whitespace-pre-line">{order.note}</dd>
                </div>
              )}
            </dl>
          </Card>
        </div>

        <div className="space-y-6">
          <Card title={`Еконт · ${env.econtEnv === "production" ? "продукция" : "demo"}`}>
            <WaybillPanel
              orderId={order.id}
              shipmentNumber={order.econt_shipment_number}
              labelUrl={order.econt_label_url}
              trackingUrl={order.econt_shipment_number ? trackingUrl(order.econt_shipment_number) : null}
              econtEnabled={isConfigured.econt()}
              senderGaps={senderGaps(sender)}
            />
          </Card>
          <Card title="Статус">
            <OrderStatusForm orderId={order.id} status={order.status} />
            <ol className="mt-6 space-y-3 border-t border-line pt-4">
              {history.map((h) => (
                <li key={h.id} className="text-[0.875rem]">
                  <span className="font-medium">{ORDER_STATUS_LABEL[h.status as OrderStatus] ?? h.status}</span>
                  <span className="text-ink-soft"> · {formatDateTime(h.created_at)}</span>
                  {h.note && <p className="text-ink-soft">{h.note}</p>}
                </li>
              ))}
            </ol>
          </Card>
        </div>
      </div>
    </>
  );
}
