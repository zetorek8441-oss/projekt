import { notFound } from "next/navigation";
import ResourceForm from "@/components/fleet/ResourceForm";
import { eyebrow } from "@/components/fleet/primitives";
import { bySlug } from "@/lib/schema";

export default async function NewPage({ params }: { params: Promise<{ res: string }> }) {
  const res = bySlug((await params).res);
  if (!res) notFound();
  return (
    <>
      <p className={eyebrow}>{res.plural} / nowy</p>
      <h1 className="mb-10 mt-2 font-display text-[36px] font-extralight leading-none">{res.newLabel}</h1>
      <ResourceForm resource={res.key} mode="create" />
    </>
  );
}
