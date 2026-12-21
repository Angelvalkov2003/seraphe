import type { Metadata } from "next";

export const metadata: Metadata = {
  title: { default: "Админ", template: "%s · Админ Seraphè" },
  robots: { index: false, follow: false, nocache: true },
};

export default function AdminRootLayout({ children }: LayoutProps<"/admin">) {
  return <div className="flex min-h-dvh flex-col bg-white">{children}</div>;
}
