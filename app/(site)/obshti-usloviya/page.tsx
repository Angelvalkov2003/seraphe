import type { Metadata } from "next";
import { LegalPage } from "@/components/content/LegalPage";

export const dynamic = "force-static";

export const metadata: Metadata = {
  title: "Общи условия",
  alternates: { canonical: "/obshti-usloviya" },
};

export default function Page() {
  return <LegalPage file="obshti-usloviya" title="Общи условия" />;
}
