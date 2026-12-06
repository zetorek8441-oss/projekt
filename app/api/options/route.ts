import { NextResponse, connection } from "next/server";
import { assignable } from "@/lib/stats";

// GET /api/options: vehicles and drivers that can be assigned to an order.
export async function GET() {
  await connection(); // read the database on every request, never at build time
  return NextResponse.json(assignable());
}
