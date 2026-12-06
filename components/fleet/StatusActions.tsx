"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { notify } from "./Toaster";
import { ConfirmDialog, buttonClass, primaryButtonClass } from "./primitives";

const MESSAGES: Record<string, string> = {
  w_trasie: "Zlecenie wyjechało w trasę",
  dostarczone: "Zlecenie dostarczone",
  anulowane: "Zlecenie anulowane",
  nowe: "Zlecenie otwarte ponownie",
};

// Dispatcher's one-click workflow for an order: assign -> depart -> deliver (or cancel).
export default function StatusActions({ id, status }: { id: number; status: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [confirmCancel, setConfirmCancel] = useState(false);

  async function go(next: string) {
    setBusy(true);
    setError("");
    const r = await fetch(`/api/orders/${id}/status`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: next }),
    });
    if (r.ok) {
      notify(MESSAGES[next] ?? "Zapisano");
      setConfirmCancel(false);
      router.refresh();
    } else {
      const body = await r.json().catch(() => ({}));
      setConfirmCancel(false);
      setError([body.error, ...Object.values(body.errors ?? {})].filter(Boolean).join(" "));
    }
    setBusy(false);
  }

  if (status === "dostarczone") return <p className="font-medium text-ok">Zlecenie zrealizowane i zamknięte.</p>;

  return (
    <div>
      <div className="flex flex-wrap gap-3">
        {status === "nowe" ? <Link href={`/zlecenia/${id}/edytuj`} className={primaryButtonClass}>Przydziel pojazd i kierowcę</Link> : null}
        {status === "przydzielone" ? <button type="button" disabled={busy} onClick={() => go("w_trasie")} className={primaryButtonClass}>Wyjazd — w trasie</button> : null}
        {status === "w_trasie" ? <button type="button" disabled={busy} onClick={() => go("dostarczone")} className={primaryButtonClass}>Oznacz jako dostarczone</button> : null}
        {status === "anulowane" ? <button type="button" disabled={busy} onClick={() => go("nowe")} className={primaryButtonClass}>Otwórz ponownie</button> : null}
        {status !== "anulowane" ? <button type="button" disabled={busy} onClick={() => setConfirmCancel(true)} className={buttonClass}>Anuluj zlecenie</button> : null}
      </div>
      {error ? <p role="alert" className="mt-3 rounded-lg bg-danger-bg px-4 py-3 text-danger">{error}</p> : null}
      {confirmCancel ? (
        <ConfirmDialog
          title="Anulować zlecenie?"
          text="Pojazd i kierowca zostaną zwolnieni. Zlecenie można później otworzyć ponownie."
          confirmLabel="Tak, anuluj"
          busy={busy}
          onConfirm={() => go("anulowane")}
          onCancel={() => setConfirmCancel(false)}
        />
      ) : null}
    </div>
  );
}
