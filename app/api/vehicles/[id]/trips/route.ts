import { NextResponse } from "next/server";
import { createTrip, getVehicle, listTrips } from "@/lib/vehicles";
import { validateTrip } from "@/lib/validation";

type Ctx = { params: Promise<{ id: string }> };

async function vehicleId(ctx: Ctx): Promise<number | null> {
  const id = Number((await ctx.params).id);
  if (!Number.isInteger(id) || id <= 0 || !getVehicle(id)) return null;
  return id;
}
const notFound = () => NextResponse.json({ error: "Nie znaleziono pojazdu." }, { status: 404 });

// GET /api/vehicles/:id/trips
export async function GET(_req: Request, ctx: Ctx) {
  const id = await vehicleId(ctx);
  return id === null ? notFound() : NextResponse.json(listTrips(id));
}

// POST /api/vehicles/:id/trips
export async function POST(req: Request, ctx: Ctx) {
  const id = await vehicleId(ctx);
  if (id === null) return notFound();
  const body = await req.json().catch(() => null);
  if (body === null) return NextResponse.json({ error: "Nieprawidłowy JSON.", errors: {} }, { status: 400 });
  const t = validateTrip(body);
  if (!t.ok) return NextResponse.json({ error: "Popraw zaznaczone pola.", errors: t.errors }, { status: 400 });
  return NextResponse.json(createTrip(id, t.data), { status: 201 });
}
