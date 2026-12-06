// Numbers and lists for the dispatcher's dashboard.
import { db } from "./db";
import { addDays, daysUntil, today } from "./format";
import { ordersByStatus } from "./orders";
import type { Row } from "./repo";

export type Alert = { kind: "pojazd" | "kierowca"; href: string; name: string; doc: string; date: string; days: number };

const n = (sql: string, ...p: (string | number)[]) => (db().prepare(sql).get(...p) as { n: number }).n;

export function dashboard() {
  const t = today();
  const count = (status: string) => n("SELECT COUNT(*) AS n FROM orders WHERE status = ?", status);

  // "Busy" = on the road now, or reserved for a job that covers today.
  const busy = (col: "vehicleId" | "driverId") =>
    n(`SELECT COUNT(DISTINCT ${col}) AS n FROM orders WHERE ${col} IS NOT NULL AND (status = 'w_trasie' OR (status = 'przydzielone' AND loadDate <= ? AND unloadDate >= ?))`, t, t);
  const readyVehicles = n("SELECT COUNT(*) AS n FROM vehicles WHERE status = 'sprawny'");
  const readyDrivers = n("SELECT COUNT(*) AS n FROM drivers WHERE status = 'aktywny'");

  const revenue = db()
    .prepare("SELECT currency, SUM(price) AS total FROM orders WHERE status = 'dostarczone' AND unloadDate >= ? GROUP BY currency")
    .all(addDays(t, -30)) as { currency: string; total: number }[];

  const alerts: Alert[] = [];
  for (const v of db().prepare("SELECT * FROM vehicles WHERE status != 'wycofany'").all() as Row[])
    for (const [doc, field] of [["OC/AC", "insuranceUntil"], ["Badanie techniczne", "inspectionUntil"]] as const)
      alerts.push({ kind: "pojazd", href: `/pojazdy/${v.id}`, name: String(v.plate), doc, date: String(v[field]), days: daysUntil(String(v[field])) });
  for (const d of db().prepare("SELECT * FROM drivers WHERE status != 'nieaktywny'").all() as Row[])
    for (const [doc, field] of [["Prawo jazdy", "licenseUntil"], ["Karta kierowcy", "cardUntil"], ["Kod 95", "qualUntil"]] as const)
      alerts.push({ kind: "kierowca", href: `/kierowcy/${d.id}`, name: String(d.name), doc, date: String(d[field]), days: daysUntil(String(d[field])) });

  return {
    today: t,
    counts: { nowe: count("nowe"), przydzielone: count("przydzielone"), w_trasie: count("w_trasie") },
    vehicles: { free: Math.max(0, readyVehicles - busy("vehicleId")), ready: readyVehicles },
    drivers: { free: Math.max(0, readyDrivers - busy("driverId")), ready: readyDrivers },
    revenue,
    unassigned: ordersByStatus("nowe", 8),
    upcoming: ordersByStatus("przydzielone", 6),
    onRoad: ordersByStatus("w_trasie", 8),
    alerts: alerts.filter((a) => a.days <= 30).sort((a, b) => a.days - b.days).slice(0, 12),
  };
}

// Active vehicles and drivers for the assignment pickers in the order form.
export function assignable() {
  const vehicles = db().prepare("SELECT id, plate, type, make, model, payloadKg FROM vehicles WHERE status = 'sprawny' ORDER BY plate").all() as Row[];
  const drivers = db().prepare("SELECT id, name, adr FROM drivers WHERE status = 'aktywny' ORDER BY name").all() as Row[];
  return { vehicles, drivers };
}
