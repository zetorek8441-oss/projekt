import type { Metadata } from "next";
import { Suspense } from "react";
import { Public_Sans } from "next/font/google";
import Sidebar from "@/components/fleet/Sidebar";
import Toaster from "@/components/fleet/Toaster";
import "./globals.css";

const publicSans = Public_Sans({ subsets: ["latin", "latin-ext"], weight: ["400", "500", "600", "700"], variable: "--font-public", display: "swap" });

export const metadata: Metadata = {
  title: "Flota Samochodowa — dyspozytura",
  description: "Spedycja międzynarodowa: zlecenia transportowe, pojazdy ciężarowe, kierowcy i terminy dokumentów.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="pl" className={publicSans.variable}>
      <body className="min-h-screen antialiased">
        <div className="flex min-h-screen flex-col lg:flex-row">
          <Suspense fallback={<aside className="bg-nav lg:h-screen lg:w-60 lg:shrink-0" />}>
            <Sidebar />
          </Suspense>
          <main className="min-w-0 flex-1 px-4 pb-16 pt-6 sm:px-8 lg:px-10 lg:py-8">
            <div className="mx-auto max-w-[1100px]">{children}</div>
          </main>
        </div>
        <Toaster />
      </body>
    </html>
  );
}
