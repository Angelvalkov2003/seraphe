import type { Metadata } from "next";
import { ThankYou } from "@/components/checkout/ThankYou";
import { Container } from "@/components/ui/Container";

export const metadata: Metadata = {
  title: "Благодарим за поръчката",
  robots: { index: false, follow: false },
};

export default async function ThankYouPage({ searchParams }: PageProps<"/porachka/blagodarim">) {
  const { no } = await searchParams;
  const orderNumber = typeof no === "string" && /^SR-\d{4}-\d{3,6}$/.test(no) ? no : null;
  return (
    <Container className="pt-16 pb-24 md:pt-24 md:pb-36">
      <ThankYou orderNumber={orderNumber} />
    </Container>
  );
}
