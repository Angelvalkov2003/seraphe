import type { Metadata } from "next";
import { LegalPage } from "@/components/content/LegalPage";

export const dynamic = "force-static";

export const metadata: Metadata = {
  title: "Връщане и замяна",
  alternates: { canonical: "/vrashtane" },
};

export default function Page() {
  return <LegalPage file="vrashtane" title="Връщане и замяна" />;
}
