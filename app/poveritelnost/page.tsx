import type { Metadata } from "next";
import { LegalPage } from "@/components/content/LegalPage";

export const dynamic = "force-static";

export const metadata: Metadata = {
  title: "Политика за поверителност",
  alternates: { canonical: "/poveritelnost" },
};

export default function Page() {
  return <LegalPage file="poveritelnost" title="Политика за поверителност" />;
}
