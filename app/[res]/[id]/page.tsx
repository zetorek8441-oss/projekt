import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import DeleteButton from "@/components/fleet/DeleteButton";
import ResourceList from "@/components/fleet/ResourceList";
import StatusActions from "@/components/fleet/StatusActions";
import { Expiry, SectionTitle, StatusBadge, buttonClass, card } from "@/components/fleet/primitives";
import { fmtDate, fmtMoney, fmtNum } from "@/lib/format";
import { repos } from "@/lib/repos";
import { bySlug, labelOf, type FieldDef } from "@/lib/schema";

type Row = Record<string, string | number | null>;

function value(f: FieldDef, r: Row) {
  const v = r[f.name];
  if (f.kind === "ref") {
    const href = f.ref === "vehicles" ? `/pojazdy/${v}` : `/kierowcy/${v}`;
    const text = f.ref === "vehicles" ? r.vehiclePlate : r.driverName;
    return v ? <Link href={href} className="font-medium text-brand hover:underline">{String(text)}</Link> : <span className="font-medium text-warn">Nieprzydzielone</span>;
  }
  if (f.name === "status") return <StatusBadge status={String(v)} />;
  if (f.name === "price") return fmtMoney(Number(v), String(r.currency));
  if (f.kind === "date") return f.name.endsWith("Until") ? <Expiry date={String(v)} /> : fmtDate(String(v));
  if (f.kind === "number") return v === null ? "—" : fmtNum(Number(v));
  if (f.kind === "select") return labelOf(f, v);
  return <span className="break-words">{String(v || "—")}</span>;
}

export default async function DetailPage({ params }: { params: Promise<{ res: string; id: string }> }) {
  const p = await params;
  const res = bySlug(p.res);
  const id = Number(p.id);
  await connection(); // dates (document expiry) must be computed per request
  const row = res && Number.isInteger(id) && id > 0 ? repos[res.key].get(id) : null;
  if (!res || !row) notFound();

  const isOrder = res.key === "orders";
  const code = String(row.orderNo ?? row.plate ?? row.name);
  const title = isOrder ? `${row.loadPlace} → ${row.unloadPlace}` : String(row.plate ?? row.name);
  const groups = [...new Set(res.fields.map((f) => f.group))];

  return (
    <>
      <p className="mb-1 text-sm text-ink-2">
        <Link href={`/${res.slug}`} className="hover:text-brand hover:underline">{res.plural}</Link> / {code}
      </p>
      <div className="mb-2 flex flex-wrap items-center gap-3">
        <h1 className="break-words text-2xl font-bold leading-tight sm:text-[28px]">{title}</h1>
        <StatusBadge status={String(row.status)} />
      </div>
      {isOrder ? <p className="mb-5 max-w-[70ch] break-words text-ink-2">{String(row.client)} · {String(row.cargo)}</p> : <div className="mb-5" />}

      <div className={`${card} mb-6 flex flex-wrap items-center gap-x-6 gap-y-3 p-4`}>
        {isOrder ? <StatusActions id={id} status={String(row.status)} /> : <p className="text-ink-2">Dane i terminy dokumentów.</p>}
        <div className="flex gap-3 sm:ml-auto">
          <Link href={`/${res.slug}/${id}/edytuj`} className={buttonClass}>Edytuj</Link>
          <DeleteButton slug={res.slug} id={id} name={code} />
        </div>
      </div>

      <div className="grid gap-5 md:grid-cols-2">
        {groups.map((g) => (
          <section key={g} className={`${card} p-5`}>
            <h2 className="mb-1 text-base font-bold">{g}</h2>
            <dl>
              {res.fields.filter((f) => f.group === g && f.name !== "currency").map((f) => (
                <div key={f.name} className="flex flex-wrap justify-between gap-x-4 gap-y-0.5 border-b border-line py-2.5 last:border-b-0">
                  <dt className="text-sm text-ink-2">{f.label}</dt>
                  <dd className="min-w-0 text-right font-medium">{value(f, row)}</dd>
                </div>
              ))}
            </dl>
          </section>
        ))}
      </div>

      {isOrder ? null : (
        <section className="mt-8">
          <SectionTitle icon="route">Zlecenia {res.key === "vehicles" ? "tego pojazdu" : "tego kierowcy"}</SectionTitle>
          <ResourceList resource="orders" compact preset={res.key === "vehicles" ? { vehicleId: id } : { driverId: id }} />
        </section>
      )}
    </>
  );
}
