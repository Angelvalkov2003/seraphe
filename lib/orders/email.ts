import "server-only";

import type { DeliveryInput } from "@/lib/checkout/schema";
import type { Quote } from "@/lib/checkout/pricing";
import { emailLayout, escapeHtml, sendInternalEmail } from "@/lib/email/send";
import { env } from "@/lib/env";
import { formatPrice } from "@/lib/format";
import { siteUrl } from "@/lib/site";
import { DELIVERY_LABEL } from "./types";

export function deliveryText(delivery: DeliveryInput): string {
  if (delivery.type === "address") {
    return [`${delivery.postCode} ${delivery.cityName}`.trim(), delivery.street, delivery.num, delivery.other].filter(Boolean).join(", ");
  }
  return `${delivery.cityName}, ${delivery.officeName}${delivery.officeCode ? ` (код ${delivery.officeCode})` : ""}`;
}

export async function sendNewOrderEmail(input: {
  orderId: string;
  orderNumber: string;
  customer: { name: string; phone: string; email: string };
  note: string;
  delivery: DeliveryInput;
  quote: Quote;
}) {
  const { quote: q } = input;
  const items = q.lines
    .map((l) => {
      const details = [...Object.entries(l.options).map(([k, v]) => `${k}: ${v}`), l.customText && `Персонализация: ${l.customText}`]
        .filter(Boolean)
        .join("; ");
      return `${escapeHtml(l.name)} × ${l.qty} — ${formatPrice(l.unitPriceEur * l.qty)}${details ? `<br><span style="color:#6e6270;font-size:12px">${escapeHtml(details)}</span>` : ""}`;
    })
    .join("<br><br>");
  const shipping = q.shippingEur === null ? "по тарифа на Еконт" : q.shippingEur === 0 ? "безплатна" : formatPrice(q.shippingEur);
  const adminUrl = siteUrl(`/admin/porachki/${input.orderId}`);

  return sendInternalEmail({
    to: env.ordersEmail,
    subject: `Нова поръчка ${input.orderNumber} — ${formatPrice(q.totalEur)}`,
    replyTo: input.customer.email || undefined,
    text: [
      `Поръчка ${input.orderNumber}`,
      `Клиент: ${input.customer.name}, ${input.customer.phone}${input.customer.email ? `, ${input.customer.email}` : ""}`,
      `${DELIVERY_LABEL[input.delivery.type]}: ${deliveryText(input.delivery)}`,
      ...q.lines.map((l) => `- ${l.name} × ${l.qty}: ${formatPrice(l.unitPriceEur * l.qty)} ${Object.values(l.options).join(", ")} ${l.customText}`),
      `Доставка: ${shipping}`,
      `Общо (наложен платеж): ${formatPrice(q.totalEur)}`,
      input.note && `Бележка: ${input.note}`,
      adminUrl,
    ]
      .filter(Boolean)
      .join("\n"),
    html: emailLayout(
      `Нова поръчка ${input.orderNumber}`,
      [
        ["Клиент", escapeHtml(input.customer.name)],
        ["Телефон", `<a href="tel:${escapeHtml(input.customer.phone)}">${escapeHtml(input.customer.phone)}</a>`],
        ...(input.customer.email ? ([["Имейл", escapeHtml(input.customer.email)]] as [string, string][]) : []),
        [DELIVERY_LABEL[input.delivery.type], escapeHtml(deliveryText(input.delivery))],
        ["Бижута", items],
        ["Междинна сума", formatPrice(q.subtotalEur)],
        ["Доставка", shipping],
        ["За плащане", `<strong>${formatPrice(q.totalEur)}</strong> (наложен платеж)`],
        ...(input.note ? ([["Бележка", escapeHtml(input.note).replace(/\n/g, "<br>")]] as [string, string][]) : []),
      ],
      `<p style="margin:24px 0 0"><a href="${adminUrl}" style="display:inline-block;background:#402742;color:#fbf7f1;padding:12px 20px;text-decoration:none;font-size:12px;letter-spacing:2px;text-transform:uppercase">Към поръчката</a></p>`,
    ),
  });
}
