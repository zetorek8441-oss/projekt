# Flota Samochodowa (międzynarodowa)

Aplikacja do zarządzania międzynarodową flotą pojazdów: rejestr pojazdów (tablica, VIN, kraj rejestracji, paliwo, przebieg, status, ważność OC) oraz przejazdy przypisane do pojazdu.

Projekt zaliczeniowy — Frameworki programowania, Informatyka I stopnia, sem. VII, rok 2026/2027.

## 1. Opis projektu

- **Dla kogo:** dział floty firmy transportowej / logistycznej, który obsługuje pojazdy zarejestrowane w różnych krajach UE.
- **Problem:** brak jednego miejsca z aktualnym stanem pojazdów, przebiegiem, terminem OC i historią przejazdów (np. Warszawa → Berlin).
- **Główne funkcje:**
  - lista pojazdów z wyszukiwaniem (tablica, VIN, marka, model), filtrem statusu i stronicowaniem,
  - pełny CRUD pojazdu z walidacją po stronie formularza i serwera,
  - strona szczegółów `/pojazdy/[id]` z listą przejazdów i dodawaniem nowego przejazdu,
  - potwierdzenie przed usunięciem pojazdu (usunięcie kasuje też jego przejazdy).

## 2. Wykorzystane frameworki

| Nazwa | Wersja | Kategoria | Rola w projekcie | Wykorzystane elementy |
|---|---|---|---|---|
| Next.js | 16.5.0 | A — framework aplikacji | Routing oparty na plikach, strony (App Router), Route Handlers jako API REST, renderowanie serwerowe, `notFound`, `loading.tsx`/`error.tsx`, `next/font` | `app/`, `app/api/vehicles/**/route.ts`, `next/font/google`, `next/link`, `next/navigation` |
| Tailwind CSS | 4.3.3 | B — framework UI | Siatka, responsywność (`sm:`, `lg:`), style komponentów, tokeny kolorów i typografii z DESIGN.md (`@theme`) | `app/globals.css`, klasy utility w `components/fleet/*` |
| Playwright | 1.65.2 | C — framework testowy | Testy end-to-end w Chromium: scenariusze CRUD, walidacja, testy API | `tests/vehicles.spec.ts`, `playwright.config.ts` |

Dodatkowo: `better-sqlite3` (trwały zapis danych w pliku SQLite) — biblioteka, nie framework.

Alternatywy (uzasadnienie wyboru): zamiast Bootstrap wybrano Tailwind, bo pozwala na własny, spójny wygląd zgodny z dokumentem `DESIGN.md`; zamiast Cypress — Playwright (wbudowany runner, testy w prawdziwym Chromium, wsparcie dla API).

## 3. Wymagania

- Node.js 20 lub nowszy (testowano na Node 22.14.0), npm 11.
- Windows, macOS lub Linux.

## 4. Instalacja i uruchomienie

```powershell
npm install
Copy-Item .env.example .env
npm run dev
```

Aplikacja działa pod adresem http://localhost:3000/pojazdy.

Produkcyjnie:

```powershell
npm run build
npm run start
```

### Zmienne środowiskowe (`.env`)

| Zmienna | Opis | Domyślnie |
|---|---|---|
| `FLOTA_DB_PATH` | Ścieżka do pliku bazy SQLite. Plik tworzy się automatycznie; przy pierwszym uruchomieniu wypełnia się przykładowymi pojazdami. | `./data/flota.db` |

## 5. Uruchomienie testów

```powershell
npx playwright install chromium
npm test
```

Testy (6, Playwright, Chromium) uruchamiają aplikację na porcie 3100 z osobną bazą `data/e2e.db`:

1. **Lista** — lista wyświetla pojazdy z bazy.
2. **Dodanie** — nowy pojazd zapisuje się i otwiera jego szczegóły.
3. **Edycja** — zmiana marki w formularzu edycji jest widoczna w szczegółach.
4. **Usunięcie** — dialog potwierdzenia (Anuluj nic nie usuwa), po potwierdzeniu pojazd znika z listy.
5. **Scenariusz negatywny** — niepoprawne dane (tablica `!!`, krótki VIN) pokazują komunikaty przy polach i nie są wysyłane do API.
6. **API** — `POST` z błędnymi danymi zwraca 400 z listą błędów; nieistniejący zasób zwraca 404 (strona szczegółów pokazuje komunikat „Nie znaleziono pojazdu.”).

## 6. API

Bazowy adres: `/api/vehicles`. Dane w JSON. Błędy walidacji: **400** z polem `errors` (klucz = nazwa pola). Duplikat tablicy: **409**. Nieistniejący zasób: **404**.

| Metoda | Ścieżka | Opis | Kody |
|---|---|---|---|
| GET | `/api/vehicles?q=&status=&page=&limit=` | Lista z wyszukiwaniem, filtrem statusu i stronicowaniem (`limit` max 50) | 200 |
| POST | `/api/vehicles` | Dodanie pojazdu | 201, 400, 409 |
| GET | `/api/vehicles/:id` | Pojedynczy pojazd | 200, 404 |
| PUT | `/api/vehicles/:id` | Pełna edycja pojazdu | 200, 400, 404, 409 |
| DELETE | `/api/vehicles/:id` | Usunięcie pojazdu wraz z przejazdami | 204, 404 |
| GET | `/api/vehicles/:id/trips` | Przejazdy pojazdu (od najnowszych) | 200, 404 |
| POST | `/api/vehicles/:id/trips` | Dodanie przejazdu | 201, 400, 404 |

Pola pojazdu: `plate` (4–8 znaków, litery i cyfry), `vin` (17 znaków, bez I/O/Q), `make`, `model`, `year` (1980–rok następny), `country` (`PL`, `DE`, `CZ`, `SK`, `AT`, `FR`, `NL`, `HU`), `fuel` (`benzyna`, `diesel`, `lpg`, `hybryda`, `elektryczny`), `mileage` (0–2 000 000), `status` (`aktywny`, `serwis`, `wycofany`), `insuranceUntil` (`RRRR-MM-DD`).

Przykład — żądanie:

```http
POST /api/vehicles
Content-Type: application/json

{ "plate": "GD 12345", "vin": "WDB9634031L123987", "make": "Iveco", "model": "Daily",
  "year": 2022, "country": "PL", "fuel": "diesel", "mileage": 54000,
  "status": "aktywny", "insuranceUntil": "2028-05-01" }
```

Odpowiedź — `201 Created`:

```json
{ "id": 5, "plate": "GD12345", "vin": "WDB9634031L123987", "make": "Iveco", "model": "Daily",
  "year": 2022, "country": "PL", "fuel": "diesel", "mileage": 54000,
  "status": "aktywny", "insuranceUntil": "2028-05-01" }
```

Przykład błędu — `POST /api/vehicles` z `{ "plate": "x" }` → `400`:

```json
{ "error": "Popraw zaznaczone pola.", "errors": { "plate": "Tablica: 4–8 znaków, litery i cyfry (np. WU4821K).", "vin": "...", "...": "..." } }
```

## 7. Bezpieczeństwo

- Walidacja danych wykonywana jest **na serwerze** (`lib/validation.ts`) przed zapisem; ta sama funkcja działa w formularzu tylko jako podpowiedź dla użytkownika.
- Zapytania do bazy używają parametrów nazwanych (`better-sqlite3`), bez sklejania SQL z danymi wejściowymi. Fraza wyszukiwania ma usunięte znaki `%` i `_`.
- Plik `.env` jest w `.gitignore`; w repozytorium jest tylko `.env.example` bez wartości poufnych. Baza `data/` nie trafia do repozytorium.
- Usunięcie pojazdu wymaga potwierdzenia w oknie dialogowym.
- Audyt zależności: `npm audit` → **found 0 vulnerabilities** (stan na 2026-12-06; także `npm audit --omit=dev`).
- Ograniczenie: aplikacja nie ma logowania ani kontroli dostępu (element dodatkowy, nie zrealizowany).

## 8. Zrzuty ekranu

Do uzupełnienia przed oddaniem: 2–3 zrzuty (w tym widok mobilny) w `docs/screenshots/`.
