import { NextResponse } from "next/server";
import { repos } from "./repos";
import { ApiError } from "./repo";
import { RESOURCES, validate, type ResourceKey } from "./schema";

type Ctx = { params: Promise<{ id: string }> };

const fail = (status: number, error: string, errors: Record<string, string> = {}) =>
  NextResponse.json({ error, errors }, { status });
const notFound = (key: ResourceKey) => fail(404, `Nie znaleziono: ${RESOURCES[key].singular}.`);

async function guarded(fn: () => Promise<NextResponse> | NextResponse) {
  try {
    return await fn();
  } catch (e) {
    if (e instanceof ApiError) return fail(e.status, e.message, e.errors);
    throw e;
  }
}

export async function parseId(ctx: Ctx): Promise<number | null> {
  const id = Number((await ctx.params).id);
  return Number.isInteger(id) && id > 0 ? id : null;
}

export async function readBody(req: Request): Promise<unknown | undefined> {
  return req.json().catch(() => undefined);
}

// REST handlers for /api/<resource>. Route files re-export these.
export function collection(key: ResourceKey) {
  const res = RESOURCES[key];
  const repo = repos[key];
  return {
    GET(req: Request) {
      const sp = new URL(req.url).searchParams;
      const num = (k: string) => Number(sp.get(k)) || undefined;
      return NextResponse.json(
        repo.list({
          q: sp.get("q") ?? "",
          status: sp.get("status") ?? "",
          page: Math.max(1, num("page") ?? 1),
          limit: Math.min(50, Math.max(1, num("limit") ?? 10)),
          vehicleId: num("vehicleId"),
          driverId: num("driverId"),
        }),
      );
    },
    POST(req: Request) {
      return guarded(async () => {
        const body = await readBody(req);
        if (body === undefined) return fail(400, "Nieprawidłowy JSON.");
        const v = validate(res, body);
        if (!v.ok) return fail(400, "Popraw zaznaczone pola.", v.errors);
        const created = repo.create(v.data);
        return NextResponse.json(created, { status: 201, headers: { Location: `/api/${key}/${created.id}` } });
      });
    },
  };
}

export function item(key: ResourceKey) {
  const res = RESOURCES[key];
  const repo = repos[key];
  return {
    async GET(_req: Request, ctx: Ctx) {
      const id = await parseId(ctx);
      const row = id ? repo.get(id) : null;
      return row ? NextResponse.json(row) : notFound(key);
    },
    PUT(req: Request, ctx: Ctx) {
      return guarded(async () => {
        const id = await parseId(ctx);
        if (!id || !repo.get(id)) return notFound(key);
        const body = await readBody(req);
        if (body === undefined) return fail(400, "Nieprawidłowy JSON.");
        const v = validate(res, body);
        if (!v.ok) return fail(400, "Popraw zaznaczone pola.", v.errors);
        const updated = repo.update(id, v.data);
        return updated ? NextResponse.json(updated) : notFound(key);
      });
    },
    DELETE(_req: Request, ctx: Ctx) {
      return guarded(async () => {
        const id = await parseId(ctx);
        return id && repo.remove(id) ? new NextResponse(null, { status: 204 }) : notFound(key);
      });
    },
  };
}

export { fail, guarded, notFound };
