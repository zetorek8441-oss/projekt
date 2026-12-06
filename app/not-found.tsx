import Link from "next/link";

export default function NotFound() {
  return (
    <div className="border-t-2 border-signal py-12">
      <p className="font-mono text-[12px] uppercase tracking-[0.08em] text-ink-2">Błąd 404</p>
      <h1 className="font-display mt-3 text-[36px] font-extrabold leading-none">Nie znaleziono pojazdu.</h1>
      <Link href="/pojazdy" className="mt-8 inline-block font-mono text-[12px] uppercase tracking-[0.08em] underline decoration-signal underline-offset-8">← Wróć do listy</Link>
    </div>
  );
}
