import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { SkeletonRows, StatusBadge, eyebrow, primaryButtonClass } from "@/components/fleet/primitives";
import { fmtMoney, fmtShort } from "@/lib/format";
import type { Row } from "@/lib/repo";
import { dashboard } from "@/lib/stats";

export default function Home() {
  return (
    <Suspense fallback={<SkeletonRows rows={8} />}>
      <Dashboard />
    </Suspense>
  );
}

const route = (o: Row) => `${o.loadPlace} (${o.loadCountry}) → ${o.unloadPlace} (${o.unloadCountry})`;

function OrderRow({ o, cta }: { o: Row; cta?: string }) {
  return (
    <li className="border-b border-ink/15">
      <Link href={`/zlecenia/${o.id}`} className="flex min-h-14 items-center justify-between gap-4 py-2 hover:text-signal">
        <span className="min-w-0">
          <span className="block truncate">{route(o)}</span>
          <span className="block truncate font-mono text-[12px] text-ink-2">
            {String(o.orderNo)} · {String(o.client)} · {fmtShort(String(o.loadDate))} → {fmtShort(String(o.unloadDate))}
            {o.vehiclePlate ? ` · ${o.vehiclePlate} / ${o.driverName}` : ""}
          </span>
        </span>
        {cta ? <span className="shrink-0 font-mono text-[12px] uppercase tracking-[0.08em] text-signal">{cta}</span> : <StatusBadge status={String(o.status)} />}
      </Link>
    </li>
  );
}

function Section({ title, count, children }: { title: string; count?: number; children: React.ReactNode }) {
  return (
    <section className="mt-12">
      <h2 className="flex items-baseline gap-3 border-t-2 border-ink pt-3 font-display text-3xl font-extrabold leading-none">
        {title}
        {count !== undefined ? <span className="font-mono text-base font-normal text-ink-2">{count}</span> : null}
      </h2>
      <div className="mt-2">{children}</div>
    </section>
  );
}

async function Dashboard() {
  await connection(); // always render per request: the numbers change all day
  const s = dashboard();
  const date = new Intl.DateTimeFormat("pl-PL", { weekday: "long", day: "numeric", month: "long", year: "numeric" }).format(new Date());

  const kpis: { label: string; value: React.ReactNode; note: string; alert?: boolean; href: string }[] = [
    { label: "Do przydzielenia", value: s.counts.nowe, note: "zleceń bez pojazdu lub kierowcy", alert: s.counts.nowe > 0, href: "/zlecenia" },
    { label: "W trasie", value: s.counts.w_trasie, note: `${s.counts.przydzielone} czeka na wyjazd`, href: "/zlecenia" },
    { label: "Wolne zestawy", value: `${s.vehicles.free}/${s.vehicles.ready}`, note: `wolnych kierowców: ${s.drivers.free}/${s.drivers.ready}`, href: "/pojazdy" },
    { label: "Przychód, 30 dni", value: s.revenue.length ? s.revenue.map((r) => fmtMoney(r.total, r.currency)).join(" + ") : "0", note: "dostarczone zlecenia", href: "/zlecenia" },
  ];

  return (
    <>
      <header className="flex flex-wrap items-end justify-between gap-6">
        <div>
          <p className={`${eyebrow} first-letter:uppercase`}>{date}</p>
          <h1 className="mt-2 font-display text-[36px] font-extralight leading-none">Pulpit <span className="font-extrabold">dyspozytora</span></h1>
        </div>
        <Link href="/zlecenia/nowy" className={primaryButtonClass}>+ Nowe zlecenie</Link>
      </header>

      <dl className="mt-10 grid border-y border-ink sm:grid-cols-2 lg:grid-cols-4">
        {kpis.map((k, i) => (
          <Link key={k.label} href={k.href} className="rise block border-ink/30 px-0 py-5 hover:bg-paper-2 sm:px-5 lg:border-l lg:first:border-l-0" style={{ ["--i" as string]: i }}>
            <dt className={eyebrow}>{k.label}</dt>
            <dd className={`mt-2 break-words font-display text-[36px] font-extrabold leading-none ${k.alert ? "text-signal" : ""}`}>{k.value}</dd>
            <dd className="mt-2 text-sm text-ink-2">{k.note}</dd>
          </Link>
        ))}
      </dl>

      <div className="grid gap-x-12 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div>
          <Section title="Do przydzielenia" count={s.counts.nowe}>
            {s.unassigned.length === 0 ? <p className="py-6 text-ink-2">Wszystkie zlecenia mają pojazd i kierowcę.</p> : <ul>{s.unassigned.map((o) => <OrderRow key={String(o.id)} o={o} cta="Przydziel →" />)}</ul>}
          </Section>
          <Section title="W trasie" count={s.counts.w_trasie}>
            {s.onRoad.length === 0 ? <p className="py-6 text-ink-2">Żaden zestaw nie jest teraz w trasie.</p> : <ul>{s.onRoad.map((o) => <OrderRow key={String(o.id)} o={o} />)}</ul>}
          </Section>
          <Section title="Najbliższe wyjazdy" count={s.counts.przydzielone}>
            {s.upcoming.length === 0 ? <p className="py-6 text-ink-2">Brak przydzielonych zleceń czekających na wyjazd.</p> : <ul>{s.upcoming.map((o) => <OrderRow key={String(o.id)} o={o} />)}</ul>}
          </Section>
        </div>

        <aside>
          <Section title="Dokumenty" count={s.alerts.length}>
            {s.alerts.length === 0 ? (
              <p className="py-6 text-ink-2">Żaden dokument nie wygasa w ciągu 30 dni.</p>
            ) : (
              <ul>
                {s.alerts.map((a) => (
                  <li key={`${a.href}${a.doc}`} className="border-b border-ink/15">
                    <Link href={a.href} className="block py-3 hover:text-signal">
                      <span className="flex items-baseline justify-between gap-3">
                        <span className="truncate">{a.name}</span>
                        <span className={`shrink-0 font-mono text-[12px] ${a.days < 0 ? "font-bold text-signal" : "text-signal"}`}>
                          {a.days < 0 ? `po terminie ${-a.days} dni` : `za ${a.days} dni`}
                        </span>
                      </span>
                      <span className="block text-sm text-ink-2">{a.doc} · {a.kind}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Section>
        </aside>
      </div>
    </>
  );
}
