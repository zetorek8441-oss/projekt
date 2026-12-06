import { notFound } from "next/navigation";
import ResourceForm from "@/components/fleet/ResourceForm";
import { PageHeader } from "@/components/fleet/primitives";
import { bySlug } from "@/lib/schema";

export default async function NewPage({ params }: { params: Promise<{ res: string }> }) {
  const res = bySlug((await params).res);
  if (!res) notFound();
  return (
    <>
      <PageHeader eyebrow={`${res.plural} / nowy`} title={res.newLabel} />
      <ResourceForm resource={res.key} mode="create" />
    </>
  );
}
