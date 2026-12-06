"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { COUNTRIES, STATUSES } from "@/lib/validation";
import { EmptyState, ErrorState, Field, SkeletonRows, StatusBadge, buttonClass, inputClass } from "./primitives";

type Item = { id: number; plate: string; make: string; model: string; year: number; country: string; status: string; insuranceUntil: string };
type Resp = { items: Item[]; total: number; page: number; pages: number };

export default function VehicleList() {
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [data, setData] = useState<Resp | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const sp = new URLSearchParams({ q, status, page: String(page), limit: "10" });
      const res = await fetch(`/api/vehicles?${sp}`, { cache: "no-store" });
      if (!res.ok) throw new Error(`Serwer odpowiedział kodem ${res.status}.`);
      setData(await res.json());
    } catch (e) {
      setError(e instanceof Error ? e.message : "Nieznany błąd.");
    } finally {
      setLoading(false);
    }
  }, [q, status, page]);

  // Debounce the search box.
  useEffect(() => {
    const t = setTimeout(load, 250);
    return () => clearTimeout(t);
  }, [load]);

  return (
    <section>
      <div className="grid gap-6 border-b border-ink pb-6 sm:grid-cols-[1fr_200px]">
        <Field label="Szukaj: tablica, VIN, marka, model">
          <input className={inputClass} value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} placeholder="np. Passat, WU4821K" />
        </Field>
        <Field label="Status">
          <select className={inputClass} value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}>
            <option value="">Wszystkie</option>
            {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </Field>
      </div>

      <div className="mt-2">
        {loading && !data ? <SkeletonRows /> : null}
        {error ? <ErrorState message={error} onRetry={load} /> : null}

        {data && !error && data.items.length === 0 ? (
          <EmptyState title={q || status ? "Brak pojazdów dla tych kryteriów." : "Brak pojazdów w rejestrze."}>
            <Link href="/pojazdy/nowy" className="underline decoration-signal underline-offset-4">Dodaj pierwszy pojazd</Link>
          </EmptyState>
        ) : null}

        {data && !error && data.items.length > 0 ? (
          <div className={loading ? "opacity-60 transition-opacity" : ""}>
            <ul className="divide-y divide-ink/15">
              {data.items.map((v, i) => (
                <li key={v.id} className="rise" style={{ ["--i" as string]: i }}>
                  <Link href={`/pojazdy/${v.id}`} className="grid min-h-12 grid-cols-[1fr_auto] items-center gap-x-4 py-3 hover:text-signal sm:grid-cols-[120px_1fr_120px_140px_120px]">
                    <span className="font-mono text-base font-700">{v.plate}</span>
                    <span className="hidden font-body sm:block">{v.make} {v.model} <span className="text-ink-2">· {v.year}</span></span>
                    <span className="hidden font-mono text-[12px] uppercase tracking-[0.08em] text-ink-2 sm:block">{COUNTRIES[v.country] ?? v.country}</span>
                    <span className="hidden font-mono text-[12px] text-ink-2 sm:block">OC {v.insuranceUntil}</span>
                    <span className="justify-self-end"><StatusBadge status={v.status} /></span>
                    <span className="col-span-2 font-body text-sm text-ink-2 sm:hidden">{v.make} {v.model} · {v.year} · OC {v.insuranceUntil}</span>
                  </Link>
                </li>
              ))}
            </ul>
            <div className="mt-6 flex items-center justify-between font-mono text-[12px] uppercase tracking-[0.08em]">
              <button type="button" className={buttonClass} disabled={data.page <= 1} onClick={() => setPage((p) => p - 1)}>← Wstecz</button>
              <span>Strona {data.page} / {data.pages} · {data.total} poz.</span>
              <button type="button" className={buttonClass} disabled={data.page >= data.pages} onClick={() => setPage((p) => p + 1)}>Dalej →</button>
            </div>
          </div>
        ) : null}
      </div>
    </section>
  );
}
