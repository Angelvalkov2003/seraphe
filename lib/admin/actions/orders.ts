"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import type { DeliveryInput } from "@/lib/checkout/schema";
import { EcontError } from "@/lib/econt/client";
import { createWaybill, deleteWaybill, senderGaps } from "@/lib/econt/shipping";
import { isConfigured } from "@/lib/env";
import { ORDER_STATUSES } from "@/lib/orders/types";
import { getSettings } from "@/lib/settings";
import { supabaseAdmin } from "@/lib/supabase/server";
import { getOrder, type OrderRow } from "../data";
import { NO_DATABASE, type ActionState } from "../result";
import { assertAdmin } from "../session";

const statusSchema = z.object({
  orderId: z.uuid(),
  status: z.enum(ORDER_STATUSES),
  note: z.string().trim().max(500).default(""),
});

export async function updateOrderStatus(_prev: ActionState, formData: FormData): Promise<ActionState> {
  await assertAdmin();
  if (!isConfigured.supabase()) return NO_DATABASE;
  const parsed = statusSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { status: "error", message: "Невалидни данни." };
  const { orderId, status, note } = parsed.data;

  const db = supabaseAdmin();
  const { error } = await db.from("orders").update({ status }).eq("id", orderId);
  if (error) return { status: "error", message: "Статусът не беше записан." };
  await db.from("order_status_history").insert({ order_id: orderId, status, note });

  revalidatePath("/admin", "layout");
  return { status: "success", message: "Статусът е обновен." };
}

function deliveryOf(order: OrderRow): DeliveryInput {
  const base = {
    cityId: order.econt_city_id,
    cityName: order.econt_city_name ?? "",
    postCode: order.econt_post_code ?? "",
  };
  if (order.delivery_type === "address") {
    return {
      type: "address",
      ...base,
      street: order.address_json?.street ?? "",
      num: order.address_json?.num ?? "",
      other: order.address_json?.other ?? "",
    };
  }
  return { type: order.delivery_type, ...base, officeCode: order.econt_office_code, officeName: order.econt_office_name ?? "" };
}

export async function createOrderWaybill(_prev: ActionState, formData: FormData): Promise<ActionState> {
  await assertAdmin();
  if (!isConfigured.supabase()) return NO_DATABASE;
  if (!isConfigured.econt()) return { status: "error", message: "Еконт не е настроен (ECONT_USERNAME / ECONT_PASSWORD)." };

  const found = await getOrder(String(formData.get("orderId") ?? ""));
  if (!found) return { status: "error", message: "Поръчката не е намерена." };
  const { order } = found;
  if (order.econt_shipment_number) return { status: "error", message: "Поръчката вече има товарителница." };

  const delivery = deliveryOf(order);
  if (delivery.type !== "address" && !delivery.officeCode) {
    return { status: "error", message: "Офисът е въведен ръчно: създай товарителницата в e-Econt." };
  }

  const settings = await getSettings();
  const gaps = senderGaps(settings.econt_sender);
  if (gaps.length > 0) {
    return { status: "error", message: `Попълни в Настройки → Подател за Еконт: ${gaps.map((g) => g.label).join("; ")}.` };
  }
  try {
    const waybill = await createWaybill({
      delivery,
      receiver: { name: order.customer_name, phone: order.phone },
      codAmountEur: order.subtotal_eur,
      senderPays: order.shipping_eur === 0,
      weightKg: settings.parcel_weight_kg,
      sender: settings.econt_sender,
      orderNumber: order.order_number,
    });
    const db = supabaseAdmin();
    const { error } = await db
      .from("orders")
      .update({ econt_shipment_number: waybill.shipmentNumber, econt_label_url: waybill.pdfUrl, status: "shipped" })
      .eq("id", order.id);
    if (error) throw error;
    await db.from("order_status_history").insert({
      order_id: order.id,
      status: "shipped",
      note: `Товарителница ${waybill.shipmentNumber}`,
    });
  } catch (error) {
    if (error instanceof EcontError) {
      const message = /упълномощено лице/i.test(error.message)
        ? "Еконт иска име на човек, който предава пратките. Попълни го в Настройки → Подател за Еконт."
        : `Еконт отказа товарителницата: ${error.message}`;
      return { status: "error", message };
    }
    console.error("[admin] waybill failed", error);
    return { status: "error", message: "Товарителницата не можа да бъде създадена." };
  }

  revalidatePath("/admin", "layout");
  return { status: "success", message: "Товарителницата е създадена." };
}

export async function cancelOrderWaybill(_prev: ActionState, formData: FormData): Promise<ActionState> {
  await assertAdmin();
  if (!isConfigured.supabase()) return NO_DATABASE;
  const found = await getOrder(String(formData.get("orderId") ?? ""));
  if (!found?.order.econt_shipment_number) return { status: "error", message: "Няма товарителница за анулиране." };
  const { order } = found;

  try {
    await deleteWaybill(order.econt_shipment_number!);
  } catch (error) {
    return { status: "error", message: error instanceof EcontError ? `Еконт: ${error.message}` : "Неуспешно анулиране." };
  }
  const db = supabaseAdmin();
  await db.from("orders").update({ econt_shipment_number: null, econt_label_url: null, status: "confirmed" }).eq("id", order.id);
  await db.from("order_status_history").insert({
    order_id: order.id,
    status: "confirmed",
    note: `Анулирана товарителница ${order.econt_shipment_number}`,
  });

  revalidatePath("/admin", "layout");
  return { status: "success", message: "Товарителницата е анулирана." };
}
