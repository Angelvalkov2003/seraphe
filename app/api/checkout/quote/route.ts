import { quote } from "@/lib/checkout/pricing";
import { quoteSchema } from "@/lib/checkout/schema";
import { rateLimit } from "@/lib/rate-limit";
import { clientFingerprint } from "@/lib/request";

/** Re-prices the cart from the database and asks Econt for the delivery price. */
export async function POST(request: Request) {
  if (!(await rateLimit(`quote:${await clientFingerprint()}`, 60, 600))) {
    return Response.json({ error: "Твърде много заявки. Опитай след малко." }, { status: 429 });
  }
  const body: unknown = await request.json().catch(() => null);
  const parsed = quoteSchema.safeParse(body);
  if (!parsed.success) return Response.json({ error: "Невалидни данни." }, { status: 400 });
  return Response.json(await quote(parsed.data.items, parsed.data.delivery));
}
