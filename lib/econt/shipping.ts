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

const COMPANY = /(^|[\s"„“])(ЕООД|ООД|ЕАД|АД|СД|КД|ДЗЗД)(?=$|[\s"“,.])/i;

export interface SenderGap {
  /** Id of the field on the settings page. */
  field: string;
  label: string;
  help: string;
}

/** What Econt will refuse a waybill for, in the shop owner's words. Empty when all is filled in. */
export function senderGaps(settings: Settings["econt_sender"]): SenderGap[] {
  const sender = senderFrom(settings);
  const gaps: SenderGap[] = [];
  if (!sender.agent && COMPANY.test(sender.name)) {
    gaps.push({
      field: "sender_agent",
      label: "Име и фамилия на човека, който предава пратките",
      help: `Подателят е фирма (${sender.name}) и Еконт иска конкретен човек, който я представлява, напр. собственика.`,
    });
  }
  if (!sender.phone) gaps.push({ field: "sender_phone", label: "Телефон на подателя", help: "На него Еконт звъни при въпрос за пратката." });
  if (!sender.officeCode) {
    gaps.push({ field: "sender_office", label: "Код на офиса, от който изпращаш", help: "Намира се в сайта на Еконт, напр. 3700 за Видин." });
  }
  return gaps;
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
  | { ok: false; message: string; officeRejected?: boolean };

const TARIFF_NOTE = "Цената на доставката ще бъде по тарифа на Еконт.";

const OFFICE_REJECTED = "Този офис не приема такива пратки в момента. Моля, избери друг.";

/**
 * "calculate" prices offices that "create" later refuses, and the office list carries no flag for them.
 * A dry run in "validate" mode finds out while the customer can still pick another one.
 * Any other complaint (or an outage) is ours to solve and must not block the order.
 */
async function officeAccepts(label: Record<string, unknown>): Promise<boolean> {
  try {
    // A placeholder authorised person: without one Econt stops at the sender and never checks the office.
    await econt("Shipments/LabelService.createLabel", { label: { senderAgent: { name: "Представител" }, ...label }, mode: "validate" }, 8_000);
    return true;
  } catch (error) {
    if (!(error instanceof EcontError) || error.kind !== "rejected" || error.message.includes("подател")) return true;
    return !/Невалиден обслужващ офис|временно преустановен/i.test(error.message);
  }
}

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
    const draft = buildLabel({ ...input, receiver: { name: "Получател Получател", phone: "0888888888" } });
    const [{ label }, accepted] = await Promise.all([
      econt<CalculatedLabel>("Shipments/LabelService.createLabel", { label: draft, mode: "calculate" }, 8_000),
      input.delivery.type === "address" ? true : officeAccepts(draft),
    ]);
    if (!accepted) return { ok: false, message: OFFICE_REJECTED, officeRejected: true };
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
