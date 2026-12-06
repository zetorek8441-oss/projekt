"use client";

import Link from "next/link";
import { useCallback, useEffect, useState, type ReactNode } from "react";
import { fmtMoney, fmtNum, fmtShort } from "@/lib/format";
import { RESOURCES, VEHICLE_TYPES, type ResourceKey } from "@/lib/schema";
import { Icon, type IconName } from "./icons";
import { EmptyState, ErrorState, Expiry, RowCard, SkeletonRows, StatusBadge, buttonClass, inputClass, statusTone, type Tone } from "./primitives";

type Row = Record<string, string | number | null>;
type Resp = { items: Row[]; total: number; page: number; pages: number };

const s = (v: unknown) => String(v ?? "");
const place = (r: Row, p: "load" | "unload") => `${s(r[`${p}Place`])} (${s(r[`${p}Country`])})`;
const typeLabel = (t: unknown) => VEHICLE_TYPES.find((o) => o.value === t)?.label ?? s(t);

type View = {
  icon: IconName;
  empty: string;
  title: (r: Row) => string;
  subtitle: (r: Row) => string;
  meta: (r: Row) => ReactNode;
  right: (r: Row) => ReactNode;
  rightSub: (r: Row) => ReactNode;
};

// How one row of each resource is shown. Columns that do not fit move away on small screens.
const VIEWS: Record<ResourceKey, View> = {
  orders: {
    icon: "route",
    empty: "Brak zleceń.",
    title: (r) => `${place(r, "load")} → ${place(r, "unload")}`,
    subtitle: (r) => `${s(r.orderNo)} · ${s(r.client)} · ${fmtNum(Number(r.weightKg))} kg`,
    meta: (r) =>
      r.vehiclePlate ? (
        <>
          <span className="block font-medium">{s(r.vehiclePlate)}</span>
          <span className="block text-ink-2">{s(r.driverName)}</span>
        </>
      ) : (
        <span className="font-medium text-warn">Nieprzydzielone</span>
      ),
    right: (r) => fmtMoney(Number(r.price), s(r.currency)),
    rightSub: (r) => `${fmtShort(s(r.loadDate))} → ${fmtShort(s(r.unloadDate))} · ${fmtNum(Number(r.distanceKm))} km`,
  },
  vehicles: {
    icon: "truck",
    empty: "Brak pojazdów.",
    title: (r) => s(r.plate),
    subtitle: (r) => `${s(r.make)} ${s(r.model)} · ${s(r.year)} · ${typeLabel(r.type)}`,
    meta: (r) => (
      <>
        <span className="block font-medium">{fmtNum(Number(r.payloadKg))} kg</span>
        <span className="block text-ink-2">EURO {s(r.euroNorm)} · {fmtNum(Number(r.mileage))} km</span>
      </>
    ),
    right: (r) => <Expiry date={s(r.insuranceUntil)} />,
    rightSub: (r) => <>OC/AC · badanie: <Expiry date={s(r.inspectionUntil)} /></>,
  },
  drivers: {
    icon: "users",
    empty: "Brak kierowców.",
    title: (r) => s(r.name),
    subtitle: (r) => `${s(r.phone)}${r.adr === "tak" ? " · ADR" : ""}`,
    meta: (r) => (
      <>
        <span className="block text-ink-2">Karta kierowcy</span>
        <Expiry date={s(r.cardUntil)} />
      </>
    ),
    right: (r) => <Expiry date={s(r.licenseUntil)} />,
    rightSub: () => "prawo jazdy C+E",
  },
};

const TILE_BY_STATUS: Record<string, Tone> = { w_trasie: "ok", nowe: "warn", serwis: "warn", urlop: "warn" };

type Props = { resource: ResourceKey; preset?: { vehicleId?: number; driverId?: number }; compact?: boolean };

export default function ResourceList({ resource, preset, compact }: Props) {
  const res = RESOURCES[resource];
  const view = VIEWS[resource];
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
      className={`h-9 rounded-full px-4 text-sm font-medium transition ${status === value ? "bg-brand text-white" : "bg-white text-ink ring-1 ring-line hover:ring-brand/40"}`}
    >
      {label}
    </button>
  );

  return (
    <section>
      {compact ? null : (
        <div className="mb-5 space-y-3">
          <label className="relative block">
            <span className="sr-only">Szukaj</span>
            <Icon name="search" className="pointer-events-none absolute left-3 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-ink-2" />
            <input
              className={`${inputClass} !mt-0 h-11 pl-10`}
              value={q}
              onChange={(e) => { setQ(e.target.value); setPage(1); }}
              placeholder={resource === "orders" ? "Szukaj: numer zlecenia, klient, miasto, tablica…" : resource === "vehicles" ? "Szukaj: tablica, marka, model…" : "Szukaj: nazwisko, telefon…"}
            />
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
          {q || status ? (
            <button className="font-medium text-brand hover:underline" onClick={() => { setQ(""); setStatus(""); }}>Wyczyść filtry</button>
          ) : (
            <Link href={`/${res.slug}/nowy`} className="font-medium text-brand hover:underline">{res.newLabel}</Link>
          )}
        </EmptyState>
      ) : null}

      {data && !error && data.items.length > 0 ? (
        <div className={loading ? "opacity-60 transition-opacity" : ""}>
          <ul className="space-y-3">
            {data.items.map((r, i) => (
              <li key={String(r.id)}>
                <RowCard
                  href={`/${res.slug}/${r.id}`}
                  index={i}
                  icon={view.icon}
                  tone={TILE_BY_STATUS[s(r.status)] ?? (statusTone(s(r.status)) === "mute" ? "mute" : "info")}
                  title={view.title(r)}
                  titleText={view.title(r)}
                  subtitle={view.subtitle(r)}
                  meta={view.meta(r)}
                  right={view.right(r)}
                  rightSub={view.rightSub(r)}
                  pill={<StatusBadge status={s(r.status)} />}
                />
              </li>
            ))}
          </ul>
          {data.pages > 1 ? (
            <div className="mt-5 flex items-center justify-between text-sm">
              <button type="button" className={buttonClass} disabled={data.page <= 1} onClick={() => setPage((p) => p - 1)}>← Wstecz</button>
              <span className="text-ink-2">Strona {data.page} z {data.pages} · {data.total} pozycji</span>
              <button type="button" className={buttonClass} disabled={data.page >= data.pages} onClick={() => setPage((p) => p + 1)}>Dalej →</button>
            </div>
          ) : (
            <p className="mt-4 text-sm text-ink-2">{data.total} pozycji</p>
          )}
        </div>
      ) : null}
    </section>
  );
}
