"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { COUNTRIES, FUELS, STATUSES, validateVehicle, type Errors } from "@/lib/validation";
import type { Vehicle } from "@/lib/vehicles";
import { Field, inputClass, primaryButtonClass, buttonClass } from "./primitives";

type Props = { mode: "create" } | { mode: "edit"; vehicle: Vehicle };
type Values = Record<keyof Omit<Vehicle, "id">, string>;

const fuelLabel: Record<string, string> = { benzyna: "Benzyna", diesel: "Diesel", lpg: "LPG", hybryda: "Hybryda", elektryczny: "Elektryczny" };
const statusLabel: Record<string, string> = { aktywny: "Aktywny", serwis: "W serwisie", wycofany: "Wycofany" };

function toValues(v?: Vehicle): Values {
  return {
    plate: v?.plate ?? "", vin: v?.vin ?? "", make: v?.make ?? "", model: v?.model ?? "",
    year: String(v?.year ?? ""), country: v?.country ?? "PL", fuel: v?.fuel ?? "diesel",
    mileage: String(v?.mileage ?? ""), status: v?.status ?? "aktywny", insuranceUntil: v?.insuranceUntil ?? "",
  };
}

export default function VehicleForm(props: Props) {
  const router = useRouter();
  const [values, setValues] = useState<Values>(() => toValues(props.mode === "edit" ? props.vehicle : undefined));
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [serverErrors, setServerErrors] = useState<Errors>({});
  const [formError, setFormError] = useState("");
  const [state, setState] = useState<"idle" | "saving" | "saved">("idle");

  const check = validateVehicle(values);
  const clientErrors: Errors = check.ok ? {} : check.errors;
  // Field errors show after the field was left (blur) or after a submit attempt.
  const errorFor = (k: keyof Values) => (touched[k] ? clientErrors[k] : undefined) ?? serverErrors[k];

  const set = (k: keyof Values) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setValues((prev) => ({ ...prev, [k]: e.target.value }));
    setServerErrors((prev) => ({ ...prev, [k]: "" }));
    setState("idle");
  };
  const blur = (k: keyof Values) => () => setTouched((t) => ({ ...t, [k]: true }));

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setFormError("");
    setServerErrors({});
    const all = Object.fromEntries(Object.keys(values).map((k) => [k, true]));
    setTouched(all);
    if (Object.keys(clientErrors).length > 0) return; // blokada wysyłki niepoprawnych danych

    setState("saving");
    const url = props.mode === "edit" ? `/api/vehicles/${props.vehicle.id}` : "/api/vehicles";
    try {
      const res = await fetch(url, {
        method: props.mode === "edit" ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        setServerErrors(body.errors ?? {});
        setFormError(body.error ?? "Nie udało się zapisać. Spróbuj ponownie.");
        setState("idle");
        return;
      }
      const saved: Vehicle = await res.json();
      setState("saved");
      router.push(`/pojazdy/${saved.id}`);
      router.refresh();
    } catch {
      setFormError("Brak połączenia z serwerem. Dane nie zostały zapisane.");
      setState("idle");
    }
  }

  const invalid = (k: keyof Values) => (errorFor(k) ? true : undefined);
  const busy = state === "saving";

  return (
    <form onSubmit={onSubmit} noValidate className="max-w-[640px] space-y-8" aria-label="Formularz pojazdu">
      <div className="grid gap-x-8 gap-y-6 sm:grid-cols-2">
        <Field label="Tablica rejestracyjna" error={errorFor("plate")}>
          <input className={inputClass} aria-invalid={invalid("plate")} disabled={busy} value={values.plate} onChange={set("plate")} onBlur={blur("plate")} placeholder="WU4821K" />
        </Field>
        <Field label="VIN" error={errorFor("vin")}>
          <input className={`${inputClass} font-mono`} aria-invalid={invalid("vin")} disabled={busy} value={values.vin} onChange={set("vin")} onBlur={blur("vin")} maxLength={17} />
        </Field>
        <Field label="Marka" error={errorFor("make")}>
          <input className={inputClass} aria-invalid={invalid("make")} disabled={busy} value={values.make} onChange={set("make")} onBlur={blur("make")} />
        </Field>
        <Field label="Model" error={errorFor("model")}>
          <input className={inputClass} aria-invalid={invalid("model")} disabled={busy} value={values.model} onChange={set("model")} onBlur={blur("model")} />
        </Field>
        <Field label="Rok produkcji" error={errorFor("year")}>
          <input type="number" inputMode="numeric" className={`${inputClass} font-mono`} aria-invalid={invalid("year")} disabled={busy} value={values.year} onChange={set("year")} onBlur={blur("year")} />
        </Field>
        <Field label="Przebieg (km)" error={errorFor("mileage")}>
          <input type="number" inputMode="numeric" className={`${inputClass} font-mono`} aria-invalid={invalid("mileage")} disabled={busy} value={values.mileage} onChange={set("mileage")} onBlur={blur("mileage")} />
        </Field>
        <Field label="Kraj rejestracji" error={errorFor("country")}>
          <select className={inputClass} aria-invalid={invalid("country")} disabled={busy} value={values.country} onChange={set("country")} onBlur={blur("country")}>
            {Object.entries(COUNTRIES).map(([code, name]) => <option key={code} value={code}>{name} ({code})</option>)}
          </select>
        </Field>
        <Field label="Paliwo" error={errorFor("fuel")}>
          <select className={inputClass} aria-invalid={invalid("fuel")} disabled={busy} value={values.fuel} onChange={set("fuel")} onBlur={blur("fuel")}>
            {FUELS.map((f) => <option key={f} value={f}>{fuelLabel[f]}</option>)}
          </select>
        </Field>
        <Field label="Status" error={errorFor("status")}>
          <select className={inputClass} aria-invalid={invalid("status")} disabled={busy} value={values.status} onChange={set("status")} onBlur={blur("status")}>
            {STATUSES.map((s) => <option key={s} value={s}>{statusLabel[s]}</option>)}
          </select>
        </Field>
        <Field label="OC ważne do" error={errorFor("insuranceUntil")}>
          <input type="date" className={`${inputClass} font-mono`} aria-invalid={invalid("insuranceUntil")} disabled={busy} value={values.insuranceUntil} onChange={set("insuranceUntil")} onBlur={blur("insuranceUntil")} />
        </Field>
      </div>

      {formError ? <p role="alert" className="font-body text-signal">{formError}</p> : null}

      <div className="flex flex-wrap items-center gap-4 border-t border-ink pt-6">
        <button type="submit" disabled={busy} className={primaryButtonClass}>
          {busy ? "Zapisywanie…" : props.mode === "edit" ? "Zapisz zmiany" : "Dodaj pojazd"}
        </button>
        <button type="button" onClick={() => router.back()} className={buttonClass}>Anuluj</button>
        <span aria-live="polite" className="font-mono text-[12px] uppercase tracking-[0.08em] text-ink-2">
          {state === "saved" ? "Zapisano" : ""}
        </span>
      </div>
    </form>
  );
}
