import { NextResponse } from "next/server";
import { DuplicatePlateError, deleteVehicle, getVehicle, updateVehicle } from "@/lib/vehicles";
import { validateVehicle } from "@/lib/validation";

type Ctx = { params: Promise<{ id: string }> };

function parseId(raw: string): number | null {
  const id = Number(raw);
  return Number.isInteger(id) && id > 0 ? id : null;
}
const notFound = () => NextResponse.json({ error: "Nie znaleziono pojazdu." }, { status: 404 });

// GET /api/vehicles/:id
export async function GET(_req: Request, { params }: Ctx) {
  const id = parseId((await params).id);
  if (id === null) return notFound();
  const v = getVehicle(id);
  return v ? NextResponse.json(v) : notFound();
}

// PUT /api/vehicles/:id
export async function PUT(req: Request, { params }: Ctx) {
  const id = parseId((await params).id);
  if (id === null || !getVehicle(id)) return notFound();
  const body = await req.json().catch(() => null);
  if (body === null) return NextResponse.json({ error: "Nieprawidłowy JSON.", errors: {} }, { status: 400 });
  const v = validateVehicle(body);
  if (!v.ok) return NextResponse.json({ error: "Popraw zaznaczone pola.", errors: v.errors }, { status: 400 });
  try {
    const updated = updateVehicle(id, v.data);
    return updated ? NextResponse.json(updated) : notFound();
  } catch (e) {
    if (e instanceof DuplicatePlateError)
      return NextResponse.json({ error: "Pojazd o tej tablicy już istnieje.", errors: { plate: "Ta tablica jest już w bazie." } }, { status: 409 });
    throw e;
  }
}

// DELETE /api/vehicles/:id
export async function DELETE(_req: Request, { params }: Ctx) {
  const id = parseId((await params).id);
  if (id === null) return notFound();
  return deleteVehicle(id) ? new NextResponse(null, { status: 204 }) : notFound();
}
