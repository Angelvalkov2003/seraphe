"use client";

import { usePathname } from "next/navigation";
import { createContext, useCallback, useContext, useMemo, useState, useSyncExternalStore, type ReactNode } from "react";
import { cartStore } from "@/lib/cart/store";
import type { CartLine } from "@/lib/cart/types";
import { fromCents, toCents } from "@/lib/format";

interface CartContextValue {
  lines: CartLine[];
  freeShippingThreshold: number;
  count: number;
  subtotal: number;
  isOpen: boolean;
  open: () => void;
  close: () => void;
  add: (line: CartLine) => void;
  setQty: (key: string, qty: number) => void;
  remove: (key: string) => void;
  replace: (lines: CartLine[]) => void;
  clear: () => void;
}

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({
  children,
  freeShippingThreshold,
}: {
  children: ReactNode;
  freeShippingThreshold: number;
}) {
  const lines = useSyncExternalStore(cartStore.subscribe, cartStore.getSnapshot, cartStore.getServerSnapshot);
  const [isOpen, setOpen] = useState(false);

  // Close the drawer on navigation (adjusting state during render, not in an effect).
  const pathname = usePathname();
  const [openedOn, setOpenedOn] = useState(pathname);
  if (openedOn !== pathname) {
    setOpenedOn(pathname);
    setOpen(false);
  }

  const open = useCallback(() => setOpen(true), []);
  const close = useCallback(() => setOpen(false), []);
  const add = useCallback((line: CartLine) => {
    cartStore.add(line);
    setOpen(true);
  }, []);

  const value = useMemo<CartContextValue>(() => {
    const count = lines.reduce((sum, l) => sum + l.qty, 0);
    const subtotal = fromCents(lines.reduce((sum, l) => sum + toCents(l.priceEur) * l.qty, 0));
    return {
      lines,
      freeShippingThreshold,
      count,
      subtotal,
      isOpen,
      open,
      close,
      add,
      setQty: cartStore.setQty,
      remove: cartStore.remove,
      replace: cartStore.replace,
      clear: cartStore.clear,
    };
  }, [lines, freeShippingThreshold, isOpen, open, close, add]);

  return <CartContext value={value}>{children}</CartContext>;
}

export function useCart(): CartContextValue {
  const value = useContext(CartContext);
  if (!value) throw new Error("useCart must be used inside <CartProvider>");
  return value;
}
