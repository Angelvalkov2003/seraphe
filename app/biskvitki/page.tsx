import type { Metadata } from "next";
import { LegalPage } from "@/components/content/LegalPage";

export const dynamic = "force-static";

export const metadata: Metadata = {
  title: "Политика за бисквитките",
  alternates: { canonical: "/biskvitki" },
};

export default function Page() {
  return <LegalPage file="biskvitki" title="Политика за бисквитките" />;
}
