import type { Metadata } from "next";
import Link from "next/link";
import { Fraunces, Hanken_Grotesk, Martian_Mono } from "next/font/google";
import "./globals.css";

const fraunces = Fraunces({ subsets: ["latin", "latin-ext"], weight: ["200", "800"], variable: "--font-fraunces", display: "swap" });
const hanken = Hanken_Grotesk({ subsets: ["latin", "latin-ext"], weight: ["300", "500"], variable: "--font-hanken", display: "swap" });
const martian = Martian_Mono({ subsets: ["latin", "latin-ext"], weight: ["400", "700"], variable: "--font-martian", display: "swap" });

export const metadata: Metadata = {
  title: "Flota Samochodowa — dyspozytura",
  description: "Spedycja międzynarodowa: zlecenia transportowe, pojazdy ciężarowe, kierowcy i terminy dokumentów.",
};

const NAV = [
  { href: "/", label: "Pulpit" },
  { href: "/zlecenia", label: "Zlecenia" },
  { href: "/pojazdy", label: "Pojazdy" },
  { href: "/kierowcy", label: "Kierowcy" },
];

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="pl" className={`${fraunces.variable} ${hanken.variable} ${martian.variable}`}>
      <body className="min-h-screen antialiased">
        <div className="mx-auto flex min-h-screen max-w-[1280px] flex-col lg:flex-row">
          <aside className="px-6 py-6 lg:w-64 lg:shrink-0 lg:border-r lg:border-ink lg:py-12">
            <Link href="/" className="font-display text-3xl font-extrabold leading-[0.95]">
              Flota<br />Samochodowa
            </Link>
            <p className="mt-2 font-mono text-[12px] uppercase tracking-[0.08em] text-ink-2">Dyspozytura · transport międzynarodowy</p>
            <nav aria-label="Główne" className="mt-6 flex flex-wrap gap-x-6 gap-y-2 font-mono text-[12px] uppercase tracking-[0.08em] lg:mt-10 lg:flex-col lg:gap-3">
              {NAV.map((n) => <Link key={n.href} href={n.href} className="hover:text-signal">{n.label}</Link>)}
              <Link href="/zlecenia/nowy" className="text-signal underline decoration-2 underline-offset-8">+ Nowe zlecenie</Link>
            </nav>
          </aside>
          <main className="min-w-0 flex-1 px-6 pb-16 pt-4 lg:px-12 lg:py-12">{children}</main>
        </div>
      </body>
    </html>
  );
}
