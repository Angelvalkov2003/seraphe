"use client";

import { useEffect } from "react";
import { Button } from "@/components/ui/Button";

export default function AdminError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => console.error(error), [error]);
  return (
    <div className="max-w-xl">
      <h1 className="font-serif text-[2.25rem] text-plum-800">Грешка</h1>
      <p className="mt-3 text-ink-soft">
        Данните не можаха да се заредят. Провери връзката с базата (Supabase) и опитай отново.
        {error.digest && <span className="mt-2 block text-[0.8125rem]">Код: {error.digest}</span>}
      </p>
      <Button onClick={reset} className="mt-6">
        Опитай отново
      </Button>
    </div>
  );
}
