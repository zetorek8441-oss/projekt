import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import DeleteButton from "@/components/fleet/DeleteButton";
import ResourceList from "@/components/fleet/ResourceList";
import StatusActions from "@/components/fleet/StatusActions";
import { Expiry, StatusBadge, buttonClass, eyebrow } from "@/components/fleet/primitives";
import { fmtDate, fmtMoney, fmtNum } from "@/lib/format";
import { repos } from "@/lib/repos";
import { bySlug, labelOf, type FieldDef } from "@/lib/schema";

type Row = Record<string, string | number | null>;

function value(f: FieldDef, r: Row) {
  const v = r[f.name];
  if (f.kind === "ref") {
    const href = f.ref === "vehicles" ? `/pojazdy/${v}` : `/kierowcy/${v}`;
    const text = f.ref === "vehicles" ? r.vehiclePlate : r.driverName;
    return v ? <Link href={href} className="underline decoration-signal underline-offset-4 hover:text-signal">{String(text)}</Link> : <span className="text-signal">Nieprzydzielone</span>;
  }
  if (f.name === "status") return <StatusBadge status={String(v)} />;
  if (f.name === "price") return <span className="font-mono">{fmtMoney(Number(v), String(r.currency))}</span>;
  if (f.kind === "date") return f.name.endsWith("Until") ? <Expiry date={String(v)} /> : <span className="font-mono text-sm">{fmtDate(String(v))}</span>;
  if (f.kind === "number") return <span className="font-mono">{v === null ? "—" : fmtNum(Number(v))}</span>;
  if (f.kind === "select") return labelOf(f, v);
  return <span className="break-words">{String(v || "—")}</span>;
}

export default async function DetailPage({ params }: { params: Promise<{ res: string; id: string }> }) {
  const p = await params;
  await connection(); // dates (document expiry) must be computed per request
  const res = bySlug(p.res);
  const id = Number(p.id);
  const row = res && Number.isInteger(id) && id > 0 ? repos[res.key].get(id) : null;
  if (!res || !row) notFound();

  const isOrder = res.key === "orders";
  const title = isOrder ? `${row.loadPlace} → ${row.unloadPlace}` : String(row.plate ?? row.name);
  const groups = [...new Set(res.fields.map((f) => f.group))];

  return (
    <>
      <p className={eyebrow}>
        <Link href={`/${res.slug}`} className="hover:text-signal">{res.plural}</Link> / {String(row.orderNo ?? row.plate ?? row.name)}
      </p>
      <div className="mb-8 mt-3 flex flex-wrap items-end justify-between gap-4">
        <h1 className="break-words font-display text-[36px] font-extrabold leading-none">{title}</h1>
        <StatusBadge status={String(row.status)} />
      </div>
      {isOrder ? <p className="mb-8 max-w-[60ch] break-words font-body text-ink-2">{String(row.client)} · {String(row.cargo)}</p> : null}

      <div className="mb-12 flex flex-wrap items-start gap-x-8 gap-y-4 border-y border-ink py-6">
        {isOrder ? <StatusActions id={id} status={String(row.status)} /> : null}
        <div className="flex gap-4 sm:ml-auto">
          <Link href={`/${res.slug}/${id}/edytuj`} className={buttonClass}>Edytuj</Link>
          <DeleteButton slug={res.slug} id={id} name={String(row.orderNo ?? row.plate ?? row.name)} />
        </div>
      </div>

      <div className="grid max-w-[900px] gap-x-12 gap-y-10 md:grid-cols-2">
        {groups.map((g) => (
          <section key={g}>
            <h2 className="border-t border-ink pt-3 font-display text-2xl font-extrabold">{g}</h2>
            <dl className="mt-2">
              {res.fields.filter((f) => f.group === g && f.name !== "currency").map((f) => (
                <div key={f.name} className="border-b border-ink/15 py-3">
                  <dt className={eyebrow}>{f.label}</dt>
                  <dd className="mt-1">{value(f, row)}</dd>
                </div>
              ))}
            </dl>
          </section>
        ))}
      </div>

      {isOrder ? null : (
        <section className="mt-16">
          <h2 className="mb-4 border-t-2 border-ink pt-3 font-display text-3xl font-extralight leading-none">Zlecenia <span className="font-extrabold">{res.key === "vehicles" ? "tego pojazdu" : "tego kierowcy"}</span></h2>
          <ResourceList resource="orders" compact preset={res.key === "vehicles" ? { vehicleId: id } : { driverId: id }} />
        </section>
      )}
    </>
  );
}
