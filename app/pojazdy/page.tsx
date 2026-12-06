import Link from "next/link";
import VehicleList from "@/components/fleet/VehicleList";

export default function PojazdyPage() {
  return (
    <>
      <header className="mb-10 flex flex-wrap items-end justify-between gap-6">
        <div>
          <p className="font-mono text-[12px] uppercase tracking-[0.08em] text-ink-2">Rejestr</p>
          <h1 className="font-display mt-2 text-[36px] font-extralight leading-none">Pojazdy <span className="font-extrabold">w trasie</span></h1>
        </div>
        <Link href="/pojazdy/nowy" className="font-mono text-[12px] uppercase tracking-[0.08em] underline decoration-signal decoration-2 underline-offset-8">+ Nowy pojazd</Link>
      </header>
      <VehicleList />
    </>
  );
}
