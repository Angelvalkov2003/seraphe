"use client";

import { useActionState } from "react";
import { sendContactMessage, type ContactState } from "@/app/(site)/kontakti/actions";
import { Button } from "@/components/ui/Button";
import { FormAlert, Honeypot, TextArea, TextField } from "./Field";

const initial: ContactState = { status: "idle" };

export function ContactForm() {
  const [state, action, pending] = useActionState(sendContactMessage, initial);

  if (state.status === "success") {
    return (
      <div className="border-t border-gold-300 pt-10" role="status">
        <p className="font-serif text-h3 text-plum-800">Благодаря за съобщението!</p>
        <p className="mt-3 text-ink-soft">Ще ти отговоря възможно най-скоро.</p>
      </div>
    );
  }

  return (
    <form action={action} className="relative space-y-7" noValidate>
      {state.status === "error" && state.message && <FormAlert tone="error">{state.message}</FormAlert>}
      <Honeypot />
      <TextField
        id="name"
        label="Име"
        required
        autoComplete="name"
        defaultValue={state.values?.name}
        error={state.errors?.name}
      />
      <TextField
        id="contact"
        label="Имейл или телефон"
        required
        autoComplete="email"
        defaultValue={state.values?.contact}
        error={state.errors?.contact}
      />
      <TextArea
        id="message"
        label="Съобщение"
        required
        defaultValue={state.values?.message}
        error={state.errors?.message}
        hint="Разкажи ми за идеята си: цветове, камъни, повод."
      />
      <Button type="submit" size="lg" disabled={pending} className="w-full sm:w-auto">
        {pending ? "Изпращане…" : "Изпрати"}
      </Button>
    </form>
  );
}
