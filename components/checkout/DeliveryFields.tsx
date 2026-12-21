"use client";

import { useEffect, useState } from "react";
import { TextField } from "@/components/forms/Field";
import type { DeliveryInput } from "@/lib/checkout/schema";
import { cn } from "@/lib/cn";
import { DELIVERY_LABEL } from "@/lib/orders/types";
import { useDebounced } from "@/lib/use-debounced";
import { Combobox, type ComboOption } from "./Combobox";

const DELIVERY_HINT = {
  office: "Взимаш пратката от избран офис, когато ти е удобно.",
  address: "Куриерът я носи до вратата ти.",
  apm: "Автомат за пратки, достъпен денонощно.",
} as const;

export type DeliveryType = DeliveryInput["type"];

export interface DeliveryDraft {
  type: DeliveryType;
  cityId: number | null;
  cityName: string;
  postCode: string;
  officeCode: string | null;
  officeName: string;
  street: string;
  num: string;
  other: string;
}

export const EMPTY_DELIVERY: DeliveryDraft = {
  type: "office",
  cityId: null,
  cityName: "",
  postCode: "",
  officeCode: null,
  officeName: "",
  street: "",
  num: "",
  other: "",
};

/** A draft is quotable once it names a concrete destination. */
export function toDeliveryInput(draft: DeliveryDraft, econtEnabled: boolean): DeliveryInput | null {
  const { type, cityId, cityName, postCode } = draft;
  if (!cityName.trim()) return null;
  if (type === "address") {
    if (!draft.street.trim() || (econtEnabled && !cityId)) return null;
    return { type, cityId, cityName, postCode, street: draft.street, num: draft.num, other: draft.other };
  }
  if (!draft.officeName.trim() || (econtEnabled && !draft.officeCode)) return null;
  return { type, cityId, cityName, postCode, officeCode: draft.officeCode, officeName: draft.officeName };
}

interface CityResult {
  id: number;
  name: string;
  postCode: string;
  region: string;
  offices: number;
}

interface OfficeResult {
  code: string;
  name: string;
  address: string;
  isAps: boolean;
}

function useJson<T>(url: string | null): { data: T | null; loading: boolean; error: string | null } {
  const [state, setState] = useState<{ url: string | null; data: T | null; error: string | null }>({
    url: null,
    data: null,
    error: null,
  });

  useEffect(() => {
    if (!url) return;
    const controller = new AbortController();
    fetch(url, { signal: controller.signal })
      .then(async (res) => {
        const json = (await res.json()) as T & { error?: string };
        setState({ url, data: res.ok ? json : null, error: res.ok ? null : (json.error ?? "Грешка при връзката с Еконт.") });
      })
      .catch((e: unknown) => {
        if ((e as Error).name !== "AbortError") setState({ url, data: null, error: "Грешка при връзката с Еконт." });
      });
    return () => controller.abort();
  }, [url]);

  const current = state.url === url;
  return { data: current ? state.data : null, loading: Boolean(url) && !current, error: current ? state.error : null };
}

function CityPicker({
  draft,
  onChange,
  error,
}: {
  draft: DeliveryDraft;
  onChange: (patch: Partial<DeliveryDraft>) => void;
  error?: string;
}) {
  const [query, setQuery] = useState(draft.cityName);
  const debounced = useDebounced(query.trim(), 220);
  const searching = debounced.length >= 2 && debounced !== draft.cityName;
  const { data, loading, error: fetchError } = useJson<{ cities: CityResult[] }>(
    searching ? `/api/econt/cities?q=${encodeURIComponent(debounced)}` : null,
  );

  const options: ComboOption[] = (data?.cities ?? []).map((c) => ({
    value: String(c.id),
    label: c.name,
    hint: [c.postCode, c.region && `обл. ${c.region}`, c.offices ? `${c.offices} офиса` : "без офис"].filter(Boolean).join(" · "),
  }));

  return (
    <Combobox
      id="delivery-city"
      label="Населено място"
      required
      placeholder="Започни да пишеш, напр. Пловдив"
      query={query}
      onQueryChange={(q) => {
        setQuery(q);
        if (draft.cityId) onChange({ cityId: null, cityName: "", postCode: "", officeCode: null, officeName: "" });
      }}
      options={options}
      loading={loading}
      error={fetchError ?? error}
      onSelect={(option) => {
        const city = data?.cities.find((c) => String(c.id) === option.value);
        if (!city) return;
        setQuery(city.name);
        onChange({ cityId: city.id, cityName: city.name, postCode: city.postCode, officeCode: null, officeName: "", street: "" });
      }}
    />
  );
}

function OfficePicker({
  draft,
  onChange,
  error,
}: {
  draft: DeliveryDraft;
  onChange: (patch: Partial<DeliveryDraft>) => void;
  error?: string;
}) {
  const { data, loading, error: fetchError } = useJson<{ offices: OfficeResult[] }>(
    draft.cityId ? `/api/econt/offices?cityId=${draft.cityId}` : null,
  );
  const offices = (data?.offices ?? []).filter((o) => (draft.type === "apm" ? o.isAps : !o.isAps));
  const label = draft.type === "apm" ? "Еконтомат" : "Офис на Еконт";

  return (
    <div>
      <label htmlFor="delivery-office" className="nav-label block text-ink">
        {label}
        <span className="text-gold-600" aria-hidden="true">
          {" "}
          *
        </span>
      </label>
      <select
        id="delivery-office"
        disabled={!draft.cityId || loading}
        value={draft.officeCode ?? ""}
        aria-invalid={error ? true : undefined}
        aria-describedby={error || fetchError ? "delivery-office-error" : undefined}
        onChange={(e) => {
          const office = offices.find((o) => o.code === e.target.value);
          onChange({ officeCode: office?.code ?? null, officeName: office ? `${office.name}, ${office.address}` : "" });
        }}
        className="mt-2.5 block h-12 w-full rounded-none border border-line bg-cream-50 px-3 text-ink outline-none transition-colors focus:border-plum-800 focus:bg-white disabled:text-ink-soft aria-invalid:border-danger"
      >
        <option value="">
          {!draft.cityId
            ? "Първо избери населено място"
            : loading
              ? "Зареждане…"
              : offices.length
                ? `Избери ${draft.type === "apm" ? "Еконтомат" : "офис"}`
                : `Няма ${draft.type === "apm" ? "Еконтомат" : "офис"} в това населено място`}
        </option>
        {offices.map((o) => (
          <option key={o.code} value={o.code}>
            {o.name} — {o.address}
          </option>
        ))}
      </select>
      {(error || fetchError) && (
        <p id="delivery-office-error" className="mt-2 text-[0.8125rem] text-danger">
          {fetchError ?? error}
        </p>
      )}
    </div>
  );
}

function StreetPicker({
  draft,
  onChange,
  error,
}: {
  draft: DeliveryDraft;
  onChange: (patch: Partial<DeliveryDraft>) => void;
  error?: string;
}) {
  const debounced = useDebounced(draft.street.trim(), 220);
  const { data, loading } = useJson<{ streets: { id: number; name: string }[] }>(
    draft.cityId && debounced.length >= 2 ? `/api/econt/streets?cityId=${draft.cityId}&q=${encodeURIComponent(debounced)}` : null,
  );
  const options = (data?.streets ?? [])
    .filter((s) => s.name !== draft.street)
    .map((s) => ({ value: String(s.id), label: s.name }));

  return (
    <Combobox
      id="delivery-street"
      label="Улица или квартал"
      required
      placeholder="напр. ул. Цар Симеон Велики"
      query={draft.street}
      onQueryChange={(street) => onChange({ street })}
      options={options}
      loading={loading}
      emptyText="Няма съвпадение. Може да оставиш написаното."
      error={error}
      autoComplete="address-line1"
      onSelect={(o) => onChange({ street: o.label })}
    />
  );
}

export function DeliveryFields({
  draft,
  onChange,
  econtEnabled,
  errors,
}: {
  draft: DeliveryDraft;
  onChange: (patch: Partial<DeliveryDraft>) => void;
  econtEnabled: boolean;
  errors: Partial<Record<string, string>>;
}) {
  const types: DeliveryType[] = econtEnabled ? ["office", "address", "apm"] : ["office", "address"];

  return (
    <div className="space-y-7">
      <fieldset>
        <legend className="sr-only">Начин на доставка</legend>
        <div className="grid gap-3">
          {types.map((type) => (
            <label
              key={type}
              className={cn(
                "flex min-h-16 cursor-pointer items-center gap-4 border px-5 py-3.5 text-[0.9375rem] transition-colors has-focus-visible:outline has-focus-visible:outline-offset-2 has-focus-visible:outline-plum-800",
                draft.type === type ? "border-plum-800 bg-cream-50 text-plum-800" : "border-line text-ink hover:border-plum-700",
              )}
            >
              <input
                type="radio"
                name="delivery-type"
                value={type}
                checked={draft.type === type}
                onChange={() => onChange({ type, officeCode: null, officeName: "" })}
                className="size-4 accent-plum-800"
              />
              <span className="flex-1">
                <span className="block font-medium">{DELIVERY_LABEL[type]}</span>
                <span className="block text-[0.8125rem] text-ink-soft">{DELIVERY_HINT[type]}</span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      {econtEnabled ? (
        <>
          <CityPicker draft={draft} onChange={onChange} error={errors["delivery.cityName"]} />
          {draft.type === "address" ? (
            <>
              <StreetPicker draft={draft} onChange={onChange} error={errors["delivery.street"]} />
              <div className="grid gap-7 sm:grid-cols-[1fr_2fr]">
                <TextField id="delivery-num" label="Номер" value={draft.num} onChange={(e) => onChange({ num: e.target.value })} />
                <TextField
                  id="delivery-other"
                  label="Блок, вход, етаж, ап."
                  value={draft.other}
                  onChange={(e) => onChange({ other: e.target.value })}
                />
              </div>
            </>
          ) : (
            <OfficePicker draft={draft} onChange={onChange} error={errors["delivery.officeName"]} />
          )}
        </>
      ) : (
        <>
          <TextField
            id="delivery-city"
            label="Населено място"
            required
            value={draft.cityName}
            onChange={(e) => onChange({ cityName: e.target.value })}
            error={errors["delivery.cityName"]}
            autoComplete="address-level2"
          />
          {draft.type === "address" ? (
            <>
              <TextField
                id="delivery-street"
                label="Улица или квартал"
                required
                value={draft.street}
                onChange={(e) => onChange({ street: e.target.value })}
                error={errors["delivery.street"]}
                autoComplete="address-line1"
              />
              <div className="grid gap-7 sm:grid-cols-[1fr_2fr]">
                <TextField id="delivery-num" label="Номер" value={draft.num} onChange={(e) => onChange({ num: e.target.value })} />
                <TextField id="delivery-other" label="Блок, вход, етаж, ап." value={draft.other} onChange={(e) => onChange({ other: e.target.value })} />
              </div>
            </>
          ) : (
            <TextField
              id="delivery-office"
              label="Офис на Еконт"
              required
              hint="Име или адрес на офиса, напр. Пловдив Централен"
              value={draft.officeName}
              onChange={(e) => onChange({ officeName: e.target.value })}
              error={errors["delivery.officeName"]}
            />
          )}
        </>
      )}
    </div>
  );
}
