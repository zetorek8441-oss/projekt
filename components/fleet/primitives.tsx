// Shared presentational pieces. Built on Tailwind with the tokens in app/globals.css.
import type { ReactNode } from "react";
import { daysUntil, fmtDate } from "@/lib/format";
import { STATUS_LABELS } from "@/lib/schema";

export const inputClass =
  "mt-1 w-full border-b border-ink bg-transparent px-0 py-2 font-body text-base text-ink outline-none focus:border-b-2 focus:border-signal disabled:opacity-50 aria-[invalid=true]:border-signal";

export const buttonClass =
  "inline-flex h-12 items-center justify-center border border-ink px-6 font-mono text-[12px] uppercase tracking-[0.08em] transition-colors hover:bg-ink hover:text-paper disabled:cursor-not-allowed disabled:opacity-40";

export const primaryButtonClass = `${buttonClass} bg-ink text-paper hover:bg-signal hover:border-signal`;
export const dangerButtonClass = `${buttonClass} border-signal bg-signal text-paper hover:bg-ink hover:border-ink`;
export const eyebrow = "font-mono text-[12px] uppercase tracking-[0.08em] text-ink-2";

export function Field({ label, error, children }: { label: string; error?: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className={eyebrow}>{label}</span>
      {children}
      {error ? <span role="alert" className="mt-1 block font-body text-sm text-signal">{error}</span> : null}
    </label>
  );
}

const TONE: Record<string, string> = {
  nowe: "border-signal text-signal",
  przydzielone: "border-ink",
  w_trasie: "border-ink bg-ink text-paper",
  dostarczone: "border-ink-2 text-ink-2",
  anulowane: "border-ink-2 text-ink-2 line-through",
  sprawny: "border-ink",
  serwis: "border-signal text-signal",
  wycofany: "border-ink-2 text-ink-2 line-through",
  aktywny: "border-ink",
  urlop: "border-signal text-signal",
  nieaktywny: "border-ink-2 text-ink-2 line-through",
};

export function StatusBadge({ status }: { status: string }) {
  return (
    <span className={`inline-block whitespace-nowrap border px-2 py-0.5 font-mono text-[12px] uppercase tracking-[0.08em] ${TONE[status] ?? "border-ink"}`}>
      {STATUS_LABELS[status] ?? status}
    </span>
  );
}

// Document expiry: plain date, or a warning when it is due within 30 days / overdue.
export function Expiry({ date }: { date: string | null }) {
  if (!date) return <span>—</span>;
  const d = daysUntil(date);
  return (
    <span className={`font-mono text-sm ${d <= 30 ? "text-signal" : ""} ${d < 0 ? "font-bold" : ""}`}>
      {fmtDate(date)}
      {d < 0 ? " · po terminie" : d <= 30 ? ` · za ${d} dni` : ""}
    </span>
  );
}

export function SkeletonRows({ rows = 5 }: { rows?: number }) {
  return (
    <div role="status" aria-label="Ładowanie">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="flex h-14 items-center gap-4 border-b border-ink/15">
          <div className="skeleton h-4 w-28" />
          <div className="skeleton h-4 flex-1" />
          <div className="skeleton h-4 w-20" />
        </div>
      ))}
    </div>
  );
}

export function EmptyState({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="border-t border-ink py-12">
      <p className="font-display text-3xl font-extralight leading-none">{title}</p>
      {children ? <div className="mt-4 font-body text-ink-2">{children}</div> : null}
    </div>
  );
}

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div role="alert" className="border-t-2 border-signal py-8">
      <p className="font-display text-3xl font-extrabold leading-none text-signal">Nie udało się wczytać danych.</p>
      <p className="mt-3 font-body text-ink-2">{message}</p>
      {onRetry ? <button type="button" onClick={onRetry} className={`${buttonClass} mt-6`}>Spróbuj ponownie</button> : null}
    </div>
  );
}

// Confirmation for destructive actions.
export function ConfirmDialog(props: {
  title: string; text: string; confirmLabel: string; busy: boolean; error?: string;
  onConfirm: () => void; onCancel: () => void;
}) {
  return (
    <div role="dialog" aria-modal="true" aria-labelledby="dlg-title" className="fixed inset-0 z-50 flex items-center justify-center bg-ink/50 p-6">
      <div className="w-full max-w-md bg-paper p-8 shadow-[0_24px_60px_-20px_rgba(23,24,26,0.4)]">
        <h2 id="dlg-title" className="font-display text-3xl font-extrabold leading-none">{props.title}</h2>
        <p className="mt-4 font-body text-ink-2">{props.text}</p>
        {props.error ? <p role="alert" className="mt-4 text-signal">{props.error}</p> : null}
        <div className="mt-8 flex flex-wrap gap-4">
          <button type="button" onClick={props.onConfirm} disabled={props.busy} className={dangerButtonClass}>
            {props.busy ? "Proszę czekać…" : props.confirmLabel}
          </button>
          <button type="button" onClick={props.onCancel} disabled={props.busy} className={buttonClass}>Anuluj</button>
        </div>
      </div>
    </div>
  );
}
