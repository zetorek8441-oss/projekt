import { NextResponse } from "next/server";
import { DuplicatePlateError, createVehicle, listVehicles } from "@/lib/vehicles";
import { validateVehicle } from "@/lib/validation";


// GET /api/vehicles?q=&status=&page=&limit=
export function GET(req: Request) {
  const sp = new URL(req.url).searchParams;
  const page = Math.max(1, Number(sp.get("page")) || 1);
  const limit = Math.min(50, Math.max(1, Number(sp.get("limit")) || 10));
  return NextResponse.json(
    listVehicles({ q: sp.get("q") ?? "", status: sp.get("status") ?? "", page, limit }),
  );
}

// POST /api/vehicles
export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  if (body === null) return NextResponse.json({ error: "Nieprawidłowy JSON.", errors: {} }, { status: 400 });
  const v = validateVehicle(body);
  if (!v.ok) return NextResponse.json({ error: "Popraw zaznaczone pola.", errors: v.errors }, { status: 400 });
  try {
    const created = createVehicle(v.data);
    return NextResponse.json(created, { status: 201, headers: { Location: `/api/vehicles/${created.id}` } });
  } catch (e) {
    if (e instanceof DuplicatePlateError)
      return NextResponse.json({ error: "Pojazd o tej tablicy już istnieje.", errors: { plate: "Ta tablica jest już w bazie." } }, { status: 409 });
    throw e;
  }
}
