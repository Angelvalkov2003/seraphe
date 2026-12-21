import { z } from "zod";
import { bgPhone, optionalEmail } from "@/lib/validation";

/** Shared by the checkout form (client) and the order action (server). */
export const cartItemSchema = z.object({
  productId: z.string().min(1).max(64),
  qty: z.number().int().min(1).max(10),
  options: z.record(z.string().max(60), z.string().max(60)).default({}),
  customText: z.string().trim().max(60).default(""),
});

export type CartItemInput = z.infer<typeof cartItemSchema>;

const required = (message: string) => z.string().trim().min(1, message);

export const officeDeliverySchema = z.object({
  type: z.enum(["office", "apm"]),
  cityId: z.number().int().positive().nullable(),
  cityName: required("Избери населено място.").max(80),
  postCode: z.string().trim().max(10).default(""),
  officeCode: z.string().trim().max(20).nullable(),
  officeName: required("Избери офис на Еконт.").max(160),
});

export const addressDeliverySchema = z.object({
  type: z.literal("address"),
  cityId: z.number().int().positive().nullable(),
  cityName: required("Избери населено място.").max(80),
  postCode: z.string().trim().max(10).default(""),
  street: required("Въведи улица или квартал.").max(120),
  num: z.string().trim().max(20).default(""),
  other: z.string().trim().max(120).default(""),
});

export const deliverySchema = z.discriminatedUnion("type", [officeDeliverySchema, addressDeliverySchema]);
export type DeliveryInput = z.infer<typeof deliverySchema>;

export const orderSchema = z.object({
  name: z
    .string()
    .trim()
    .min(3, "Въведи име и фамилия.")
    .max(100)
    .refine((v) => v.split(/\s+/).length >= 2, "Въведи име и фамилия."),
  phone: bgPhone,
  email: optionalEmail,
  note: z.string().trim().max(1000, "Бележката е твърде дълга.").default(""),
  delivery: deliverySchema,
  acceptTerms: z.literal(true, { error: "Необходимо е съгласие с Общите условия." }),
  items: z.array(cartItemSchema).min(1, "Количката е празна.").max(30),
});

export type OrderInput = z.infer<typeof orderSchema>;

export const quoteSchema = z.object({
  delivery: deliverySchema.nullable(),
  items: z.array(cartItemSchema).min(1).max(30),
});
