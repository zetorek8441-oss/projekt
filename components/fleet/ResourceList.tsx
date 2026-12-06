"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState, type ReactNode } from "react";
import { fmtMoney, fmtNum, fmtShort } from "@/lib/format";
import { RESOURCES, VEHICLE_TYPES, type ResourceKey } from "@/lib/schema";
import { EmptyState, ErrorState, Expiry, SkeletonRows, StatusBadge, buttonClass, eyebrow, inputClass } from "./primitives";

type Row = Record<string, string | number | null>;
type Resp = { items: Row[]; total: number; page: number; pages: number };
type Col = { label: string; render: (r: Row) => ReactNode; className?: string };

const s = (v: unknown) => String(v ?? "");
const place = (r: Row, p: "load" | "unload") => `${s(r[`${p}Place`])} (${s(r[`${p}Country`])})`;
const typeShort = (t: unknown) => VEHICLE_TYPES.find((o) => o.value === t)?.label ?? s(t);

// Table layout per resource. Columns marked hidden on small screens move into the first cell.
const VIEWS: Record<ResourceKey, { cols: Col[]; sub: (r: Row) => ReactNode; empty: string; primary: (r: Row) => ReactNode }> = {
  orders: {
    empty: "Brak zleceń.",
    primary: (r) => s(r.orderNo),
    sub: (r) => (
      <>
        {s(r.client)}
        <span className="md:hidden"> · {place(r, "load")} → {place(r, "unload")}</span>
      </>
    ),
    cols: [
      { label: "Trasa", className: "hidden md:table-cell", render: (r) => <>{place(r, "load")} → {place(r, "unload")}<span className="block font-mono text-[12px] text-fg-2">{fmtNum(Number(r.distanceKm))} km · {fmtNum(Number(r.weightKg))} kg</span></> },
      { label: "Termin", className: "hidden lg:table-cell font-mono text-sm", render: (r) => `${fmtShort(s(r.loadDate))} → ${fmtShort(s(r.unloadDate))}` },
      { label: "Przydział", className: "hidden md:table-cell", render: (r) => r.vehiclePlate ? <>{s(r.vehiclePlate)}<span className="block text-sm text-fg-2">{s(r.driverName)}</span></> : <span className="text-signal">Nieprzydzielone</span> },
      { label: "Stawka", className: "hidden lg:table-cell text-right font-mono text-sm", render: (r) => fmtMoney(Number(r.price), s(r.currency)) },
    ],
  },
  vehicles: {
    empty: "Brak pojazdów.",
    primary: (r) => s(r.plate),
    sub: (r) => <>{s(r.make)} {s(r.model)} · {s(r.year)}</>,
    cols: [
      { label: "Rodzaj", className: "hidden md:table-cell", render: (r) => typeShort(r.type) },
      { label: "Ładowność", className: "hidden md:table-cell font-mono text-sm", render: (r) => `${fmtNum(Number(r.payloadKg))} kg` },
      { label: "OC / AC", className: "hidden lg:table-cell", render: (r) => <Expiry date={s(r.insuranceUntil)} /> },
      { label: "Badanie", className: "hidden lg:table-cell", render: (r) => <Expiry date={s(r.inspectionUntil)} /> },
    ],
  },
  drivers: {
    empty: "Brak kierowców.",
    primary: (r) => s(r.name),
    sub: (r) => <span className="font-mono text-sm">{s(r.phone)}</span>,
    cols: [
      { label: "ADR", className: "hidden md:table-cell", render: (r) => (r.adr === "tak" ? "ADR" : "—") },
      { label: "Prawo jazdy", className: "hidden lg:table-cell", render: (r) => <Expiry date={s(r.licenseUntil)} /> },
      { label: "Karta kierowcy", className: "hidden lg:table-cell", render: (r) => <Expiry date={s(r.cardUntil)} /> },
      { label: "Kod 95", className: "hidden lg:table-cell", render: (r) => <Expiry date={s(r.qualUntil)} /> },
    ],
  },
};

type Props = { resource: ResourceKey; preset?: { vehicleId?: number; driverId?: number }; compact?: boolean };

export default function ResourceList({ resource, preset, compact }: Props) {
  const res = RESOURCES[resource];
  const view = VIEWS[resource];
  const router = useRouter();
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [data, setData] = useState<Resp | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const vehicleId = preset?.vehicleId;
  const driverId = preset?.driverId;
  const statusOptions = res.fields.find((f) => f.name === res.statusField)!.options!;

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const sp = new URLSearchParams({ q, status, page: String(page), limit: compact ? "5" : "10" });
      if (vehicleId) sp.set("vehicleId", String(vehicleId));
      if (driverId) sp.set("driverId", String(driverId));
      const r = await fetch(`/api/${resource}?${sp}`, { cache: "no-store" });
      if (!r.ok) throw new Error(`Serwer odpowiedział kodem ${r.status}.`);
      setData(await r.json());
    } catch (e) {
      setError(e instanceof Error ? e.message : "Nieznany błąd.");
    } finally {
      setLoading(false);
    }
  }, [q, status, page, resource, compact, vehicleId, driverId]);

  useEffect(() => {
    const t = setTimeout(load, 250); // debounce typing in the search box
    return () => clearTimeout(t);
  }, [load]);

  const chip = (value: string, label: string) => (
    <button
      key={value}
      type="button"
      aria-pressed={status === value}
      onClick={() => { setStatus(value); setPage(1); }}
      className={`h-10 border px-3 font-mono text-[12px] uppercase tracking-[0.08em] ${status === value ? "border-signal bg-signal font-bold text-night" : "border-fg/30 hover:border-fg"}`}
    >
      {label}
    </button>
  );

  return (
    <section>
      {compact ? null : (
        <div className="space-y-4 border-b border-fg pb-6">
          <label className="block">
            <span className={eyebrow}>Szukaj</span>
            <input className={inputClass} value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} placeholder={resource === "orders" ? "numer zlecenia, klient, miasto, tablica…" : resource === "vehicles" ? "tablica, marka, model…" : "nazwisko, telefon…"} />
          </label>
          <div className="flex flex-wrap gap-2" role="group" aria-label="Filtr statusu">
            {chip("", "Wszystkie")}
            {statusOptions.map((o) => chip(o.value, o.label))}
          </div>
        </div>
      )}

      {loading && !data ? <SkeletonRows rows={compact ? 3 : 6} /> : null}
      {error ? <ErrorState message={error} onRetry={load} /> : null}
      {data && !error && data.items.length === 0 ? (
        <EmptyState title={q || status ? "Nic nie pasuje do filtrów." : view.empty}>
          {q || status ? <button className="underline decoration-signal underline-offset-4" onClick={() => { setQ(""); setStatus(""); }}>Wyczyść filtry</button> : <Link href={`/${res.slug}/nowy`} className="underline decoration-signal underline-offset-4">{res.newLabel}</Link>}
        </EmptyState>
      ) : null}

      {data && !error && data.items.length > 0 ? (
        <div className={loading ? "opacity-60 transition-opacity" : ""}>
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className={`border-b border-fg ${eyebrow}`}>
                <th className="py-2 font-normal">{resource === "orders" ? "Zlecenie" : resource === "vehicles" ? "Pojazd" : "Kierowca"}</th>
                {view.cols.map((c) => <th key={c.label} className={`font-normal ${(c.className ?? "").replace(/font-mono|text-sm/g, "")}`}>{c.label}</th>)}
                <th className="text-right font-normal">Status</th>
              </tr>
            </thead>
            <tbody>
              {data.items.map((r, i) => (
                <tr key={String(r.id)} onClick={() => router.push(`/${res.slug}/${r.id}`)} className="rise cursor-pointer border-b border-fg/15 align-middle hover:bg-surface" style={{ ["--i" as string]: i }}>
                  <td className="py-3 pr-4">
                    <Link href={`/${res.slug}/${r.id}`} className="font-mono text-base font-bold hover:text-signal">{view.primary(r)}</Link>
                    <span className="block max-w-[19ch] truncate text-sm text-fg-2 sm:max-w-[36ch]" title={s(r.client ?? "")}>{view.sub(r)}</span>
                  </td>
                  {view.cols.map((c) => <td key={c.label} className={`pr-4 ${c.className ?? ""}`}>{c.render(r)}</td>)}
                  <td className="text-right"><StatusBadge status={s(r.status)} /></td>
                </tr>
              ))}
            </tbody>
          </table>
          {data.pages > 1 ? (
            <div className="mt-6 flex items-center justify-between font-mono text-[12px] uppercase tracking-[0.08em]">
              <button type="button" className={buttonClass} disabled={data.page <= 1} onClick={() => setPage((p) => p - 1)}>← Wstecz</button>
              <span>Strona {data.page}/{data.pages} · {data.total}</span>
              <button type="button" className={buttonClass} disabled={data.page >= data.pages} onClick={() => setPage((p) => p + 1)}>Dalej →</button>
            </div>
          ) : (
            <p className={`mt-4 ${eyebrow}`}>{data.total} pozycji</p>
          )}
        </div>
      ) : null}
    </section>
  );
}
