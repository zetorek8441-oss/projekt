import { db } from "./db";
import type { Data, ResourceDef } from "./schema";

export type Row = Record<string, string | number | null>;
export type ListParams = { q?: string; status?: string; page?: number; limit?: number; vehicleId?: number; driverId?: number };
export type Page = { items: Row[]; total: number; page: number; pages: number };

export class ApiError extends Error {
  constructor(public status: number, message: string, public errors: Record<string, string> = {}) {
    super(message);
  }
}

export type Repo = {
  list(p: ListParams): Page;
  get(id: number): Row | null;
  create(data: Data): Row;
  update(id: number, data: Data): Row | null;
  remove(id: number): boolean;
};

export const isUniqueError = (e: unknown) =>
  typeof e === "object" && e !== null && (e as { code?: string }).code === "SQLITE_CONSTRAINT_UNIQUE";

// Generic CRUD over one table; column names come from the schema, values are always bound parameters.
export function tableRepo(res: ResourceDef, opts: { beforeRemove?: (id: number) => void } = {}): Repo {
  const cols = res.fields.map((f) => f.name);
  const t = res.table;

  const get = (id: number) => (db().prepare(`SELECT * FROM ${t} WHERE id = ?`).get(id) as Row | undefined) ?? null;
  const conflict = (e: unknown) => {
    if (res.unique && isUniqueError(e)) throw new ApiError(409, res.unique.message, { [res.unique.field]: res.unique.message });
    throw e;
  };

  return {
    list({ q = "", status = "", page = 1, limit = 10 }) {
      const like = `%${q.replace(/[%_]/g, "")}%`;
      const where = `WHERE (@q = '' OR ${res.search.map((c) => `${c} LIKE @like`).join(" OR ")}) AND (@status = '' OR ${res.statusField} = @status)`;
      const p = { q, like, status };
      const total = (db().prepare(`SELECT COUNT(*) AS n FROM ${t} ${where}`).get(p) as { n: number }).n;
      const items = db()
        .prepare(`SELECT * FROM ${t} ${where} ORDER BY ${res.orderBy} LIMIT @limit OFFSET @offset`)
        .all({ ...p, limit, offset: (page - 1) * limit }) as Row[];
      return { items, total, page, pages: Math.max(1, Math.ceil(total / limit)) };
    },
    get,
    create(data) {
      try {
        const info = db().prepare(`INSERT INTO ${t} (${cols.join(",")}) VALUES (${cols.map((c) => "@" + c).join(",")})`).run(data);
        return get(Number(info.lastInsertRowid))!;
      } catch (e) {
        return conflict(e);
      }
    },
    update(id, data) {
      try {
        const info = db().prepare(`UPDATE ${t} SET ${cols.map((c) => `${c} = @${c}`).join(", ")} WHERE id = @id`).run({ ...data, id });
        return info.changes ? get(id) : null;
      } catch (e) {
        return conflict(e);
      }
    },
    remove(id) {
      opts.beforeRemove?.(id);
      return db().prepare(`DELETE FROM ${t} WHERE id = ?`).run(id).changes > 0;
    },
  };
}
