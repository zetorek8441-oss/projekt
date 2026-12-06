import { NextResponse } from "next/server";
import { fail, guarded, notFound, parseId, readBody } from "@/lib/api";
import { ordersRepo } from "@/lib/orders";

// PATCH /api/orders/:id/status  { "status": "w_trasie" }
export function PATCH(req: Request, ctx: { params: Promise<{ id: string }> }) {
  return guarded(async () => {
    const id = await parseId(ctx);
    if (!id) return notFound("orders");
    const body = (await readBody(req)) as { status?: unknown } | undefined;
    if (!body || typeof body.status !== "string") return fail(400, "Podaj status.", { status: "Podaj status." });
    const row = ordersRepo.setStatus(id, body.status);
    return row ? NextResponse.json(row) : notFound("orders");
  });
}
