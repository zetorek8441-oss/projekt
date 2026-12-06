// Pure validation shared by the API (server-side, authoritative) and the forms (client-side, UX).

export const FUELS = ["benzyna", "diesel", "lpg", "hybryda", "elektryczny"] as const;
export const STATUSES = ["aktywny", "serwis", "wycofany"] as const;
export const COUNTRIES: Record<string, string> = {
  PL: "Polska",
  DE: "Niemcy",
  CZ: "Czechy",
  SK: "Słowacja",
  AT: "Austria",
  FR: "Francja",
  NL: "Holandia",
  HU: "Węgry",
};

export type VehicleInput = {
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

export type TripInput = {
  tripDate: string;
  fromCity: string;
  toCity: string;
  km: number;
  driver: string;
};

export type Errors = Record<string, string>;
export type Result<T> = { ok: true; data: T } | { ok: false; errors: Errors };

const str = (v: unknown) => (typeof v === "string" ? v.trim() : "");
const num = (v: unknown) => {
  if (typeof v === "number") return v;
  if (typeof v === "string" && v.trim() !== "") return Number(v);
  return NaN;
};
const isDate = (s: string) => /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s));
const asObject = (body: unknown): Record<string, unknown> =>
  body && typeof body === "object" && !Array.isArray(body) ? (body as Record<string, unknown>) : {};

export function validateVehicle(body: unknown): Result<VehicleInput> {
  const b = asObject(body);
  const errors: Errors = {};

  const plate = str(b.plate).toUpperCase().replace(/\s+/g, "");
  if (!/^[A-Z0-9]{4,8}$/.test(plate)) errors.plate = "Tablica: 4–8 znaków, litery i cyfry (np. WU4821K).";

  const vin = str(b.vin).toUpperCase();
  if (!/^[A-HJ-NPR-Z0-9]{17}$/.test(vin)) errors.vin = "VIN musi mieć 17 znaków (bez liter I, O, Q).";

  const make = str(b.make);
  if (make.length < 2 || make.length > 40) errors.make = "Marka: od 2 do 40 znaków.";

  const model = str(b.model);
  if (model.length < 1 || model.length > 60) errors.model = "Model: od 1 do 60 znaków.";

  const maxYear = new Date().getFullYear() + 1;
  const year = num(b.year);
  if (!Number.isInteger(year) || year < 1980 || year > maxYear) errors.year = `Rok produkcji: 1980–${maxYear}.`;

  const country = str(b.country);
  if (!Object.hasOwn(COUNTRIES, country)) errors.country = "Wybierz kraj rejestracji.";

  const fuel = str(b.fuel);
  if (!(FUELS as readonly string[]).includes(fuel)) errors.fuel = "Wybierz rodzaj paliwa.";

  const status = str(b.status) || "aktywny";
  if (!(STATUSES as readonly string[]).includes(status)) errors.status = "Wybierz status.";

  const mileage = num(b.mileage);
  if (!Number.isInteger(mileage) || mileage < 0 || mileage > 2_000_000)
    errors.mileage = "Przebieg: liczba całkowita od 0 do 2 000 000 km.";

  const insuranceUntil = str(b.insuranceUntil);
  if (!isDate(insuranceUntil)) errors.insuranceUntil = "Podaj datę ważności OC (RRRR-MM-DD).";

  if (Object.keys(errors).length > 0) return { ok: false, errors };
  return {
    ok: true,
    data: { plate, vin, make, model, year, country, fuel, mileage, status, insuranceUntil },
  };
}

export function validateTrip(body: unknown): Result<TripInput> {
  const b = asObject(body);
  const errors: Errors = {};

  const tripDate = str(b.tripDate);
  if (!isDate(tripDate)) errors.tripDate = "Podaj datę przejazdu (RRRR-MM-DD).";

  const fromCity = str(b.fromCity);
  if (fromCity.length < 2 || fromCity.length > 80) errors.fromCity = "Miejsce wyjazdu: od 2 do 80 znaków.";

  const toCity = str(b.toCity);
  if (toCity.length < 2 || toCity.length > 80) errors.toCity = "Miejsce docelowe: od 2 do 80 znaków.";

  const km = num(b.km);
  if (!Number.isInteger(km) || km < 1 || km > 5000) errors.km = "Dystans: liczba całkowita od 1 do 5000 km.";

  const driver = str(b.driver);
  if (driver.length < 2 || driver.length > 80) errors.driver = "Kierowca: od 2 do 80 znaków.";

  if (Object.keys(errors).length > 0) return { ok: false, errors };
  return { ok: true, data: { tripDate, fromCity, toCity, km, driver } };
}
