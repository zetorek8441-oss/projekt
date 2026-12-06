"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { buttonClass } from "./primitives";

// Destructive action: always goes through a confirmation dialog.
export default function DeleteVehicleButton({ id, plate }: { id: number; plate: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function confirm() {
    setBusy(true);
    setError("");
    const res = await fetch(`/api/vehicles/${id}`, { method: "DELETE" });
    if (res.ok || res.status === 404) {
      router.push("/pojazdy");
      router.refresh();
    } else {
      setError("Nie udało się usunąć pojazdu.");
      setBusy(false);
    }
  }

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className={`${buttonClass} hover:border-signal hover:bg-signal`}>
        Usuń pojazd
      </button>
      {open ? (
        <div role="dialog" aria-modal="true" aria-labelledby="del-title" className="fixed inset-0 z-50 flex items-center justify-center bg-ink/50 p-6">
          <div className="w-full max-w-md bg-paper p-8 shadow-[0_24px_60px_-20px_rgba(23,24,26,0.4)]">
            <h2 id="del-title" className="font-display text-3xl font-extrabold leading-none">Usunąć {plate}?</h2>
            <p className="mt-4 font-body text-ink-2">Pojazd wraz z całą historią przejazdów zostanie trwale usunięty. Tej operacji nie da się cofnąć.</p>
            {error ? <p role="alert" className="mt-4 text-signal">{error}</p> : null}
            <div className="mt-8 flex flex-wrap gap-4">
              <button type="button" onClick={confirm} disabled={busy} className={`${buttonClass} border-signal bg-signal text-paper hover:bg-ink hover:border-ink`}>
                {busy ? "Usuwanie…" : "Tak, usuń"}
              </button>
              <button type="button" onClick={() => setOpen(false)} disabled={busy} className={buttonClass}>Anuluj</button>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
