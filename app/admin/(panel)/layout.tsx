import Link from "next/link";
import { AdminNav } from "@/components/admin/AdminNav";
import { logout } from "@/lib/admin/actions/auth";
import { countNewOrders } from "@/lib/admin/data";
import { requireAdmin } from "@/lib/admin/session";

export default async function AdminPanelLayout({ children }: LayoutProps<"/admin">) {
  await requireAdmin();
  const newOrders = await countNewOrders().catch(() => 0);

  return (
    <div className="flex flex-1 flex-col lg:flex-row">
      <aside className="bg-plum-900 px-5 py-4 text-cream-100 lg:sticky lg:top-0 lg:flex lg:h-dvh lg:w-60 lg:shrink-0 lg:flex-col lg:px-4 lg:py-8">
        <div className="flex items-center justify-between lg:block">
          <Link href="/admin" className="font-serif text-2xl text-cream-100 lg:px-3">
            Seraphè <span className="font-sans text-[0.6875rem] tracking-[0.2em] text-gold-300 uppercase">админ</span>
          </Link>
          <form action={logout} className="lg:hidden">
            <button type="submit" className="nav-label min-h-11 text-cream-200/80 hover:text-cream-100">
              Изход
            </button>
          </form>
        </div>
        <div className="mt-3 lg:mt-10">
          <AdminNav newOrders={newOrders} />
        </div>
        <div className="mt-auto hidden space-y-1 lg:block">
          <Link href="/" target="_blank" className="nav-label flex min-h-11 items-center px-3 text-cream-200/80 hover:text-cream-100">
            Към сайта ↗
          </Link>
          <form action={logout}>
            <button type="submit" className="nav-label flex min-h-11 w-full items-center px-3 text-cream-200/80 hover:text-cream-100">
              Изход
            </button>
          </form>
        </div>
      </aside>
      <main id="main" className="min-w-0 flex-1 px-5 py-8 md:px-10 lg:py-12">
        {children}
      </main>
    </div>
  );
}
