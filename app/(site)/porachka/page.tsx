import type { Metadata } from "next";
import { Checkout } from "@/components/checkout/Checkout";
import { Container } from "@/components/ui/Container";
import { Eyebrow } from "@/components/ui/Eyebrow";
import { isConfigured } from "@/lib/env";

export const metadata: Metadata = {
  title: "Поръчка",
  robots: { index: false, follow: false },
};

export default function CheckoutPage() {
  return (
    <Container className="pt-12 pb-24 md:pt-20 md:pb-36">
      <Eyebrow>Поръчка</Eyebrow>
      <h1 className="mt-4 text-h1">Почти е твое</h1>
      <div className="mt-12 md:mt-16">
        <Checkout econtEnabled={isConfigured.econt()} />
      </div>
    </Container>
  );
}
