import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/cn";
import { HONEYPOT_NAME } from "@/lib/honeypot";

const control =
  "block w-full rounded-none border border-line bg-cream-50 px-4 text-ink placeholder:text-ink-soft/60 " +
  "outline-none transition-colors duration-200 focus:border-plum-800 focus:bg-white " +
  "aria-invalid:border-danger";

export function FieldShell({
  id,
  label,
  hint,
  error,
  required,
  children,
  className,
}: {
  id: string;
  label: ReactNode;
  hint?: ReactNode;
  error?: string;
  required?: boolean;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={className}>
      <label htmlFor={id} className="nav-label block text-ink">
        {label}
        {required && (
          <span className="text-gold-600" aria-hidden="true">
            {" "}
            *
          </span>
        )}
      </label>
      <div className="mt-2.5">{children}</div>
      {hint && !error && (
        <p id={`${id}-hint`} className="mt-2 text-[0.8125rem] text-ink-soft">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-error`} className="mt-2 text-[0.8125rem] text-danger">
          {error}
        </p>
      )}
    </div>
  );
}

function describedBy(id: string, error?: string, hint?: ReactNode) {
  return error ? `${id}-error` : hint ? `${id}-hint` : undefined;
}

export function TextField({
  id,
  label,
  hint,
  error,
  className,
  required,
  ...props
}: Omit<ComponentProps<"input">, "id"> & { id: string; label: ReactNode; hint?: ReactNode; error?: string }) {
  return (
    <FieldShell id={id} label={label} hint={hint} error={error} required={required} className={className}>
      <input
        id={id}
        name={id}
        required={required}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(id, error, hint)}
        className={cn(control, "h-12")}
        {...props}
      />
    </FieldShell>
  );
}

export function TextArea({
  id,
  label,
  hint,
  error,
  className,
  required,
  ...props
}: Omit<ComponentProps<"textarea">, "id"> & { id: string; label: ReactNode; hint?: ReactNode; error?: string }) {
  return (
    <FieldShell id={id} label={label} hint={hint} error={error} required={required} className={className}>
      <textarea
        id={id}
        name={id}
        required={required}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(id, error, hint)}
        className={cn(control, "min-h-36 py-3 leading-relaxed")}
        {...props}
      />
    </FieldShell>
  );
}

/** Invisible to people (and to assistive tech), tempting to bots. Read-only, so autofill skips it. */
export function Honeypot() {
  return (
    <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
      <label>
        Остави празно
        <input
          type="text"
          name={HONEYPOT_NAME}
          tabIndex={-1}
          autoComplete="off"
          readOnly
          defaultValue=""
          data-1p-ignore
          data-lpignore="true"
        />
      </label>
    </div>
  );
}

export function FormAlert({ tone, children }: { tone: "error" | "success"; children: ReactNode }) {
  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      className={cn(
        "border-l-2 px-4 py-3 text-sm",
        tone === "error" ? "border-danger bg-cream-100 text-danger" : "border-success bg-cream-100 text-success",
      )}
    >
      {children}
    </div>
  );
}
