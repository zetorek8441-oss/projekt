// Shared presentational pieces. Built on Tailwind with the tokens in app/globals.css.
import Link from "next/link";
import type { ReactNode } from "react";
import { daysUntil, fmtDate } from "@/lib/format";
import { STATUS_LABELS } from "@/lib/schema";
import { Icon, type IconName } from "./icons";

export const card = "rounded-xl bg-card shadow-[0_1px_2px_rgba(16,24,40,0.06)] ring-1 ring-line";

export const inputClass =
  "mt-1.5 min-h-10 w-full rounded-lg border border-line bg-white px-3 py-2 text-[15px] text-ink outline-none transition focus:border-brand focus:ring-2 focus:ring-brand/25 disabled:opacity-50 aria-[invalid=true]:border-danger aria-[invalid=true]:ring-2 aria-[invalid=true]:ring-danger/15";

const btn = "inline-flex h-10 items-center justify-center gap-2 rounded-lg px-4 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-50";
export const buttonClass = `${btn} border border-line bg-white text-ink shadow-sm hover:bg-page`;
export const primaryButtonClass = `${btn} bg-brand text-white shadow-sm hover:bg-brand-dark`;
export const dangerButtonClass = `${btn} border border-danger/40 bg-white text-danger hover:bg-danger-bg`;
export const eyebrow = "text-xs font-semibold uppercase tracking-wide text-ink-2";

export function PageHeader({ eyebrow: top, title, children }: { eyebrow?: string; title: ReactNode; children?: ReactNode }) {
  return (
    <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        {top ? <p className="text-sm text-ink-2">{top}</p> : null}
        <h1 className="break-words text-2xl font-bold leading-tight sm:text-[28px]">{title}</h1>
      </div>
      {children}
    </header>
  );
}

export function SectionTitle({ icon, children, count }: { icon: IconName; children: ReactNode; count?: number }) {
  return (
    <h2 className="mb-3 flex items-center gap-2 text-base font-semibold text-ink">
      <Icon name={icon} className="h-[18px] w-[18px] text-ink-2" />
      {children}
      {count !== undefined ? <span className="rounded-full bg-mute-bg px-2 py-0.5 text-xs font-semibold text-mute">{count}</span> : null}
    </h2>
  );
}

export function Field({ label, error, children }: { label: string; error?: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="text-sm font-medium text-ink">{label}</span>
      {children}
      {error ? <span role="alert" className="mt-1 block text-sm text-danger">{error}</span> : null}
    </label>
  );
}

export type Tone = "danger" | "warn" | "ok" | "info" | "mute";
const PILL: Record<Tone, string> = {
  danger: "bg-danger-bg text-danger",
  warn: "bg-warn-bg text-warn",
  ok: "bg-ok-bg text-ok",
  info: "bg-brand-bg text-brand-dark",
  mute: "bg-mute-bg text-mute",
};
export const TILE: Record<Tone, string> = PILL;

export function Pill({ tone, children, strike }: { tone: Tone; children: ReactNode; strike?: boolean }) {
  return (
    <span className={`inline-block whitespace-nowrap rounded-md px-2 py-0.5 text-xs font-semibold ${PILL[tone]} ${strike ? "line-through" : ""}`}>
      {children}
    </span>
  );
}

const STATUS_TONE: Record<string, Tone> = {
  nowe: "warn", przydzielone: "info", w_trasie: "ok", dostarczone: "mute", anulowane: "mute",
  sprawny: "ok", serwis: "warn", wycofany: "mute",
  aktywny: "ok", urlop: "warn", nieaktywny: "mute",
};
export const statusTone = (s: string): Tone => STATUS_TONE[s] ?? "mute";

export function StatusBadge({ status }: { status: string }) {
  return <Pill tone={statusTone(status)} strike={status === "anulowane"}>{STATUS_LABELS[status] ?? status}</Pill>;
}

// Document deadline: tone and label depend on how many days are left.
export function deadline(days: number): { tone: Tone; label: string } {
  if (days < 0) return { tone: "danger", label: "Przeterminowane" };
  if (days <= 7) return { tone: "danger", label: "Pilne" };
  return { tone: "warn", label: "Wkrótce" };
}

export function Expiry({ date }: { date: string | null }) {
  if (!date) return <span>—</span>;
  const d = daysUntil(date);
  const cls = d <= 7 ? "font-semibold text-danger" : d <= 30 ? "font-semibold text-warn" : "";
  return (
    <span className={cls}>
      {fmtDate(date)}
      {d < 0 ? " · po terminie" : d <= 30 ? ` · za ${d} dni` : ""}
    </span>
  );
}

// One list row styled as a card: icon tile, title + subtitle, optional middle column, right-aligned figures, pill.
export function RowCard(props: {
  href: string; icon: IconName; tone: Tone; title: ReactNode; subtitle?: ReactNode;
  meta?: ReactNode; right?: ReactNode; rightSub?: ReactNode; pill?: ReactNode; index?: number; titleText?: string;
}) {
  return (
    <Link
      href={props.href}
      className={`${card} rise flex items-center gap-4 p-4 transition hover:shadow-md hover:ring-brand/30`}
      style={{ ["--i" as string]: props.index ?? 0 }}
    >
      <span className={`grid h-11 w-11 shrink-0 place-items-center rounded-lg ${TILE[props.tone]}`}><Icon name={props.icon} /></span>
      <span className="min-w-0 flex-1">
        <span className="block truncate font-semibold" title={props.titleText}>{props.title}</span>
        {props.subtitle ? <span className="block truncate text-sm text-ink-2">{props.subtitle}</span> : null}
      </span>
      {props.meta ? <span className="hidden w-52 shrink-0 text-sm md:block">{props.meta}</span> : null}
      {props.right ? (
        <span className="hidden shrink-0 text-right text-sm sm:block">
          <span className="block font-semibold">{props.right}</span>
          {props.rightSub ? <span className="block text-ink-2">{props.rightSub}</span> : null}
        </span>
      ) : null}
      {props.pill ? <span className="shrink-0">{props.pill}</span> : null}
    </Link>
  );
}

export function SkeletonRows({ rows = 5 }: { rows?: number }) {
  return (
    <div role="status" aria-label="Ładowanie" className="space-y-3">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className={`${card} flex h-[76px] items-center gap-4 p-4`}>
          <div className="skeleton h-11 w-11 rounded-lg" />
          <div className="flex-1 space-y-2">
            <div className="skeleton h-4 w-1/3 rounded" />
            <div className="skeleton h-3 w-1/2 rounded" />
          </div>
          <div className="skeleton h-6 w-20 rounded" />
        </div>
      ))}
    </div>
  );
}

export function EmptyState({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className={`${card} px-6 py-12 text-center`}>
      <p className="text-lg font-semibold">{title}</p>
      {children ? <div className="mt-2 text-ink-2">{children}</div> : null}
    </div>
  );
}

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div role="alert" className="rounded-xl bg-danger-bg p-6 ring-1 ring-danger/20">
      <p className="text-lg font-semibold text-danger">Nie udało się wczytać danych.</p>
      <p className="mt-1 text-ink-2">{message}</p>
      {onRetry ? <button type="button" onClick={onRetry} className={`${buttonClass} mt-4`}>Spróbuj ponownie</button> : null}
    </div>
  );
}

// Confirmation for destructive actions.
export function ConfirmDialog(props: {
  title: string; text: string; confirmLabel: string; busy: boolean; error?: string;
  onConfirm: () => void; onCancel: () => void;
}) {
  return (
    <div role="dialog" aria-modal="true" aria-labelledby="dlg-title" className="fixed inset-0 z-50 flex items-center justify-center bg-nav/60 p-4">
      <div className="w-full max-w-md rounded-xl bg-card p-6 shadow-2xl">
        <h2 id="dlg-title" className="text-xl font-bold">{props.title}</h2>
        <p className="mt-2 text-ink-2">{props.text}</p>
        {props.error ? <p role="alert" className="mt-3 text-danger">{props.error}</p> : null}
        <div className="mt-6 flex flex-wrap justify-end gap-3">
          <button type="button" onClick={props.onCancel} disabled={props.busy} className={buttonClass}>Anuluj</button>
          <button type="button" onClick={props.onConfirm} disabled={props.busy} className="inline-flex h-10 items-center rounded-lg bg-danger px-4 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-50">
            {props.busy ? "Proszę czekać…" : props.confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
