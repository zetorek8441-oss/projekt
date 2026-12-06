"use client";

import { useState, type FormEvent } from "react";
import type { Trip } from "@/lib/vehicles";
import { validateTrip, type Errors } from "@/lib/validation";
import { EmptyState, Field, inputClass, primaryButtonClass } from "./primitives";

// Second, linked resource: przejazdy (trips) of one vehicle.
export default function VehicleTrips({ vehicleId, initial }: { vehicleId: number; initial: Trip[] }) {
  const [trips, setTrips] = useState<Trip[]>(initial);
  const [form, setForm] = useState({ tripDate: "", fromCity: "", toCity: "", km: "", driver: "" });
  const [errors, setErrors] = useState<Errors>({});
  const [msg, setMsg] = useState("");
  const [saving, setSaving] = useState(false);

  async function add(e: FormEvent) {
    e.preventDefault();
    setMsg("");
    const check = validateTrip(form);
    if (!check.ok) { setErrors(check.errors); return; } // blokada wysyłki
    setErrors({});
    setSaving(true);
    try {
      const res = await fetch(`/api/vehicles/${vehicleId}/trips`, {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(form),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) { setErrors(body.errors ?? {}); setMsg(body.error ?? "Nie udało się dodać przejazdu."); return; }
      setTrips((t) => [body as Trip, ...t]);
      setForm({ tripDate: "", fromCity: "", toCity: "", km: "", driver: "" });
      setMsg("Zapisano");
    } catch {
      setMsg("Brak połączenia z serwerem.");
    } finally {
      setSaving(false);
    }
  }

  const f = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) => setForm((p) => ({ ...p, [k]: e.target.value }));

  return (
    <section className="space-y-8">
      {trips.length === 0 ? (
        <EmptyState title="Brak przejazdów." />
      ) : (
        <table className="w-full border-collapse font-body">
          <thead>
            <tr className="border-b border-ink text-left font-mono text-[12px] uppercase tracking-[0.08em] text-ink-2">
              <th className="py-2 font-normal">Data</th><th className="font-normal">Trasa</th><th className="text-right font-normal">km</th><th className="font-normal">Kierowca</th>
            </tr>
          </thead>
          <tbody>
            {trips.map((t) => (
              <tr key={t.id} className="h-12 border-b border-ink/15">
                <td className="font-mono text-sm">{t.tripDate}</td>
                <td>{t.fromCity} → {t.toCity}</td>
                <td className="text-right font-mono text-sm">{t.km}</td>
                <td className="pl-4">{t.driver}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      <form onSubmit={add} noValidate aria-label="Dodaj przejazd" className="grid gap-x-6 gap-y-5 border-t border-ink pt-6 sm:grid-cols-2">
        <p className="font-display text-2xl font-extrabold sm:col-span-2">Nowy przejazd</p>
        <Field label="Data" error={errors.tripDate}><input type="date" className={`${inputClass} font-mono`} value={form.tripDate} onChange={f("tripDate")} aria-invalid={!!errors.tripDate} disabled={saving} /></Field>
        <Field label="Kierowca" error={errors.driver}><input className={inputClass} value={form.driver} onChange={f("driver")} aria-invalid={!!errors.driver} disabled={saving} /></Field>
        <Field label="Skąd" error={errors.fromCity}><input className={inputClass} value={form.fromCity} onChange={f("fromCity")} aria-invalid={!!errors.fromCity} disabled={saving} /></Field>
        <Field label="Dokąd" error={errors.toCity}><input className={inputClass} value={form.toCity} onChange={f("toCity")} aria-invalid={!!errors.toCity} disabled={saving} /></Field>
        <Field label="Dystans (km)" error={errors.km}><input type="number" className={`${inputClass} font-mono`} value={form.km} onChange={f("km")} aria-invalid={!!errors.km} disabled={saving} /></Field>
        <div className="flex items-end gap-4">
          <button type="submit" disabled={saving} className={primaryButtonClass}>{saving ? "Zapisywanie…" : "Dodaj przejazd"}</button>
          <span aria-live="polite" className="font-mono text-[12px] uppercase tracking-[0.08em] text-ink-2">{msg}</span>
        </div>
      </form>
    </section>
  );
}
