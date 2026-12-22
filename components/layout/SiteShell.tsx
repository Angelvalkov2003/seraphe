import type { ReactNode } from "react";
import { preconnect } from "react-dom";
import { CartDrawer } from "@/components/cart/CartDrawer";
import { CartProvider } from "@/components/cart/CartProvider";
import { getSettings } from "@/lib/settings";
import { Footer } from "./Footer";
import { Header } from "./Header";

/** Header, footer and cart around every public page (and the 404). The admin has its own shell. */
export async function SiteShell({ children }: { children: ReactNode }) {
  preconnect("https://res.cloudinary.com");
  const settings = await getSettings();
  return (
    <CartProvider freeShippingThreshold={settings.free_shipping_threshold_eur}>
      <a
        href="#main"
        className="nav-label sr-only z-60 bg-plum-800 px-5 py-3 text-cream-100 focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
      >
        Към съдържанието
      </a>
      <Header />
      <main id="main" className="flex-1">
        {children}
      </main>
      <Footer />
      <CartDrawer />
    </CartProvider>
  );
}
