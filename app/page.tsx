import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { Icon, type IconName } from "@/components/fleet/icons";
import { PageHeader, Pill, RowCard, SectionTitle, SkeletonRows, StatusBadge, card, deadline, primaryButtonClass, type Tone } from "@/components/fleet/primitives";
import { fmtDate, fmtMoney, fmtShort } from "@/lib/format";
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

function OrderCard({ o, index, cta }: { o: Row; index: number; cta?: string }) {
  const unassigned = !o.vehiclePlate;
  return (
    <li>
      <RowCard
        href={`/zlecenia/${o.id}`}
        index={index}
        icon="route"
        tone={o.status === "w_trasie" ? "ok" : unassigned ? "warn" : "info"}
        title={route(o)}
        titleText={route(o)}
        subtitle={`${o.orderNo} · ${o.client}${o.vehiclePlate ? ` · ${o.vehiclePlate} / ${o.driverName}` : ""}`}
        right={`${fmtShort(String(o.loadDate))} → ${fmtShort(String(o.unloadDate))}`}
        rightSub={fmtMoney(Number(o.price), String(o.currency))}
        pill={cta ? <span className="text-sm font-semibold text-brand">{cta}</span> : <StatusBadge status={String(o.status)} />}
      />
    </li>
  );
}

function Empty({ children }: { children: React.ReactNode }) {
  return <p className={`${card} px-5 py-6 text-ink-2`}>{children}</p>;
}

async function Dashboard() {
  await connection(); // always render per request: the numbers change all day
  const s = dashboard();
  const date = new Intl.DateTimeFormat("pl-PL", { weekday: "long", day: "numeric", month: "long", year: "numeric" }).format(new Date());

  const kpis: { label: string; value: React.ReactNode; note: string; icon: IconName; tone: Tone; href: string }[] = [
    { label: "Do przydzielenia", value: s.counts.nowe, note: "zleceń bez pojazdu lub kierowcy", icon: "alert", tone: s.counts.nowe > 0 ? "warn" : "ok", href: "/zlecenia" },
    { label: "W trasie", value: s.counts.w_trasie, note: `${s.counts.przydzielone} czeka na wyjazd`, icon: "route", tone: "ok", href: "/zlecenia" },
    { label: "Wolne zestawy", value: `${s.vehicles.free} / ${s.vehicles.ready}`, note: `wolnych kierowców: ${s.drivers.free} / ${s.drivers.ready}`, icon: "truck", tone: "info", href: "/pojazdy" },
    { label: "Przychód, 30 dni", value: s.revenue.length ? s.revenue.map((r) => fmtMoney(r.total, r.currency)).join(" + ") : "0", note: "dostarczone zlecenia", icon: "wallet", tone: "info", href: "/zlecenia" },
  ];
  const tile: Record<Tone, string> = { warn: "bg-warn-bg text-warn", ok: "bg-ok-bg text-ok", info: "bg-brand-bg text-brand", danger: "bg-danger-bg text-danger", mute: "bg-mute-bg text-mute" };

  return (
    <>
      <PageHeader eyebrow={date} title="Pulpit dyspozytora">
        <Link href="/zlecenia/nowy" className={primaryButtonClass}>
          <Icon name="plus" className="h-4 w-4" /> Nowe zlecenie
        </Link>
      </PageHeader>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kpis.map((k, i) => (
          <Link key={k.label} href={k.href} className={`${card} rise flex items-start gap-3 p-4 transition hover:shadow-md hover:ring-brand/30`} style={{ ["--i" as string]: i }}>
            <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-lg ${tile[k.tone]}`}><Icon name={k.icon} /></span>
            <span className="min-w-0">
              <span className="block text-sm text-ink-2">{k.label}</span>
              <span className="block break-words text-2xl font-bold leading-tight">{k.value}</span>
              <span className="block text-sm text-ink-2">{k.note}</span>
            </span>
          </Link>
        ))}
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-[minmax(0,1fr)_390px]">
        <div className="space-y-8">
          <section>
            <SectionTitle icon="alert" count={s.counts.nowe}>Do przydzielenia</SectionTitle>
            {s.unassigned.length === 0 ? <Empty>Wszystkie zlecenia mają pojazd i kierowcę.</Empty> : <ul className="space-y-3">{s.unassigned.map((o, i) => <OrderCard key={String(o.id)} o={o} index={i} cta="Przydziel →" />)}</ul>}
          </section>
          <section>
            <SectionTitle icon="route" count={s.counts.w_trasie}>W trasie</SectionTitle>
            {s.onRoad.length === 0 ? <Empty>Żaden zestaw nie jest teraz w trasie.</Empty> : <ul className="space-y-3">{s.onRoad.map((o, i) => <OrderCard key={String(o.id)} o={o} index={i} />)}</ul>}
          </section>
          <section>
            <SectionTitle icon="calendar" count={s.counts.przydzielone}>Najbliższe wyjazdy</SectionTitle>
            {s.upcoming.length === 0 ? <Empty>Brak przydzielonych zleceń czekających na wyjazd.</Empty> : <ul className="space-y-3">{s.upcoming.map((o, i) => <OrderCard key={String(o.id)} o={o} index={i} />)}</ul>}
          </section>
        </div>

        <aside>
          <SectionTitle icon="doc" count={s.alerts.length}>Dokumenty</SectionTitle>
          {s.alerts.length === 0 ? (
            <Empty>Żaden dokument nie wygasa w ciągu 30 dni.</Empty>
          ) : (
            <ul className="space-y-3">
              {s.alerts.map((a, i) => {
                const d = deadline(a.days);
                return (
                  <li key={`${a.href}${a.doc}`}>
                    <RowCard
                      href={a.href}
                      index={i}
                      icon={a.kind === "pojazd" ? "truck" : "users"}
                      tone={d.tone}
                      title={a.name}
                      subtitle={`${a.doc} · ${a.kind}`}
                      right={<span className={d.tone === "danger" ? "text-danger" : "text-warn"}>{fmtDate(a.date)}</span>}
                      rightSub={a.days < 0 ? `${-a.days} dni temu` : `za ${a.days} dni`}
                      pill={<Pill tone={d.tone}>{d.label}</Pill>}
                    />
                  </li>
                );
              })}
            </ul>
          )}
        </aside>
      </div>
    </>
  );
}
