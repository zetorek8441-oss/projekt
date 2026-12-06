import VehicleForm from "@/components/fleet/VehicleForm";

export default function NowyPojazdPage() {
  return (
    <>
      <p className="font-mono text-[12px] uppercase tracking-[0.08em] text-ink-2">Rejestr / nowy</p>
      <h1 className="font-display mb-10 mt-2 text-[36px] font-extralight leading-none">Dodaj <span className="font-extrabold">pojazd</span></h1>
      <VehicleForm mode="create" />
    </>
  );
}
