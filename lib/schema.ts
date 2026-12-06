// Single source of truth for the three resources (vehicles, drivers, orders).
// The same definitions drive: SQL columns, server validation, form rendering and detail pages.
// Pure module (no database imports), so the browser can use it for instant form feedback.

export type Option = { value: string; label: string };
export type Data = Record<string, string | number | null>;
export type Errors = Record<string, string>;
export type Result = { ok: true; data: Data } | { ok: false; errors: Errors };
export type ResourceKey = "vehicles" | "drivers" | "orders";

export type FieldDef = {
  name: string;
  label: string;
  kind: "text" | "textarea" | "number" | "date" | "select" | "ref";
  group: string;
  options?: Option[];
  ref?: "vehicles" | "drivers";
  required?: boolean; // default true
  default?: string;
  min?: number; // text length or number value
  max?: number;
  decimal?: boolean; // number: allow 2 decimals
  pattern?: RegExp;
  patternMsg?: string;
  upper?: boolean;
  stripSpaces?: boolean;
  mono?: boolean;
  placeholder?: string;
  wide?: boolean; // spans both form columns
  editOnly?: boolean; // hidden on the "create" form
};

export type ResourceDef = {
  key: ResourceKey;
  slug: "pojazdy" | "kierowcy" | "zlecenia";
  table: string;
  singular: string;
  plural: string;
  newLabel: string;
  fields: FieldDef[];
  search: string[]; // columns searched by the text box
  statusField: string;
  orderBy: string;
  unique?: { field: string; message: string };
  check?: (d: Data) => Errors; // cross-field rules
};

const opt = (pairs: [string, string][]): Option[] => pairs.map(([value, label]) => ({ value, label }));

export const COUNTRIES = opt([
  ["PL", "Polska"], ["DE", "Niemcy"], ["CZ", "Czechy"], ["SK", "Słowacja"], ["AT", "Austria"],
  ["FR", "Francja"], ["NL", "Holandia"], ["BE", "Belgia"], ["IT", "Włochy"], ["ES", "Hiszpania"],
  ["HU", "Węgry"], ["RO", "Rumunia"], ["LT", "Litwa"], ["DK", "Dania"],
]);
export const VEHICLE_TYPES = opt([
  ["ciagnik", "Ciągnik siodłowy z naczepą"], ["solo", "Samochód ciężarowy solo"], ["bus", "Bus do 3,5 t"],
]);
export const VEHICLE_STATUS = opt([["sprawny", "Sprawny"], ["serwis", "W serwisie"], ["wycofany", "Wycofany"]]);
export const DRIVER_STATUS = opt([["aktywny", "Aktywny"], ["urlop", "Urlop / L4"], ["nieaktywny", "Nieaktywny"]]);
export const ORDER_STATUS = opt([
  ["nowe", "Nowe"], ["przydzielone", "Przydzielone"], ["w_trasie", "W trasie"],
  ["dostarczone", "Dostarczone"], ["anulowane", "Anulowane"],
]);

// Status values are unique across resources, so one lookup works for every badge.
export const STATUS_LABELS: Record<string, string> = Object.fromEntries(
  [...VEHICLE_STATUS, ...DRIVER_STATUS, ...ORDER_STATUS].map((o) => [o.value, o.label]),
);

const nextYear = new Date().getFullYear() + 1;
const GROUP_V = "Pojazd";
const GROUP_VD = "Dokumenty pojazdu";

export const vehicles: ResourceDef = {
  key: "vehicles", slug: "pojazdy", table: "vehicles", singular: "pojazd", plural: "Pojazdy", newLabel: "Nowy pojazd",
  search: ["plate", "make", "model"], statusField: "status", orderBy: "plate",
  unique: { field: "plate", message: "Pojazd o tej tablicy już istnieje." },
  fields: [
    { name: "plate", label: "Tablica rejestracyjna", kind: "text", group: GROUP_V, upper: true, stripSpaces: true, mono: true, placeholder: "PO 4821K", pattern: /^[A-Z0-9]{4,9}$/, patternMsg: "4–9 znaków: litery i cyfry." },
    { name: "type", label: "Rodzaj pojazdu", kind: "select", group: GROUP_V, options: VEHICLE_TYPES, default: "ciagnik" },
    { name: "make", label: "Marka", kind: "text", group: GROUP_V, min: 2, max: 40, placeholder: "Volvo" },
    { name: "model", label: "Model", kind: "text", group: GROUP_V, min: 1, max: 60, placeholder: "FH 460" },
    { name: "year", label: "Rok produkcji", kind: "number", group: GROUP_V, min: 1990, max: nextYear, mono: true },
    { name: "country", label: "Kraj rejestracji", kind: "select", group: GROUP_V, options: COUNTRIES, default: "PL" },
    { name: "payloadKg", label: "Ładowność (kg)", kind: "number", group: GROUP_V, min: 0, max: 40000, mono: true, placeholder: "24000" },
    { name: "euroNorm", label: "Norma emisji", kind: "select", group: GROUP_V, options: opt([["4", "EURO 4"], ["5", "EURO 5"], ["6", "EURO 6"]]), default: "6" },
    { name: "mileage", label: "Przebieg (km)", kind: "number", group: GROUP_V, min: 0, max: 5_000_000, mono: true },
    { name: "status", label: "Stan pojazdu", kind: "select", group: GROUP_V, options: VEHICLE_STATUS, default: "sprawny" },
    { name: "insuranceUntil", label: "OC / AC ważne do", kind: "date", group: GROUP_VD },
    { name: "inspectionUntil", label: "Badanie techniczne ważne do", kind: "date", group: GROUP_VD },
  ],
};

export const drivers: ResourceDef = {
  key: "drivers", slug: "kierowcy", table: "drivers", singular: "kierowca", plural: "Kierowcy", newLabel: "Nowy kierowca",
  search: ["name", "phone"], statusField: "status", orderBy: "name",
  fields: [
    { name: "name", label: "Imię i nazwisko", kind: "text", group: "Kierowca", min: 3, max: 80, placeholder: "Marek Zieliński" },
    { name: "phone", label: "Telefon", kind: "text", group: "Kierowca", mono: true, placeholder: "+48 601 220 118", pattern: /^\+?[0-9 ]{7,16}$/, patternMsg: "Np. +48 601 220 118." },
    { name: "adr", label: "Uprawnienia ADR", kind: "select", group: "Kierowca", options: opt([["nie", "Brak"], ["tak", "ADR (towary niebezpieczne)"]]), default: "nie" },
    { name: "status", label: "Dostępność", kind: "select", group: "Kierowca", options: DRIVER_STATUS, default: "aktywny" },
    { name: "licenseUntil", label: "Prawo jazdy C+E ważne do", kind: "date", group: "Dokumenty kierowcy" },
    { name: "cardUntil", label: "Karta kierowcy ważna do", kind: "date", group: "Dokumenty kierowcy" },
    { name: "qualUntil", label: "Kod 95 ważny do", kind: "date", group: "Dokumenty kierowcy" },
  ],
};

export const orders: ResourceDef = {
  key: "orders", slug: "zlecenia", table: "orders", singular: "zlecenie", plural: "Zlecenia", newLabel: "Nowe zlecenie",
  search: ["orderNo", "client", "loadPlace", "unloadPlace", "cargo"], statusField: "status", orderBy: "loadDate DESC, id DESC",
  fields: [
    { name: "client", label: "Klient (zleceniodawca)", kind: "text", group: "Klient i ładunek", min: 2, max: 100, placeholder: "Eurotech Parts SA", wide: true },
    { name: "cargo", label: "Opis ładunku", kind: "text", group: "Klient i ładunek", min: 2, max: 200, placeholder: "Części samochodowe, 24 palety", wide: true },
    { name: "weightKg", label: "Masa ładunku (kg)", kind: "number", group: "Klient i ładunek", min: 1, max: 40000, mono: true },
    { name: "pallets", label: "Liczba palet", kind: "number", group: "Klient i ładunek", required: false, min: 0, max: 100, mono: true },
    { name: "loadPlace", label: "Miejsce załadunku", kind: "text", group: "Załadunek", min: 2, max: 100, placeholder: "Poznań" },
    { name: "loadCountry", label: "Kraj załadunku", kind: "select", group: "Załadunek", options: COUNTRIES, default: "PL" },
    { name: "loadDate", label: "Data załadunku", kind: "date", group: "Załadunek" },
    { name: "unloadPlace", label: "Miejsce rozładunku", kind: "text", group: "Rozładunek", min: 2, max: 100, placeholder: "Hamburg" },
    { name: "unloadCountry", label: "Kraj rozładunku", kind: "select", group: "Rozładunek", options: COUNTRIES, default: "DE" },
    { name: "unloadDate", label: "Data rozładunku", kind: "date", group: "Rozładunek" },
    { name: "distanceKm", label: "Dystans (km)", kind: "number", group: "Rozliczenie", min: 1, max: 10000, mono: true },
    { name: "price", label: "Stawka za zlecenie", kind: "number", group: "Rozliczenie", min: 0, max: 1_000_000, decimal: true, mono: true },
    { name: "currency", label: "Waluta", kind: "select", group: "Rozliczenie", options: opt([["EUR", "EUR"], ["PLN", "PLN"]]), default: "EUR" },
    { name: "vehicleId", label: "Pojazd", kind: "ref", ref: "vehicles", group: "Przydział", required: false },
    { name: "driverId", label: "Kierowca", kind: "ref", ref: "drivers", group: "Przydział", required: false },
    { name: "status", label: "Status zlecenia", kind: "select", group: "Przydział", options: ORDER_STATUS, default: "nowe", editOnly: true },
    { name: "notes", label: "Uwagi dla kierowcy", kind: "textarea", group: "Przydział", required: false, max: 500, wide: true },
  ],
  check: (d): Errors =>
    d.loadDate && d.unloadDate && String(d.unloadDate) < String(d.loadDate)
      ? { unloadDate: "Rozładunek nie może być przed załadunkiem." }
      : {},
};

export const RESOURCES: Record<ResourceKey, ResourceDef> = { vehicles, drivers, orders };
export const bySlug = (slug: string): ResourceDef | undefined => Object.values(RESOURCES).find((r) => r.slug === slug);

export const labelOf = (f: FieldDef, value: string | number | null) =>
  f.options?.find((o) => o.value === String(value))?.label ?? String(value ?? "—");

const isDate = (s: string) => /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s));

// Validates and normalises input. Used by the API (authoritative) and by forms (hints only).
export function validate(res: ResourceDef, body: unknown): Result {
  const b = body && typeof body === "object" && !Array.isArray(body) ? (body as Record<string, unknown>) : {};
  const errors: Errors = {};
  const data: Data = {};

  for (const f of res.fields) {
    const raw = b[f.name];
    let s = typeof raw === "string" ? raw.trim() : typeof raw === "number" ? String(raw) : "";
    if (f.upper) s = s.toUpperCase();
    if (f.stripSpaces) s = s.replace(/\s+/g, "");
    if (s === "" && f.default !== undefined) s = f.default;

    if (s === "") {
      if (f.required === false) data[f.name] = f.kind === "text" || f.kind === "textarea" ? "" : null;
      else errors[f.name] = "To pole jest wymagane.";
      continue;
    }

    switch (f.kind) {
      case "text":
      case "textarea": {
        const min = f.min ?? 1;
        const max = f.max ?? (f.kind === "textarea" ? 500 : 200);
        if (s.length < min || s.length > max) errors[f.name] = `Wpisz od ${min} do ${max} znaków.`;
        else if (f.pattern && !f.pattern.test(s)) errors[f.name] = f.patternMsg ?? "Niepoprawny format.";
        else data[f.name] = s;
        break;
      }
      case "number": {
        const n = Number(s.replace(",", "."));
        const min = f.min ?? 0;
        const max = f.max ?? 1_000_000_000;
        if (!Number.isFinite(n) || (!f.decimal && !Number.isInteger(n))) errors[f.name] = f.decimal ? "Podaj liczbę." : "Podaj liczbę całkowitą.";
        else if (n < min || n > max) errors[f.name] = `Dozwolony zakres: ${min}–${max}.`;
        else data[f.name] = f.decimal ? Math.round(n * 100) / 100 : n;
        break;
      }
      case "date":
        if (!isDate(s)) errors[f.name] = "Podaj datę (RRRR-MM-DD).";
        else data[f.name] = s;
        break;
      case "select":
        if (!f.options?.some((o) => o.value === s)) errors[f.name] = "Wybierz wartość z listy.";
        else data[f.name] = s;
        break;
      case "ref": {
        const n = Number(s);
        if (!Number.isInteger(n) || n <= 0) errors[f.name] = "Wybierz wartość z listy.";
        else data[f.name] = n;
        break;
      }
    }
  }

  if (Object.keys(errors).length === 0 && res.check) Object.assign(errors, res.check(data));
  return Object.keys(errors).length > 0 ? { ok: false, errors } : { ok: true, data };
}
