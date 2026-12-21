"use client";

import { useActionState } from "react";
import { FormAlert, TextField } from "@/components/forms/Field";
import { Button } from "@/components/ui/Button";
import { login, type LoginState } from "@/lib/admin/actions/auth";

export function LoginForm() {
  const [state, action, pending] = useActionState<LoginState, FormData>(login, { error: null });
  return (
    <form action={action} className="mt-6 space-y-5">
      <TextField id="password" name="password" type="password" label="Парола" required autoComplete="current-password" autoFocus />
      {state.error && <FormAlert tone="error">{state.error}</FormAlert>}
      <Button type="submit" className="w-full" disabled={pending}>
        {pending ? "Проверка…" : "Влез"}
      </Button>
    </form>
  );
}
