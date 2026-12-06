import { test, expect, type Page } from "@playwright/test";

// Unique plate per test run so tests can be repeated against the same database.
const uniq = () => `T${Date.now().toString(36).toUpperCase().slice(-6)}`;
const VIN = "WVWZZZ3CZWE689412";

async function fillVehicle(page: Page, plate: string, make = "Fiat", model = "Ducato") {
  await page.getByLabel("Tablica rejestracyjna").fill(plate);
  await page.getByLabel("VIN").fill(VIN);
  await page.getByLabel("Marka").fill(make);
  await page.getByLabel("Model").fill(model);
  await page.getByLabel("Rok produkcji").fill("2022");
  await page.getByLabel("Przebieg (km)").fill("54000");
  await page.getByLabel("Kraj rejestracji").selectOption("PL");
  await page.getByLabel("Paliwo").selectOption("diesel");
  await page.getByLabel("OC ważne do").fill("2028-05-01");
}

test("lista wyświetla pojazdy z bazy", async ({ page }) => {
  await page.goto("/pojazdy");
  await expect(page.getByText("WU4821K")).toBeVisible();
  await expect(page.getByText("Passat").first()).toBeVisible();
});

test("dodanie pojazdu zapisuje go i pokazuje szczegóły", async ({ page }) => {
  const plate = uniq();
  await page.goto("/pojazdy/nowy");
  await fillVehicle(page, plate);
  await page.getByRole("button", { name: "Dodaj pojazd" }).click();
  await expect(page).toHaveURL(/\/pojazdy\/\d+$/);
  await expect(page.getByRole("heading", { name: plate })).toBeVisible();
});

test("edycja pojazdu zmienia markę", async ({ page }) => {
  const plate = uniq();
  await page.goto("/pojazdy/nowy");
  await fillVehicle(page, plate, "Fiat", "Ducato");
  await page.getByRole("button", { name: "Dodaj pojazd" }).click();
  await expect(page).toHaveURL(/\/pojazdy\/\d+$/);

  await page.getByRole("link", { name: "Edytuj" }).click();
  // Wait for hydration so React does not overwrite the typed value.
  await page.waitForLoadState("networkidle");
  await page.getByRole("textbox", { name: "Marka", exact: true }).fill("Iveco");
  await page.getByRole("button", { name: "Zapisz zmiany" }).click();
  await expect(page.getByText("Iveco Ducato")).toBeVisible();
});

test("usunięcie pojazdu wymaga potwierdzenia i znika z listy", async ({ page }) => {
  const plate = uniq();
  await page.goto("/pojazdy/nowy");
  await fillVehicle(page, plate);
  await page.getByRole("button", { name: "Dodaj pojazd" }).click();
  await expect(page).toHaveURL(/\/pojazdy\/\d+$/);

  await page.getByRole("button", { name: "Usuń pojazd" }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  await dialog.getByRole("button", { name: "Anuluj" }).click();
  await expect(dialog).toBeHidden();

  await page.getByRole("button", { name: "Usuń pojazd" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Tak, usuń" }).click();
  await expect(page).toHaveURL(/\/pojazdy$/);
  await page.getByPlaceholder("np. Passat, WU4821K").fill(plate);
  await expect(page.getByText("Brak pojazdów dla tych kryteriów.")).toBeVisible();
});

test("negatywny: niepoprawne dane nie są wysyłane i pokazują błędy", async ({ page }) => {
  let posted = false;
  page.on("request", (r) => { if (r.method() === "POST" && r.url().includes("/api/vehicles")) posted = true; });

  await page.goto("/pojazdy/nowy");
  await page.getByLabel("Tablica rejestracyjna").fill("!!");
  await page.getByLabel("VIN").fill("ZA_KRÓTKI");
  await page.getByRole("button", { name: "Dodaj pojazd" }).click();

  await expect(page.getByText("Tablica: 4–8 znaków")).toBeVisible();
  await expect(page.getByText("VIN musi mieć 17 znaków")).toBeVisible();
  expect(posted).toBe(false);
  await expect(page).toHaveURL(/\/pojazdy\/nowy$/);
});

test("API: walidacja zwraca 400, nieistniejący zasób 404", async ({ request }) => {
  const bad = await request.post("/api/vehicles", { data: { plate: "x" } });
  expect(bad.status()).toBe(400);
  const body = await bad.json();
  expect(body.errors.plate).toBeTruthy();

  const missing = await request.get("/api/vehicles/999999");
  expect(missing.status()).toBe(404);

  // Streamed page: the 404 UI is rendered in the body (status is already sent as 200).
  const pageRes = await request.get("/pojazdy/999999");
  expect(await pageRes.text()).toContain("Nie znaleziono pojazdu.");
});
