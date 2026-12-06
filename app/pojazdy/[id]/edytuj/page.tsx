import { notFound } from "next/navigation";
import VehicleForm from "@/components/fleet/VehicleForm";
import { getVehicle } from "@/lib/vehicles";


export default async function EdytujPojazdPage({ params }: { params: Promise<{ id: string }> }) {
  const id = Number((await params).id);
  const v = Number.isInteger(id) && id > 0 ? getVehicle(id) : null;
  if (!v) notFound();
  return (
    <>
      <p className="font-mono text-[12px] uppercase tracking-[0.08em] text-ink-2">Pojazdy / {v.plate} / edycja</p>
      <h1 className="font-display mb-10 mt-2 text-[36px] font-extralight leading-none">Edytuj <span className="font-extrabold">{v.plate}</span></h1>
      <VehicleForm mode="edit" vehicle={v} />
    </>
  );
}
