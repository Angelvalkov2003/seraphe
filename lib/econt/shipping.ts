import "server-only";

import { env, isConfigured } from "@/lib/env";
import type { DeliveryInput } from "@/lib/checkout/schema";
import type { Settings } from "@/lib/settings";
import { econt, EcontError } from "./client";

export interface Party {
  name: string;
  phone: string;
}

/** Sender data: settings in the admin win over env defaults. */
export function senderFrom(settings: Settings["econt_sender"]) {
  return {
    name: settings.name || env.econtSenderName || "Михайлови Партнърс ООД",
    phone: settings.phone || env.econtSenderPhone || "",
    officeCode: settings.officeCode || env.econtSenderOfficeCode || "",
    agent: settings.agent || "",
  };
}

export function receiverLocation(delivery: DeliveryInput): Record<string, unknown> {
  if (delivery.type === "address") {
    return {
      receiverAddress: {
        city: {
          ...(delivery.cityId ? { id: delivery.cityId } : {}),
          name: delivery.cityName,
          postCode: delivery.postCode,
          country: { code3: "BGR" },
        },
        street: delivery.street,
        num: delivery.num,
        other: delivery.other,
      },
    };
  }
  return { receiverOfficeCode: delivery.officeCode };
}

export function buildLabel(input: {
  delivery: DeliveryInput;
  receiver: Party;
  codAmountEur: number;
  senderPays: boolean;
  weightKg: number;
  sender: Settings["econt_sender"];
  description?: string;
}): Record<string, unknown> {
  const sender = senderFrom(input.sender);
  return {
    senderClient: { name: sender.name, phones: [sender.phone].filter(Boolean) },
    ...(sender.agent ? { senderAgent: { name: sender.agent, phones: [sender.phone].filter(Boolean) } } : {}),
    senderOfficeCode: sender.officeCode,
    receiverClient: { name: input.receiver.name, phones: [input.receiver.phone] },
    ...receiverLocation(input.delivery),
    packCount: 1,
    shipmentType: "PACK",
    weight: input.weightKg,
    shipmentDescription: input.description ?? "Бижута",
    services: {
      cdAmount: input.codAmountEur,
      cdType: "get",
      cdCurrency: "EUR",
      ...(env.econtCdAgreementNum ? { cdPayOptionsTemplate: env.econtCdAgreementNum } : {}),
    },
    ...(input.senderPays ? { paymentSenderMethod: "cash" } : { paymentReceiverMethod: "cash" }),
  };
}

interface CalculatedLabel {
  label: { totalPrice: number; receiverDueAmount: number; senderDueAmount: number; currency: string };
}

export type ShippingQuote =
  | { ok: true; totalEur: number; receiverDueEur: number }
  | { ok: false; message: string };

const TARIFF_NOTE = "Цената на доставката ще бъде по тарифа на Еконт.";

/** Econt "calculate" mode: the exact price, COD fee included. Never throws. */
export async function quoteShipping(input: {
  delivery: DeliveryInput;
  codAmountEur: number;
  senderPays: boolean;
  weightKg: number;
  sender: Settings["econt_sender"];
}): Promise<ShippingQuote> {
  if (!isConfigured.econt()) return { ok: false, message: TARIFF_NOTE };
  if (input.delivery.type !== "address" && !input.delivery.officeCode) return { ok: false, message: TARIFF_NOTE };
  if (!senderFrom(input.sender).officeCode) return { ok: false, message: TARIFF_NOTE };

  try {
    const { label } = await econt<CalculatedLabel>(
      "Shipments/LabelService.createLabel",
      {
        label: buildLabel({ ...input, receiver: { name: "Получател", phone: "0888888888" } }),
        mode: "calculate",
      },
      8_000,
    );
    return { ok: true, totalEur: label.totalPrice, receiverDueEur: label.receiverDueAmount };
  } catch (error) {
    if (error instanceof EcontError && error.kind === "rejected") {
      return { ok: false, message: `Еконт: ${error.message}. ${TARIFF_NOTE}` };
    }
    return { ok: false, message: `Еконт не отговаря в момента. ${TARIFF_NOTE}` };
  }
}

interface CreatedLabel {
  label: { shipmentNumber: string; pdfURL: string; totalPrice: number; currency: string };
}

/** Econt "create" mode: a real waybill (in demo: a test one). Throws EcontError. */
export async function createWaybill(input: {
  delivery: DeliveryInput;
  receiver: Party;
  codAmountEur: number;
  senderPays: boolean;
  weightKg: number;
  sender: Settings["econt_sender"];
  orderNumber: string;
}): Promise<{ shipmentNumber: string; pdfUrl: string; totalEur: number }> {
  if (!senderFrom(input.sender).officeCode) {
    throw new EcontError("Липсва офис на подателя: попълни го в Настройки.", "rejected");
  }
  const { label } = await econt<CreatedLabel>(
    "Shipments/LabelService.createLabel",
    {
      label: { ...buildLabel({ ...input, description: `Бижута, поръчка ${input.orderNumber}` }), orderNumber: input.orderNumber },
      mode: "create",
    },
    20_000,
  );
  return { shipmentNumber: label.shipmentNumber, pdfUrl: label.pdfURL, totalEur: label.totalPrice };
}

interface DeletedLabels {
  results: { shipmentNum: string; error?: { message?: string } | null }[];
}

export async function deleteWaybill(shipmentNumber: string): Promise<void> {
  const { results } = await econt<DeletedLabels>("Shipments/LabelService.deleteLabels", {
    shipmentNumbers: [shipmentNumber],
  });
  const failed = results.find((r) => r.error?.message);
  if (failed) throw new EcontError(failed.error?.message ?? "Товарителницата не може да бъде анулирана.", "rejected");
}

export function trackingUrl(shipmentNumber: string): string {
  return `https://www.econt.com/services/track-shipment/${encodeURIComponent(shipmentNumber)}`;
}
