import Database from "better-sqlite3";
import fs from "node:fs";
import path from "node:path";

type DB = Database.Database;
const g = globalThis as unknown as { __flotaDb?: DB };

// Database file: FLOTA_DB_PATH from .env, default ./data/flota.db. Survives restarts.
export function db(): DB {
  if (!g.__flotaDb) {
    const file = process.env.FLOTA_DB_PATH ?? path.join(process.cwd(), "data", "flota.db");
    fs.mkdirSync(path.dirname(file), { recursive: true });
    const d = new Database(file);
    d.pragma("journal_mode = WAL");
    d.pragma("foreign_keys = ON");
    migrate(d);
    seed(d);
    g.__flotaDb = d;
  }
  return g.__flotaDb;
}

function migrate(d: DB) {
  d.exec(`
    CREATE TABLE IF NOT EXISTS vehicles (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      plate TEXT NOT NULL UNIQUE,
      vin TEXT NOT NULL,
      make TEXT NOT NULL,
      model TEXT NOT NULL,
      year INTEGER NOT NULL,
      country TEXT NOT NULL,
      fuel TEXT NOT NULL,
      mileage INTEGER NOT NULL,
      status TEXT NOT NULL,
      insurance_until TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE TABLE IF NOT EXISTS trips (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      vehicle_id INTEGER NOT NULL REFERENCES vehicles(id) ON DELETE CASCADE,
      trip_date TEXT NOT NULL,
      from_city TEXT NOT NULL,
      to_city TEXT NOT NULL,
      km INTEGER NOT NULL,
      driver TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS trips_vehicle ON trips(vehicle_id, trip_date);
  `);
}

// Sample fleet so the first run is not empty. Only runs on an empty database.
function seed(d: DB) {
  const { n } = d.prepare("SELECT COUNT(*) AS n FROM vehicles").get() as { n: number };
  if (n > 0) return;
  const ins = d.prepare(`
    INSERT INTO vehicles (plate, vin, make, model, year, country, fuel, mileage, status, insurance_until)
    VALUES (@plate, @vin, @make, @model, @year, @country, @fuel, @mileage, @status, @insurance_until)
  `);
  const rows = [
    { plate: "WU4821K", vin: "WVWZZZ3CZWE689412", make: "Volkswagen", model: "Passat", year: 2021, country: "PL", fuel: "diesel", mileage: 128400, status: "aktywny", insurance_until: "2027-03-14" },
    { plate: "KR90317", vin: "WDB9634031L123987", make: "Mercedes-Benz", model: "Sprinter", year: 2019, country: "DE", fuel: "diesel", mileage: 264900, status: "serwis", insurance_until: "2026-11-30" },
    { plate: "DW12LCZ", vin: "TMBJG7NE1P0012345", make: "Škoda", model: "Octavia", year: 2023, country: "CZ", fuel: "hybryda", mileage: 41200, status: "aktywny", insurance_until: "2028-01-09" },
    { plate: "SO3317A", vin: "VF1MF0A0P12345678", make: "Renault", model: "Master", year: 2020, country: "FR", fuel: "diesel", mileage: 310500, status: "wycofany", insurance_until: "2026-06-01" },
  ];
  const trips = d.prepare(`
    INSERT INTO trips (vehicle_id, trip_date, from_city, to_city, km, driver)
    VALUES (1, @trip_date, @from_city, @to_city, @km, @driver)
  `);
  d.transaction(() => {
    for (const r of rows) ins.run(r);
    trips.run({ trip_date: "2026-11-02", from_city: "Warszawa", to_city: "Berlin", km: 580, driver: "Anna Kowalska" });
    trips.run({ trip_date: "2026-11-09", from_city: "Berlin", to_city: "Praga", km: 350, driver: "Anna Kowalska" });
    trips.run({ trip_date: "2026-11-20", from_city: "Praga", to_city: "Warszawa", km: 520, driver: "Piotr Nowak" });
  })();
}
