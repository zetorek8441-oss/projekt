import Database from "better-sqlite3";
import fs from "node:fs";
import path from "node:path";
import { addDays, today } from "./format";

type DB = Database.Database;
const g = globalThis as unknown as { __flotaDb?: DB };
const SCHEMA_VERSION = 2;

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

// Version 2 replaced the first (passenger-car) schema, which is dropped on upgrade.
function migrate(d: DB) {
  if ((d.pragma("user_version", { simple: true }) as number) >= SCHEMA_VERSION) return;
  d.exec(`
    DROP TABLE IF EXISTS trips;
    DROP TABLE IF EXISTS orders;
    DROP TABLE IF EXISTS drivers;
    DROP TABLE IF EXISTS vehicles;

    CREATE TABLE vehicles (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      plate TEXT NOT NULL UNIQUE,
      type TEXT NOT NULL,
      make TEXT NOT NULL,
      model TEXT NOT NULL,
      year INTEGER NOT NULL,
      country TEXT NOT NULL,
      payloadKg INTEGER NOT NULL,
      euroNorm TEXT NOT NULL,
      mileage INTEGER NOT NULL,
      status TEXT NOT NULL,
      insuranceUntil TEXT NOT NULL,
      inspectionUntil TEXT NOT NULL
    );
    CREATE TABLE drivers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      phone TEXT NOT NULL,
      adr TEXT NOT NULL,
      status TEXT NOT NULL,
      licenseUntil TEXT NOT NULL,
      cardUntil TEXT NOT NULL,
      qualUntil TEXT NOT NULL
    );
    CREATE TABLE orders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      orderNo TEXT NOT NULL DEFAULT '',
      client TEXT NOT NULL,
      cargo TEXT NOT NULL,
      weightKg INTEGER NOT NULL,
      pallets INTEGER,
      loadPlace TEXT NOT NULL,
      loadCountry TEXT NOT NULL,
      loadDate TEXT NOT NULL,
      unloadPlace TEXT NOT NULL,
      unloadCountry TEXT NOT NULL,
      unloadDate TEXT NOT NULL,
      distanceKm INTEGER NOT NULL,
      price REAL NOT NULL,
      currency TEXT NOT NULL,
      vehicleId INTEGER REFERENCES vehicles(id) ON DELETE SET NULL,
      driverId INTEGER REFERENCES drivers(id) ON DELETE SET NULL,
      status TEXT NOT NULL,
      notes TEXT NOT NULL DEFAULT '',
      createdAt TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE INDEX orders_vehicle ON orders(vehicleId, status);
    CREATE INDEX orders_driver ON orders(driverId, status);
    CREATE INDEX orders_status ON orders(status, loadDate);
  `);
  d.pragma(`user_version = ${SCHEMA_VERSION}`);
}

function insert(d: DB, table: string, row: Record<string, string | number | null>) {
  const cols = Object.keys(row);
  d.prepare(`INSERT INTO ${table} (${cols.join(",")}) VALUES (${cols.map((c) => "@" + c).join(",")})`).run(row);
}

// Sample fleet and orders (dates relative to today) so the first run is not empty.
function seed(d: DB) {
  if ((d.prepare("SELECT COUNT(*) AS n FROM vehicles").get() as { n: number }).n > 0) return;
  const D = (n: number) => addDays(today(), n);

  const veh = (plate: string, type: string, make: string, model: string, year: number, country: string, payloadKg: number, mileage: number, status: string, ins: number, insp: number) =>
    ({ plate, type, make, model, year, country, payloadKg, euroNorm: "6", mileage, status, insuranceUntil: D(ins), inspectionUntil: D(insp) });
  const drv = (name: string, phone: string, adr: string, status: string, lic: number, card: number, qual: number) =>
    ({ name, phone, adr, status, licenseUntil: D(lic), cardUntil: D(card), qualUntil: D(qual) });
  const ord = (client: string, cargo: string, weightKg: number, pallets: number | null, lp: string, lc: string, ld: number, up: string, uc: string, ud: number, distanceKm: number, price: number, vehicleId: number | null, driverId: number | null, status: string) =>
    ({ client, cargo, weightKg, pallets, loadPlace: lp, loadCountry: lc, loadDate: D(ld), unloadPlace: up, unloadCountry: uc, unloadDate: D(ud), distanceKm, price, currency: "EUR", vehicleId, driverId, status, notes: "" });

  d.transaction(() => {
    insert(d, "vehicles", veh("PO4821K", "ciagnik", "Volvo", "FH 460", 2021, "PL", 24000, 412300, "sprawny", 200, 95));
    insert(d, "vehicles", veh("WGM7733", "ciagnik", "Scania", "R 450", 2020, "PL", 24000, 587900, "sprawny", 25, 140));
    insert(d, "vehicles", veh("DW6K220", "ciagnik", "MAN", "TGX 18.510", 2022, "PL", 24000, 301200, "sprawny", 310, -5));
    insert(d, "vehicles", veh("LU8812E", "solo", "Mercedes-Benz", "Actros 2530", 2019, "PL", 14000, 336800, "serwis", 120, 60));
    insert(d, "vehicles", veh("1SK4417", "ciagnik", "DAF", "XF 480", 2023, "CZ", 24000, 168000, "sprawny", 250, 330));
    insert(d, "vehicles", veh("KR5W120", "bus", "Mercedes-Benz", "Sprinter 316", 2022, "PL", 1200, 142500, "sprawny", 180, 210));

    insert(d, "drivers", drv("Marek Zieliński", "+48 601 220 118", "tak", "aktywny", 640, 210, 900));
    insert(d, "drivers", drv("Andrzej Wójcik", "+48 502 118 440", "nie", "aktywny", 400, 18, 300));
    insert(d, "drivers", drv("Tomasz Kamiński", "+48 698 330 215", "nie", "aktywny", 150, 480, 60));
    insert(d, "drivers", drv("Piotr Lewandowski", "+48 515 007 612", "tak", "urlop", 500, 320, 700));
    insert(d, "drivers", drv("Krzysztof Mazur", "+48 724 480 931", "nie", "aktywny", 9, 260, 420));

    const orders = [
      ord("Tulip Flora B.V.", "Kwiaty cięte, naczepa chłodnia", 8800, 26, "Aalsmeer", "NL", 2, "Warszawa", "PL", 4, 1140, 1850, null, null, "nowe"),
      ord("Agro-Pol Sp. z o.o.", "Granulat paszowy w big-bagach", 21500, 22, "Bydgoszcz", "PL", 1, "Hamburg", "DE", 2, 590, 880, null, null, "nowe"),
      ord("Eurotech Parts SA", "Części samochodowe", 18400, 24, "Poznań", "PL", 1, "Lyon", "FR", 3, 1480, 1950, 1, 1, "przydzielone"),
      ord("Moravia Steel s.r.o.", "Stal walcowana w kręgach", 22000, null, "Wrocław", "PL", -1, "Mediolan", "IT", 1, 1250, 1720, 2, 2, "w_trasie"),
      ord("Bavaria Drinks GmbH", "Napoje w butelkach", 23500, 33, "Ostrawa", "CZ", -2, "Gdańsk", "PL", 0, 780, 1180, 5, 3, "w_trasie"),
      ord("Nordfrost Logistics GmbH", "Mrożonki, temp. -18°C", 19800, 26, "Warszawa", "PL", -8, "Berlin", "DE", -7, 580, 1100, 1, 1, "dostarczone"),
      ord("Agro-Pol Sp. z o.o.", "Nawozy, worki 25 kg", 24000, 24, "Gdynia", "PL", -20, "Rotterdam", "NL", -17, 1350, 2300, 2, 2, "dostarczone"),
    ];
    orders.forEach((o) => insert(d, "orders", o));
    d.exec("UPDATE orders SET orderNo = 'ZL/' || strftime('%Y','now') || '/' || printf('%04d', id)");
  })();
}
