// Transport orders (zlecenia) and the dispatcher's assignment rules.
import { db } from "./db";
import { fmtDate, fmtNum } from "./format";
import { ApiError, type ListParams, type Page, type Repo, type Row } from "./repo";
import { ORDER_STATUS, orders as def, type Data } from "./schema";

const COLS = def.fields.map((f) => f.name);
const BLOCKING = ["przydzielone", "w_trasie"]; // statuses that reserve a vehicle and driver
const SELECT = `
  SELECT o.*, v.plate AS vehiclePlate, v.type AS vehicleType, d.name AS driverName
  FROM orders o
  LEFT JOIN vehicles v ON v.id = o.vehicleId
  LEFT JOIN drivers d ON d.id = o.driverId`;

const one = (id: number) => (db().prepare(`${SELECT} WHERE o.id = ?`).get(id) as Row | undefined) ?? null;

export function ordersByStatus(status: string, limit: number): Row[] {
  return db().prepare(`${SELECT} WHERE o.status = ? ORDER BY o.loadDate, o.id LIMIT ?`).all(status, limit) as Row[];
}

function list({ q = "", status = "", page = 1, limit = 10, vehicleId, driverId }: ListParams): Page {
  const like = `%${q.replace(/[%_]/g, "")}%`;
  const search = [...def.search.map((c) => `o.${c}`), "v.plate", "d.name"].map((c) => `${c} LIKE @like`).join(" OR ");
  const where = `WHERE (@q = '' OR ${search}) AND (@status = '' OR o.status = @status)
    AND (@vehicleId = 0 OR o.vehicleId = @vehicleId) AND (@driverId = 0 OR o.driverId = @driverId)`;
  const p = { q, like, status, vehicleId: vehicleId ?? 0, driverId: driverId ?? 0 };
  const total = (db().prepare(`SELECT COUNT(*) AS n FROM orders o LEFT JOIN vehicles v ON v.id = o.vehicleId LEFT JOIN drivers d ON d.id = o.driverId ${where}`).get(p) as { n: number }).n;
  const items = db()
    .prepare(`${SELECT} ${where} ORDER BY o.loadDate DESC, o.id DESC LIMIT @limit OFFSET @offset`)
    .all({ ...p, limit, offset: (page - 1) * limit }) as Row[];
  return { items, total, page, pages: Math.max(1, Math.ceil(total / limit)) };
}

// Checks that the chosen vehicle and driver can really do this job, and settles the final status.
function prepare(data: Data, selfId: number): Data {
  const vId = data.vehicleId as number | null;
  const dId = data.driverId as number | null;
  let status = String(data.status);
  const errors: Record<string, string> = {};

  // Assigning both resources moves "nowe" to "przydzielone"; removing one moves it back.
  if (status === "nowe" || status === "przydzielone") status = vId && dId ? "przydzielone" : "nowe";
  if (status === "w_trasie" && !(vId && dId)) errors.status = "Wyjazd wymaga przypisanego pojazdu i kierowcy.";

  const reserves = BLOCKING.includes(status);
  const end = String(data.unloadDate);
  const veh = vId ? (db().prepare("SELECT * FROM vehicles WHERE id = ?").get(vId) as Row | undefined) : undefined;
  const drv = dId ? (db().prepare("SELECT * FROM drivers WHERE id = ?").get(dId) as Row | undefined) : undefined;
  if (vId && !veh) errors.vehicleId = "Nie ma takiego pojazdu.";
  if (dId && !drv) errors.driverId = "Nie ma takiego kierowcy.";

  if (veh && reserves) {
    const expired = ([["OC/AC", veh.insuranceUntil], ["badanie techniczne", veh.inspectionUntil]] as const).find(([, d]) => String(d) < end);
    if (veh.status !== "sprawny") errors.vehicleId = `Pojazd ${veh.plate} nie jest sprawny (w serwisie lub wycofany).`;
    else if (Number(data.weightKg) > Number(veh.payloadKg))
      errors.vehicleId = `Ładunek ${fmtNum(Number(data.weightKg))} kg przekracza ładowność pojazdu (${fmtNum(Number(veh.payloadKg))} kg).`;
    else if (expired) errors.vehicleId = `Pojazd ma ${expired[0]} ważne tylko do ${fmtDate(String(expired[1]))}, przed końcem zlecenia.`;
  }
  if (drv && reserves) {
    const expired = ([["prawo jazdy", drv.licenseUntil], ["karta kierowcy", drv.cardUntil], ["kod 95", drv.qualUntil]] as const).find(([, d]) => String(d) < end);
    if (drv.status !== "aktywny") errors.driverId = `Kierowca ${drv.name} jest niedostępny (urlop lub nieaktywny).`;
    else if (expired) errors.driverId = `Kierowca ma ${expired[0]} ważne tylko do ${fmtDate(String(expired[1]))}, przed końcem zlecenia.`;
  }
  if (Object.keys(errors).length) throw new ApiError(400, "Zlecenie nie spełnia warunków przydziału.", errors);

  // Overlapping reservations of the same vehicle or driver.
  if (reserves) {
    const clash = (col: "vehicleId" | "driverId", id: number | null) =>
      id
        ? (db()
            .prepare(`SELECT orderNo, loadDate, unloadDate FROM orders WHERE ${col} = @id AND status IN ('przydzielone','w_trasie') AND id != @self AND loadDate <= @end AND unloadDate >= @start LIMIT 1`)
            .get({ id, self: selfId, start: data.loadDate, end: data.unloadDate }) as Row | undefined)
        : undefined;
    const cv = clash("vehicleId", vId);
    const cd = clash("driverId", dId);
    if (cv) errors.vehicleId = `Pojazd jest zajęty: ${cv.orderNo} (${fmtDate(String(cv.loadDate))} – ${fmtDate(String(cv.unloadDate))}).`;
    if (cd) errors.driverId = `Kierowca jest zajęty: ${cd.orderNo} (${fmtDate(String(cd.loadDate))} – ${fmtDate(String(cd.unloadDate))}).`;
    if (cv || cd) throw new ApiError(409, "Konflikt terminów: wybrany zasób ma już inne zlecenie w tym czasie.", errors);
  }
  return { ...data, status };
}

function update(id: number, input: Data): Row | null {
  const old = one(id);
  if (!old) return null;
  if (old.status === "dostarczone" && input.status !== "dostarczone")
    throw new ApiError(409, "Zlecenie dostarczone jest zamknięte — nie można zmienić jego statusu.");
  const data = prepare(input, id);
  db().transaction(() => {
    db().prepare(`UPDATE orders SET ${COLS.map((c) => `${c} = @${c}`).join(", ")} WHERE id = @id`).run({ ...data, id });
    // Delivering a job adds its distance to the vehicle's odometer.
    if (old.status !== "dostarczone" && data.status === "dostarczone" && data.vehicleId)
      db().prepare("UPDATE vehicles SET mileage = mileage + ? WHERE id = ?").run(data.distanceKm, data.vehicleId);
  })();
  return one(id);
}

export const ordersRepo: Repo & { setStatus(id: number, status: string): Row | null } = {
  list,
  get: one,
  create(input) {
    const data = prepare(input, -1);
    return db().transaction(() => {
      const info = db().prepare(`INSERT INTO orders (${COLS.join(",")}) VALUES (${COLS.map((c) => "@" + c).join(",")})`).run(data);
      const id = Number(info.lastInsertRowid);
      db().prepare("UPDATE orders SET orderNo = 'ZL/' || strftime('%Y','now') || '/' || printf('%04d', id) WHERE id = ?").run(id);
      return one(id)!;
    })();
  },
  update,
  remove: (id) => db().prepare("DELETE FROM orders WHERE id = ?").run(id).changes > 0,
  setStatus(id, status) {
    if (!ORDER_STATUS.some((o) => o.value === status)) throw new ApiError(400, "Nieznany status.", { status: "Nieznany status." });
    const old = one(id);
    if (!old) return null;
    const data: Data = {};
    for (const c of COLS) data[c] = old[c];
    return update(id, { ...data, status });
  },
};
