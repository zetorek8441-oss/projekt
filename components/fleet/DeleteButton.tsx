"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { notify } from "./Toaster";
import { ConfirmDialog, dangerButtonClass } from "./primitives";

// Destructive action: always goes through a confirmation dialog.
export default function DeleteButton({ slug, id, name }: { slug: string; id: number; name: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function confirm() {
    setBusy(true);
    setError("");
    const r = await fetch(`/api/${slug === "pojazdy" ? "vehicles" : slug === "kierowcy" ? "drivers" : "orders"}/${id}`, { method: "DELETE" });
    if (r.ok || r.status === 404) {
      notify("Usunięto");
      router.push(`/${slug}`);
      router.refresh();
      return;
    }
    const body = await r.json().catch(() => ({}));
    setError(body.error ?? "Nie udało się usunąć.");
    setBusy(false);
  }

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className={dangerButtonClass}>Usuń</button>
      {open ? (
        <ConfirmDialog
          title={`Usunąć ${name}?`}
          text="Tej operacji nie da się cofnąć. Zakończone zlecenia pozostaną w historii."
          confirmLabel="Tak, usuń"
          busy={busy}
          error={error}
          onConfirm={confirm}
          onCancel={() => setOpen(false)}
        />
      ) : null}
    </>
  );
}
