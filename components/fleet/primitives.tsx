// Shared presentational pieces. Built on Tailwind with the tokens in app/globals.css.
import type { ReactNode } from "react";

export const inputClass =
  "mt-1 w-full border-b border-ink bg-transparent px-0 py-2 font-body text-base text-ink outline-none focus:border-b-2 focus:border-signal disabled:opacity-50 aria-[invalid=true]:border-signal";

export const buttonClass =
  "inline-flex h-12 items-center justify-center border border-ink px-6 font-mono text-[12px] uppercase tracking-[0.08em] transition-colors hover:bg-ink hover:text-paper disabled:cursor-not-allowed disabled:opacity-40";

export const primaryButtonClass = `${buttonClass} bg-ink text-paper hover:bg-signal hover:border-signal`;

export function Field({ label, error, children }: { label: string; error?: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="font-mono text-[12px] uppercase tracking-[0.08em] text-ink-2">{label}</span>
      {children}
      {error ? (
        <span role="alert" className="mt-1 block font-body text-sm text-signal">{error}</span>
      ) : null}
    </label>
  );
}

const statusLabel: Record<string, string> = { aktywny: "Aktywny", serwis: "W serwisie", wycofany: "Wycofany" };

export function StatusBadge({ status }: { status: string }) {
  return (
    <span
      className={`inline-block border px-2 py-0.5 font-mono text-[12px] uppercase tracking-[0.08em] ${
        status === "serwis" ? "border-signal text-signal" : status === "wycofany" ? "border-ink-2 text-ink-2 line-through" : "border-ink"
      }`}
    >
      {statusLabel[status] ?? status}
    </span>
  );
}

export function SkeletonRows({ rows = 5 }: { rows?: number }) {
  return (
    <div role="status" aria-label="Ładowanie" className="space-y-0">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="flex h-12 items-center gap-4 border-b border-ink/15">
          <div className="skeleton h-4 w-24" />
          <div className="skeleton h-4 flex-1" />
          <div className="skeleton h-4 w-20" />
        </div>
      ))}
    </div>
  );
}

export function EmptyState({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="border-t border-ink py-16">
      <p className="font-display text-4xl font-extralight leading-none">{title}</p>
      {children ? <div className="mt-4 font-body text-ink-2">{children}</div> : null}
    </div>
  );
}

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div role="alert" className="border-t-2 border-signal py-8">
      <p className="font-display text-3xl font-extrabold leading-none text-signal">Nie udało się wczytać danych.</p>
      <p className="mt-3 font-body text-ink-2">{message}</p>
      {onRetry ? (
        <button type="button" onClick={onRetry} className={`${buttonClass} mt-6`}>Spróbuj ponownie</button>
      ) : null}
    </div>
  );
}
