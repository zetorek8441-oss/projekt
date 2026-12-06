import { test, expect, type APIRequestContext, type Page } from "@playwright/test";

// Unique values per run so tests can be repeated against the same database.
const uniq = () => Date.now().toString(36).toUpperCase().slice(-6) + Math.floor(Math.random() * 90 + 10);
const iso = (offset: number) => new Date(Date.now() + offset * 86_400_000).toISOString().slice(0, 10);

const vehicleBody = (plate: string, extra = {}) => ({
  plate, type: "ciagnik", make: "Volvo", model: "FH 500", year: 2022, country: "PL", payloadKg: 24000,
  euroNorm: "6", mileage: 100000, status: "sprawny", insuranceUntil: iso(400), inspectionUntil: iso(400), ...extra,
});
const driverBody = (name: string) => ({
  name, phone: "+48 600 100 200", adr: "nie", status: "aktywny", licenseUntil: iso(800), cardUntil: iso(800), qualUntil: iso(800),
});
const orderBody = (extra = {}) => ({
  client: "Test Logistics GmbH", cargo: "Palety mieszane", weightKg: 12000, pallets: 24,
  loadPlace: "Poznań", loadCountry: "PL", loadDate: iso(40), unloadPlace: "Lyon", unloadCountry: "FR", unloadDate: iso(42),
  distanceKm: 1480, price: 1950, currency: "EUR", ...extra,
});

async function createVehicle(request: APIRequestContext, extra = {}) {
  const r = await request.post("/api/vehicles", { data: vehicleBody(`T${uniq()}`, extra) });
  expect(r.status()).toBe(201);
  return r.json();
}
async function createDriver(request: APIRequestContext, extra = {}) {
  const name = `Jan Testowy ${uniq()}`;
  const r = await request.post("/api/drivers", { data: { ...driverBody(name), ...extra } });
  expect(r.status()).toBe(201);
  return r.json();
}
const hydrated = (page: Page) => page.waitForLoadState("networkidle"); // React must own the inputs before filling them

test("pulpit pokazuje zlecenia do przydzielenia, trasę i alerty dokumentów", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: /Pulpit/ })).toBeVisible();
  await expect(page.getByRole("heading", { name: /Do przydzielenia/ })).toBeVisible();
  await expect(page.getByRole("heading", { name: /Dokumenty/ })).toBeVisible();
  await expect(page.getByRole("link", { name: "Nowe zlecenie" }).first()).toBeVisible();
});

test("lista zleceń: wyszukiwanie i filtr statusu", async ({ page }) => {
  await page.goto("/zlecenia");
  await hydrated(page);
  await page.getByPlaceholder(/numer zlecenia/).fill("Moravia");
  await expect(page.getByText("Moravia Steel s.r.o.").first()).toBeVisible();
  await page.getByPlaceholder(/numer zlecenia/).fill("Lyon");
  await expect(page.getByText("Eurotech Parts SA").first()).toBeVisible();
  await page.getByPlaceholder(/numer zlecenia/).fill("");
  await page.getByRole("button", { name: "W trasie" }).click();
  await expect(page.getByText("Moravia Steel s.r.o.").first()).toBeVisible();
  await expect(page.getByText("Eurotech Parts SA")).toHaveCount(0);
});

test("dodanie pojazdu ciężarowego przez formularz", async ({ page }) => {
  const plate = `T${uniq()}`;
  await page.goto("/pojazdy/nowy");
  await hydrated(page);
  await page.getByLabel("Tablica rejestracyjna").fill(plate);
  await page.getByLabel("Marka").fill("Scania");
  await page.getByRole("textbox", { name: "Model", exact: true }).fill("R 450");
  await page.getByLabel("Rok produkcji").fill("2022");
  await page.getByLabel("Ładowność (kg)").fill("24000");
  await page.getByLabel("Przebieg (km)").fill("120000");
  await page.getByLabel("OC / AC ważne do").fill(iso(300));
  await page.getByLabel("Badanie techniczne ważne do").fill(iso(300));
  await page.getByRole("button", { name: "Zapisz" }).click();
  await expect(page).toHaveURL(/\/pojazdy\/\d+$/);
  await expect(page.getByRole("heading", { name: plate })).toBeVisible();
});

test("edycja pojazdu w formularzu zapisuje zmiany i pokazuje powiadomienie", async ({ page, request }) => {
  const v = await createVehicle(request);
  await page.goto(`/pojazdy/${v.id}/edytuj`);
  await hydrated(page);
  await page.getByRole("textbox", { name: "Marka", exact: true }).fill("Iveco");
  await page.getByLabel("Przebieg (km)").fill("150000");
  await page.getByRole("button", { name: "Zapisz zmiany" }).click();

  await expect(page).toHaveURL(new RegExp(`/pojazdy/${v.id}$`));
  await expect(page.getByRole("status").filter({ hasText: "Zapisano zmiany" })).toBeVisible();
  await expect(page.getByText("Iveco", { exact: true })).toBeVisible();
  const after = await (await request.get(`/api/vehicles/${v.id}`)).json();
  expect(after.make).toBe("Iveco");
  expect(after.mileage).toBe(150000);
});

test("pełny przepływ zlecenia: nowe → przydział → w trasie → dostarczone", async ({ page, request }) => {
  const v = await createVehicle(request);
  const d = await createDriver(request);

  await page.goto("/zlecenia/nowy");
  await hydrated(page);
  await page.getByLabel("Klient (zleceniodawca)").fill("Flow Test Sp. z o.o.");
  await page.getByLabel("Opis ładunku").fill("Folia stretch, 20 palet");
  await page.getByLabel("Masa ładunku (kg)").fill("9000");
  await page.getByLabel("Miejsce załadunku").fill("Łódź");
  await page.getByLabel("Data załadunku").fill(iso(60));
  await page.getByLabel("Miejsce rozładunku").fill("Wiedeń");
  await page.getByLabel("Kraj rozładunku").selectOption("AT");
  await page.getByLabel("Data rozładunku").fill(iso(61));
  await page.getByLabel("Dystans (km)").fill("820");
  await page.getByLabel("Stawka za zlecenie").fill("1400");
  await page.getByLabel("Pojazd").selectOption(String(v.id));
  await page.getByLabel("Kierowca").selectOption(String(d.id));
  await page.getByRole("button", { name: "Zapisz" }).click();

  await expect(page).toHaveURL(/\/zlecenia\/\d+$/);
  await expect(page.getByText("Przydzielone").first()).toBeVisible();
  await page.getByRole("button", { name: "Wyjazd — w trasie" }).click();
  await expect(page.getByRole("button", { name: "Oznacz jako dostarczone" })).toBeVisible();
  await page.getByRole("button", { name: "Oznacz jako dostarczone" }).click();
  await expect(page.getByText("Zlecenie zrealizowane i zamknięte.")).toBeVisible();

  // Delivering adds the order's distance to the vehicle's odometer.
  const after = await (await request.get(`/api/vehicles/${v.id}`)).json();
  expect(after.mileage).toBe(100000 + 820);
});

test("usunięcie kierowcy wymaga potwierdzenia", async ({ page, request }) => {
  const d = await createDriver(request);
  await page.goto(`/kierowcy/${d.id}`);
  await hydrated(page);
  await page.getByRole("button", { name: "Usuń" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("button", { name: "Anuluj" }).click();
  await expect(dialog).toBeHidden();
  expect((await request.get(`/api/drivers/${d.id}`)).status()).toBe(200);

  await page.getByRole("button", { name: "Usuń" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Tak, usuń" }).click();
  await expect(page).toHaveURL(/\/kierowcy$/);
  expect((await request.get(`/api/drivers/${d.id}`)).status()).toBe(404);
});

test("negatywny: rozładunek przed załadunkiem nie jest wysyłany", async ({ page }) => {
  let posted = false;
  page.on("request", (r) => { if (r.method() === "POST" && r.url().includes("/api/orders")) posted = true; });
  await page.goto("/zlecenia/nowy");
  await hydrated(page);
  await page.getByLabel("Klient (zleceniodawca)").fill("Klient Testowy");
  await page.getByLabel("Opis ładunku").fill("Towar");
  await page.getByLabel("Masa ładunku (kg)").fill("1000");
  await page.getByLabel("Miejsce załadunku").fill("Kraków");
  await page.getByLabel("Data załadunku").fill(iso(30));
  await page.getByLabel("Miejsce rozładunku").fill("Praga");
  await page.getByLabel("Data rozładunku").fill(iso(28));
  await page.getByLabel("Dystans (km)").fill("500");
  await page.getByLabel("Stawka za zlecenie").fill("700");
  await page.getByRole("button", { name: "Zapisz" }).click();
  await expect(page.getByText("Rozładunek nie może być przed załadunkiem.")).toBeVisible();
  expect(posted).toBe(false);
});

test("API: walidacja 400, brak zasobu 404, duplikat tablicy 409", async ({ request }) => {
  const bad = await request.post("/api/vehicles", { data: { plate: "x" } });
  expect(bad.status()).toBe(400);
  expect((await bad.json()).errors.plate).toBeTruthy();
  expect((await request.get("/api/orders/999999")).status()).toBe(404);

  const v = await createVehicle(request);
  const dup = await request.post("/api/vehicles", { data: vehicleBody(v.plate) });
  expect(dup.status()).toBe(409);
});

test("API: reguły przydziału — ładowność, konflikt terminów, wygasły dokument", async ({ request }) => {
  const v = await createVehicle(request);
  const d = await createDriver(request);
  const d2 = await createDriver(request);

  // Cargo heavier than the vehicle's payload.
  const heavy = await request.post("/api/orders", { data: orderBody({ weightKg: 30000, vehicleId: v.id, driverId: d.id }) });
  expect(heavy.status()).toBe(400);
  expect((await heavy.json()).errors.vehicleId).toContain("ładowność");

  // First reservation works, an overlapping one for the same vehicle is a conflict.
  const first = await request.post("/api/orders", { data: orderBody({ vehicleId: v.id, driverId: d.id }) });
  expect(first.status()).toBe(201);
  expect((await first.json()).status).toBe("przydzielone");
  const clash = await request.post("/api/orders", { data: orderBody({ vehicleId: v.id, driverId: d2.id, loadDate: iso(41), unloadDate: iso(43) }) });
  expect(clash.status()).toBe(409);
  expect((await clash.json()).errors.vehicleId).toContain("zajęty");

  // Driver whose card expires before the job ends.
  const old = await createDriver(request, { cardUntil: iso(41) });
  const v2 = await createVehicle(request);
  const expired = await request.post("/api/orders", { data: orderBody({ vehicleId: v2.id, driverId: old.id }) });
  expect(expired.status()).toBe(400);
  expect((await expired.json()).errors.driverId).toContain("karta kierowcy");

  // Departure needs both resources.
  const loose = await request.post("/api/orders", { data: orderBody() });
  const id = (await loose.json()).id;
  const go = await request.patch(`/api/orders/${id}/status`, { data: { status: "w_trasie" } });
  expect(go.status()).toBe(400);
});
