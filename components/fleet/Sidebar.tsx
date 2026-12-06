"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon, type IconName } from "./icons";

const GROUPS: { label: string | null; items: { href: string; label: string; icon: IconName }[] }[] = [
  { label: null, items: [{ href: "/", label: "Pulpit", icon: "dashboard" }] },
  {
    label: "Transport",
    items: [
      { href: "/zlecenia", label: "Zlecenia", icon: "route" },
      { href: "/zlecenia/nowy", label: "Nowe zlecenie", icon: "plus" },
    ],
  },
  { label: "Flota", items: [{ href: "/pojazdy", label: "Pojazdy", icon: "truck" }] },
  { label: "Kierowcy", items: [{ href: "/kierowcy", label: "Lista kierowców", icon: "users" }] },
];

export default function Sidebar() {
  const path = usePathname();
  // The most specific matching link is the active one ("/zlecenia/nowy" beats "/zlecenia").
  const all = GROUPS.flatMap((g) => g.items.map((i) => i.href));
  const active = all
    .filter((h) => (h === "/" ? path === "/" : path === h || path.startsWith(`${h}/`)))
    .sort((a, b) => b.length - a.length)[0];

  return (
    <aside className="bg-nav text-nav-text lg:sticky lg:top-0 lg:h-screen lg:w-60 lg:shrink-0 lg:overflow-y-auto">
      <div className="flex items-center gap-3 px-5 py-5">
        <span className="grid h-9 w-9 place-items-center rounded-lg bg-brand text-white"><Icon name="truck" /></span>
        <span>
          <span className="block text-base font-bold leading-tight text-white">Flota Samochodowa</span>
          <span className="block text-xs">Dyspozytura · transport UE</span>
        </span>
      </div>
      <nav aria-label="Główne" className="flex gap-1 overflow-x-auto px-3 pb-3 lg:block lg:space-y-5 lg:pb-8">
        {GROUPS.map((g, gi) => (
          <div key={gi} className="flex shrink-0 gap-1 lg:block lg:space-y-1">
            {g.label ? <p className="hidden px-3 pb-1 pt-2 text-[11px] font-semibold uppercase tracking-wider text-nav-text/70 lg:block">{g.label}</p> : null}
            {g.items.map((i) => (
              <Link
                key={i.href}
                href={i.href}
                aria-current={active === i.href ? "page" : undefined}
                className={`flex items-center gap-3 whitespace-nowrap rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                  active === i.href ? "bg-brand text-white" : "hover:bg-nav-hover hover:text-white"
                }`}
              >
                <Icon name={i.icon} className="h-[18px] w-[18px]" />
                {i.label}
              </Link>
            ))}
          </div>
        ))}
      </nav>
    </aside>
  );
}
