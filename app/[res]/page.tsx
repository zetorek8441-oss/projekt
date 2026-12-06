import Link from "next/link";
import { notFound } from "next/navigation";
import ResourceList from "@/components/fleet/ResourceList";
import { eyebrow, primaryButtonClass } from "@/components/fleet/primitives";
import { bySlug } from "@/lib/schema";

const SUBTITLE = { zlecenia: "Wszystkie transporty", pojazdy: "Tabor", kierowcy: "Załoga" } as const;

export default async function ListPage({ params }: { params: Promise<{ res: string }> }) {
  const res = bySlug((await params).res);
  if (!res) notFound();
  return (
    <>
      <header className="mb-10 flex flex-wrap items-end justify-between gap-6">
        <div>
          <p className={eyebrow}>{SUBTITLE[res.slug]}</p>
          <h1 className="mt-2 font-display text-[36px] font-extrabold leading-none">{res.plural}</h1>
        </div>
        <Link href={`/${res.slug}/nowy`} className={primaryButtonClass}>+ {res.newLabel}</Link>
      </header>
      <ResourceList resource={res.key} />
    </>
  );
}
