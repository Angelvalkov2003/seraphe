import type { Metadata } from "next";
import { CartPage } from "@/components/cart/CartPage";
import { Container } from "@/components/ui/Container";
import { Eyebrow } from "@/components/ui/Eyebrow";

export const metadata: Metadata = {
  title: "Количка",
  robots: { index: false, follow: true },
};

export default function Page() {
  return (
    <Container className="pt-12 pb-24 md:pt-20 md:pb-36">
      <Eyebrow>Количка</Eyebrow>
      <h1 className="mt-4 text-h1">Твоите бижута</h1>
      <div className="mt-12 md:mt-16">
        <CartPage />
      </div>
    </Container>
  );
}
