"use server";

import { quote, type PricedLine } from "@/lib/checkout/pricing";
import { orderSchema } from "@/lib/checkout/schema";
import { isConfigured } from "@/lib/env";
import { sendNewOrderEmail } from "@/lib/orders/email";
import { rateLimit } from "@/lib/rate-limit";
import { clientFingerprint } from "@/lib/request";
import { supabaseAdmin } from "@/lib/supabase/server";
import { fieldErrors, type FieldErrors } from "@/lib/validation";
import { revalidateTag } from "next/cache";
import { CATALOG_TAG } from "@/lib/catalog";

export interface OrderSummary {
  orderNumber: string;
  lines: Pick<PricedLine, "name" | "qty" | "unitPriceEur" | "options" | "customText">[];
  subtotalEur: number;
  shippingEur: number | null;
  totalEur: number;
  deliveryLabel: string;
}

export type PlaceOrderResult =
  | { ok: true; summary: OrderSummary }
  | { ok: false; message: string; errors?: FieldErrors; repriced?: boolean };

const STOCK_ERRORS = ["OUT_OF_STOCK", "PRODUCT_UNAVAILABLE", "PRICE_CHANGED"];

export async function placeOrder(input: unknown, honeypot: string): Promise<PlaceOrderResult> {
  if (honeypot) {
    console.warn("[order] refused: honeypot filled");
    return { ok: false, message: "Поръчката не беше изпратена. Презареди страницата и опитай отново или ни се обади." };
  }

  const parsed = orderSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, message: "Провери отбелязаните полета.", errors: fieldErrors(parsed.error) };
  }
  const order = parsed.data;

  if (!(await rateLimit(`order:${await clientFingerprint()}`, 5, 3600))) {
    return { ok: false, message: "Направени са твърде много поръчки за кратко време. Обади ни се, ако е спешно." };
  }

  if (!isConfigured.supabase()) {
    return {
      ok: false,
      message: "Онлайн поръчките временно не се приемат. Моля, поръчай на +359 896 680 066 или info@seraphe.bg.",
    };
  }

  // Re-price from the database: the browser's prices and availability are only hints.
  const priced = await quote(order.items, order.delivery);
  if (priced.problems.length > 0 || priced.lines.length !== order.items.length) {
    return {
      ok: false,
      repriced: true,
      message: "Някои бижута вече не са налични или са променени. Прегледай количката и опитай отново.",
    };
  }

  if (priced.officeProblem) {
    return { ok: false, message: priced.officeProblem, errors: { "delivery.officeName": priced.officeProblem } };
  }

  const delivery = order.delivery;
  const { data, error } = await supabaseAdmin()
    .rpc("place_order", {
      payload: {
        customer_name: order.name,
        phone: order.phone,
        email: order.email,
        note: order.note,
        delivery_type: delivery.type,
        econt_city_id: delivery.cityId,
        econt_city_name: delivery.cityName,
        econt_post_code: delivery.postCode,
        econt_office_code: delivery.type === "address" ? null : delivery.officeCode,
        econt_office_name: delivery.type === "address" ? null : delivery.officeName,
        address_json:
          delivery.type === "address" ? { street: delivery.street, num: delivery.num, other: delivery.other } : null,
        subtotal_eur: priced.subtotalEur,
        shipping_eur: priced.shippingEur,
        total_eur: priced.totalEur,
        items: priced.lines.map((l) => ({
          product_id: l.productId,
          product_name: l.name,
          product_slug: l.slug,
          options: l.options,
          custom_text: l.customText,
          unit_price_eur: l.unitPriceEur,
          qty: l.qty,
        })),
      },
    })
    .single<{ order_id: string; order_number: string }>();

  if (error) {
    if (STOCK_ERRORS.some((code) => error.message.includes(code))) {
      return { ok: false, repriced: true, message: "Някое от бижутата току-що беше изчерпано. Прегледай количката." };
    }
    console.error("[order] place_order failed", error);
    return { ok: false, message: "Поръчката не можа да бъде записана. Опитай отново или ни се обади." };
  }

  // Stock may have changed: refresh the catalogue. The e-mail must not block or fail the order.
  revalidateTag(CATALOG_TAG, { expire: 0 });
  await sendNewOrderEmail({
    orderId: data.order_id,
    orderNumber: data.order_number,
    customer: { name: order.name, phone: order.phone, email: order.email },
    note: order.note,
    delivery,
    quote: priced,
  }).catch((e: unknown) => console.error("[order] e-mail failed", e));

  return {
    ok: true,
    summary: {
      orderNumber: data.order_number,
      lines: priced.lines.map(({ name, qty, unitPriceEur, options, customText }) => ({ name, qty, unitPriceEur, options, customText })),
      subtotalEur: priced.subtotalEur,
      shippingEur: priced.shippingEur,
      totalEur: priced.totalEur,
      deliveryLabel:
        delivery.type === "address"
          ? `${delivery.cityName}, ${delivery.street} ${delivery.num}`.trim()
          : `${delivery.cityName}, ${delivery.officeName}`,
    },
  };
}
