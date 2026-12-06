import type { Metadata } from "next";
import Link from "next/link";
import { Fraunces, Hanken_Grotesk, Martian_Mono } from "next/font/google";
import "./globals.css";

const fraunces = Fraunces({ subsets: ["latin", "latin-ext"], weight: ["200", "800"], variable: "--font-fraunces", display: "swap" });
const hanken = Hanken_Grotesk({ subsets: ["latin", "latin-ext"], weight: ["300", "500"], variable: "--font-hanken", display: "swap" });
const martian = Martian_Mono({ subsets: ["latin", "latin-ext"], weight: ["400", "700"], variable: "--font-martian", display: "swap" });

export const metadata: Metadata = {
  title: "Flota Samochodowa",
  description: "Zarządzanie międzynarodową flotą pojazdów: rejestr, przejazdy, ubezpieczenia.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="pl" className={`${fraunces.variable} ${hanken.variable} ${martian.variable}`}>
      <body className="min-h-screen antialiased">
        <div className="mx-auto flex min-h-screen max-w-[1200px] flex-col lg:flex-row">
          <aside className="border-ink/80 px-6 py-8 lg:w-60 lg:shrink-0 lg:border-r lg:py-12">
            <Link href="/pojazdy" className="font-display text-3xl font-extrabold leading-[0.95]">
              Flota<br />Samochodowa
            </Link>
            <p className="mt-2 font-mono text-[12px] uppercase tracking-[0.08em] text-ink-2">Rejestr międzynarodowy</p>
            <nav className="mt-10 flex gap-6 font-mono text-[12px] uppercase tracking-[0.08em] lg:flex-col lg:gap-3">
              <Link href="/pojazdy" className="hover:text-signal">Pojazdy</Link>
              <Link href="/pojazdy/nowy" className="hover:text-signal">+ Dodaj pojazd</Link>
            </nav>
          </aside>
          <main className="min-w-0 flex-1 px-6 py-8 lg:px-12 lg:py-12">{children}</main>
        </div>
      </body>
    </html>
  );
}
