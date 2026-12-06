import Link from "next/link";
import { notFound } from "next/navigation";
import DeleteVehicleButton from "@/components/fleet/DeleteVehicleButton";
import VehicleTrips from "@/components/fleet/VehicleTrips";
import { StatusBadge, buttonClass } from "@/components/fleet/primitives";
import { COUNTRIES } from "@/lib/validation";
import { getVehicle, listTrips } from "@/lib/vehicles";


export default async function PojazdPage({ params }: { params: Promise<{ id: string }> }) {
  const id = Number((await params).id);
  const v = Number.isInteger(id) && id > 0 ? getVehicle(id) : null;
  if (!v) notFound();
  const trips = listTrips(v.id);
  const rows: [string, string][] = [
    ["Marka / model", `${v.make} ${v.model}`],
    ["Rok", String(v.year)],
    ["VIN", v.vin],
    ["Kraj", COUNTRIES[v.country] ?? v.country],
    ["Paliwo", v.fuel],
    ["Przebieg", `${v.mileage.toLocaleString("pl-PL")} km`],
    ["OC ważne do", v.insuranceUntil],
  ];

  return (
    <>
      <p className="font-mono text-[12px] uppercase tracking-[0.08em] text-ink-2">
        <Link href="/pojazdy" className="hover:text-signal">Pojazdy</Link> / {v.plate}
      </p>
      <div className="mb-12 mt-3 flex flex-wrap items-end justify-between gap-6">
        <h1 className="font-display text-[36px] font-extrabold leading-none">{v.plate}</h1>
        <StatusBadge status={v.status} />
      </div>

      <dl className="grid max-w-[640px] gap-x-8 sm:grid-cols-2">
        {rows.map(([k, val], i) => (
          <div key={k} className="rise border-t border-ink/15 py-3" style={{ ["--i" as string]: i }}>
            <dt className="font-mono text-[12px] uppercase tracking-[0.08em] text-ink-2">{k}</dt>
            <dd className={`mt-1 font-body text-base ${k === "VIN" || k === "OC ważne do" ? "font-mono text-sm" : ""}`}>{val}</dd>
          </div>
        ))}
      </dl>

      <div className="mt-10 flex flex-wrap gap-4">
        <Link href={`/pojazdy/${v.id}/edytuj`} className={buttonClass}>Edytuj</Link>
        <DeleteVehicleButton id={v.id} plate={v.plate} />
      </div>

      <div className="mt-16 border-t-2 border-ink pt-8">
        <h2 className="font-display mb-8 text-[36px] font-extralight leading-none">Przejazdy <span className="font-extrabold">({trips.length})</span></h2>
        <VehicleTrips vehicleId={v.id} initial={trips} />
      </div>
    </>
  );
}
