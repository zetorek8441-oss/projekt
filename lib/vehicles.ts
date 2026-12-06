import { db } from "./db";
import type { TripInput, VehicleInput } from "./validation";

export type Vehicle = {
  id: number;
  plate: string;
  vin: string;
  make: string;
  model: string;
  year: number;
  country: string;
  fuel: string;
  mileage: number;
  status: string;
  insuranceUntil: string;
};

export type Trip = {
  id: number;
  vehicleId: number;
  tripDate: string;
  fromCity: string;
  toCity: string;
  km: number;
  driver: string;
};

type VehicleRow = {
  id: number; plate: string; vin: string; make: string; model: string; year: number;
  country: string; fuel: string; mileage: number; status: string; insurance_until: string;
};
type TripRow = {
  id: number; vehicle_id: number; trip_date: string; from_city: string; to_city: string; km: number; driver: string;
};

const toVehicle = (r: VehicleRow): Vehicle => ({
  id: r.id, plate: r.plate, vin: r.vin, make: r.make, model: r.model, year: r.year,
  country: r.country, fuel: r.fuel, mileage: r.mileage, status: r.status, insuranceUntil: r.insurance_until,
});
const toTrip = (r: TripRow): Trip => ({
  id: r.id, vehicleId: r.vehicle_id, tripDate: r.trip_date, fromCity: r.from_city,
  toCity: r.to_city, km: r.km, driver: r.driver,
});

export class DuplicatePlateError extends Error {}

export type ListParams = { q?: string; status?: string; page?: number; limit?: number };

export function listVehicles({ q = "", status = "", page = 1, limit = 10 }: ListParams) {
  const like = `%${q.replace(/[%_]/g, "")}%`;
  const where = `
    WHERE (@q = '' OR plate LIKE @like OR make LIKE @like OR model LIKE @like OR vin LIKE @like)
      AND (@status = '' OR status = @status)`;
  const params = { q, like, status };
  const total = (db().prepare(`SELECT COUNT(*) AS n FROM vehicles ${where}`).get(params) as { n: number }).n;
  const rows = db()
    .prepare(`SELECT * FROM vehicles ${where} ORDER BY plate LIMIT @limit OFFSET @offset`)
    .all({ ...params, limit, offset: (page - 1) * limit }) as VehicleRow[];
  return { items: rows.map(toVehicle), total, page, pages: Math.max(1, Math.ceil(total / limit)) };
}

export function getVehicle(id: number): Vehicle | null {
  const r = db().prepare("SELECT * FROM vehicles WHERE id = ?").get(id) as VehicleRow | undefined;
  return r ? toVehicle(r) : null;
}

export function createVehicle(v: VehicleInput): Vehicle {
  try {
    const info = db().prepare(`
      INSERT INTO vehicles (plate, vin, make, model, year, country, fuel, mileage, status, insurance_until)
      VALUES (@plate, @vin, @make, @model, @year, @country, @fuel, @mileage, @status, @insuranceUntil)
    `).run(v);
    return getVehicle(Number(info.lastInsertRowid))!;
  } catch (e) {
    if (isUniqueError(e)) throw new DuplicatePlateError();
    throw e;
  }
}

export function updateVehicle(id: number, v: VehicleInput): Vehicle | null {
  try {
    const info = db().prepare(`
      UPDATE vehicles SET plate=@plate, vin=@vin, make=@make, model=@model, year=@year, country=@country,
        fuel=@fuel, mileage=@mileage, status=@status, insurance_until=@insuranceUntil
      WHERE id=@id
    `).run({ ...v, id });
    return info.changes ? getVehicle(id) : null;
  } catch (e) {
    if (isUniqueError(e)) throw new DuplicatePlateError();
    throw e;
  }
}

export function deleteVehicle(id: number): boolean {
  return db().prepare("DELETE FROM vehicles WHERE id = ?").run(id).changes > 0;
}

export function listTrips(vehicleId: number): Trip[] {
  return (db().prepare("SELECT * FROM trips WHERE vehicle_id = ? ORDER BY trip_date DESC, id DESC")
    .all(vehicleId) as TripRow[]).map(toTrip);
}

export function createTrip(vehicleId: number, t: TripInput): Trip {
  const info = db().prepare(`
    INSERT INTO trips (vehicle_id, trip_date, from_city, to_city, km, driver)
    VALUES (@vehicleId, @tripDate, @fromCity, @toCity, @km, @driver)
  `).run({ ...t, vehicleId });
  return toTrip(db().prepare("SELECT * FROM trips WHERE id = ?").get(Number(info.lastInsertRowid)) as TripRow);
}

function isUniqueError(e: unknown) {
  return typeof e === "object" && e !== null && (e as { code?: string }).code === "SQLITE_CONSTRAINT_UNIQUE";
}
