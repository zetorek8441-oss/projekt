import Link from "next/link";
import { notFound } from "next/navigation";
import { Icon } from "@/components/fleet/icons";
import ResourceList from "@/components/fleet/ResourceList";
import { PageHeader, primaryButtonClass } from "@/components/fleet/primitives";
import { bySlug } from "@/lib/schema";

const SUBTITLE = { zlecenia: "Wszystkie transporty", pojazdy: "Tabor", kierowcy: "Załoga" } as const;

export default async function ListPage({ params }: { params: Promise<{ res: string }> }) {
  const res = bySlug((await params).res);
  if (!res) notFound();
  return (
    <>
      <PageHeader eyebrow={SUBTITLE[res.slug]} title={res.plural}>
        <Link href={`/${res.slug}/nowy`} className={primaryButtonClass}>
          <Icon name="plus" className="h-4 w-4" /> {res.newLabel}
        </Link>
      </PageHeader>
      <ResourceList resource={res.key} />
    </>
  );
}
