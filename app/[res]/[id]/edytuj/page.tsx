import { notFound } from "next/navigation";
import ResourceForm from "@/components/fleet/ResourceForm";
import { eyebrow } from "@/components/fleet/primitives";
import { repos } from "@/lib/repos";
import { bySlug } from "@/lib/schema";

export default async function EditPage({ params }: { params: Promise<{ res: string; id: string }> }) {
  const p = await params;
  const res = bySlug(p.res);
  const id = Number(p.id);
  const row = res && Number.isInteger(id) && id > 0 ? repos[res.key].get(id) : null;
  if (!res || !row) notFound();
  const title = String(row.orderNo ?? row.plate ?? row.name);
  return (
    <>
      <p className={eyebrow}>{res.plural} / {title} / edycja</p>
      <h1 className="mb-10 mt-2 font-display text-[36px] font-extralight leading-none">Edytuj <span className="font-extrabold">{title}</span></h1>
      <ResourceForm resource={res.key} mode="edit" id={id} initial={row} />
    </>
  );
}
