# Flota Samochodowa — dyspozytura floty ciężarowej

Aplikacja dla spedytora i dyspozytora firmy transportowej, która jeździ po Europie. W jednym miejscu: zlecenia transportowe, ciągniki i samochody ciężarowe, kierowcy oraz terminy dokumentów. Aplikacja pilnuje reguł, które dyspozytor zwykle sprawdza z głowy.

Projekt zaliczeniowy — Frameworki programowania, Informatyka I stopnia, sem. VII, rok 2026/2027.

## 1. Opis projektu

- **Dla kogo:** spedytor / dyspozytor małej lub średniej firmy transportowej (transport drogowy FTL, kraje UE).
- **Problem:** zlecenia, tabor i kierowcy żyją w arkuszach i mailach. Łatwo przydzielić zajęty zestaw, przeładować pojazd albo wysłać kierowcę z wygasłą kartą.
- **Zasoby (CRUD):** zlecenia, pojazdy, kierowcy.

### Najważniejsze funkcje

| Funkcja | Co robi |
|---|---|
| **Pulpit dyspozytora** | Zlecenia do przydzielenia, zestawy w trasie, najbliższe wyjazdy, liczba wolnych pojazdów i kierowców, przychód z 30 dni, lista dokumentów wygasających w 30 dni. |
| **Zlecenia** | Klient, ładunek (masa, palety), załadunek i rozładunek (miejsce, kraj, data), dystans, stawka w EUR lub PLN, uwagi. Numer `ZL/rok/0001` nadawany automatycznie. |
| **Przydział jednym formularzem** | Lista pojazdów pokazuje ładowność i blokuje te, które są za małe dla ładunku. Po wybraniu pojazdu i kierowcy status zmienia się na „Przydzielone”. |
| **Przepływ statusu jednym kliknięciem** | Nowe → Przydzielone → W trasie → Dostarczone, plus Anuluj / Otwórz ponownie. |
| **Kontrola reguł (serwer)** | Odrzuca: ładunek cięższy niż ładowność, pojazd w serwisie, kierowcę na urlopie, nakładające się terminy tego samego pojazdu lub kierowcy (409), dokumenty wygasające przed końcem zlecenia (OC/AC, badanie techniczne, prawo jazdy, karta kierowcy, kod 95). |
| **Przebieg liczy się sam** | Po oznaczeniu zlecenia jako dostarczone dystans dolicza się do przebiegu pojazdu. |
| **Pojazdy i kierowcy** | Rejestr z terminami dokumentów (kolor i licznik dni, gdy zostało ≤ 30 dni lub po terminie), wyszukiwaniem, filtrem statusu, historią zleceń. |
| **Bezpieczne usuwanie** | Potwierdzenie w oknie dialogowym. Pojazd lub kierowca z aktywnym zleceniem nie da się usunąć. |
| **Powiadomienia** | Krótki komunikat w rogu ekranu po zapisie („Zapisano”), usunięciu i zmianie statusu zlecenia. |

### Strony aplikacji

| Adres | Co pokazuje |
|---|---|
| `/` | **Pulpit dyspozytora:** liczniki (do przydzielenia, w trasie, wolne zestawy, przychód), listy zleceń do przydzielenia / w trasie / najbliższych wyjazdów oraz dokumenty wygasające w 30 dni. |
| `/zlecenia` | Lista zleceń z wyszukiwaniem, filtrem statusu i stronicowaniem. |
| `/zlecenia/nowy` | Formularz nowego zlecenia (klient, ładunek, załadunek, rozładunek, rozliczenie, przydział). |
| `/zlecenia/[id]` | **Strona dynamiczna:** szczegóły zlecenia, przyciski przepływu (wyjazd, dostarczone, anuluj), edycja i usuwanie. |
| `/zlecenia/[id]/edytuj` | Edycja zlecenia i zmiana przydziału pojazdu oraz kierowcy. |
| `/pojazdy`, `/pojazdy/nowy` | Lista pojazdów (wyszukiwanie, filtr stanu) i formularz nowego pojazdu. |
| `/pojazdy/[id]`, `/pojazdy/[id]/edytuj` | Karta pojazdu z terminami dokumentów i historią zleceń oraz edycja. |
| `/kierowcy`, `/kierowcy/nowy` | Lista kierowców (wyszukiwanie, filtr dostępności) i formularz nowego kierowcy. |
| `/kierowcy/[id]`, `/kierowcy/[id]/edytuj` | Karta kierowcy z terminami dokumentów i historią zleceń oraz edycja. |

Wszystkie listy, formularze i strony szczegółów używają tych samych komponentów (`ResourceList`, `ResourceForm`, strona `[res]/[id]`), sterowanych definicją pól z `lib/schema.ts`. Każda lista ma stany ładowania (szkielety), pusty i błędu.

### Zrzuty ekranu

| Pulpit | Lista zleceń | Szczegóły zlecenia |
|---|---|---|
| ![Pulpit](docs/screenshots/pulpit.png) | ![Zlecenia](docs/screenshots/zlecenia.png) | ![Zlecenie](docs/screenshots/zlecenie-szczegoly.png) |

Widok na telefonie: ![Zlecenia na telefonie](docs/screenshots/zlecenia-mobile.png)

## 2. Wykorzystane frameworki

| Nazwa | Wersja | Kategoria | Rola w projekcie | Wykorzystane elementy |
|---|---|---|---|---|
| Next.js | 16.5.0 | A — framework aplikacji | Routing plikowy (App Router), strony serwerowe i klienckie, Route Handlers jako API REST | `app/[res]/…` (strony dynamiczne), `app/api/**/route.ts`, `loading.tsx`, `error.tsx`, `not-found.tsx`, `next/font`, `next/link`, `next/navigation` |
| Tailwind CSS | 4.3.3 | B — framework UI | Siatka, responsywność, tokeny kolorów i typografii z `DESIGN.md` | `@theme` w `app/globals.css`, klasy utility, układ `lg:` / `sm:` |
| Playwright | 1.65.2 | C — framework testowy | Testy end-to-end i testy API (`request`) w Chromium | `tests/fleet.spec.ts`, `playwright.config.ts` |

Dodatkowo `better-sqlite3` (zapis w pliku SQLite) — biblioteka, nie framework.

Uzasadnienie wyboru: Tailwind zamiast Bootstrap, bo pozwala zbudować własny wygląd zgodny z `DESIGN.md`. Playwright zamiast Cypress, bo ma wbudowany runner, prawdziwą przeglądarkę i testuje też API.

## 3. Wymagania

- Node.js 20+ (testowano na 22.14.0), npm 11.

## 4. Instalacja i uruchomienie

```powershell
npm install
Copy-Item .env.example .env
npm run dev
```

Aplikacja: http://localhost:3000. Pierwsze uruchomienie tworzy bazę i wypełnia ją przykładowymi danymi (6 pojazdów, 5 kierowców, 7 zleceń; daty liczone względem dzisiaj).

Wersja produkcyjna:

```powershell
npm run build
npm run start
```

| Zmienna (`.env`) | Opis | Domyślnie |
|---|---|---|
| `FLOTA_DB_PATH` | Ścieżka do pliku SQLite | `./data/flota.db` |

Uwaga: wersja 2 schematu bazy zastępuje wcześniejszy schemat pojazdów osobowych. Przy pierwszym uruchomieniu stare tabele są usuwane (`PRAGMA user_version`).

## 5. Uruchomienie testów

```powershell
npx playwright install chromium
npm test
```

9 testów (Chromium, osobna baza `data/e2e.db`, port 3100):

1. Pulpit pokazuje zlecenia do przydzielenia i alerty dokumentów.
2. Lista zleceń: wyszukiwanie i filtr statusu.
3. Dodanie pojazdu ciężarowego przez formularz.
4. Edycja pojazdu w formularzu: zmiana marki i przebiegu, powiadomienie „Zapisano zmiany”, zmiana widoczna w API.
5. Pełny przepływ zlecenia: nowe → przydział → w trasie → dostarczone, wraz ze wzrostem przebiegu pojazdu.
6. Usunięcie kierowcy wymaga potwierdzenia (anulowanie niczego nie usuwa).
7. **Negatywny:** rozładunek przed załadunkiem nie jest wysyłany, formularz pokazuje błąd.
8. API: 400 przy złych danych, 404 przy braku zasobu, 409 przy duplikacie tablicy.
9. API: reguły przydziału — przekroczona ładowność (400), konflikt terminów (409), wygasła karta kierowcy (400), wyjazd bez przydziału (400).

## 6. API

Dane w JSON. Błędy mają postać `{ "error": "...", "errors": { "pole": "komunikat" } }`.

| Metoda | Ścieżka | Opis | Kody |
|---|---|---|---|
| GET | `/api/orders?q=&status=&vehicleId=&driverId=&page=&limit=` | Lista zleceń z wyszukiwaniem, filtrem i stronicowaniem | 200 |
| POST | `/api/orders` | Nowe zlecenie | 201, 400, 409 |
| GET / PUT / DELETE | `/api/orders/:id` | Odczyt, edycja, usunięcie | 200, 204, 400, 404, 409 |
| PATCH | `/api/orders/:id/status` | Zmiana statusu `{ "status": "w_trasie" }` | 200, 400, 404, 409 |
| GET, POST | `/api/vehicles` | Lista (`q`, `status`, `page`, `limit`) i dodanie pojazdu | 200, 201, 400, 409 |
| GET / PUT / DELETE | `/api/vehicles/:id` | Odczyt, edycja, usunięcie pojazdu | 200, 204, 400, 404, 409 |
| GET, POST | `/api/drivers` | Lista i dodanie kierowcy | 200, 201, 400 |
| GET / PUT / DELETE | `/api/drivers/:id` | Odczyt, edycja, usunięcie kierowcy | 200, 204, 400, 404, 409 |
| GET | `/api/options` | Pojazdy sprawne i kierowcy aktywni do przydziału | 200 |

Statusy zlecenia: `nowe`, `przydzielone`, `w_trasie`, `dostarczone`, `anulowane`. Stan pojazdu: `sprawny`, `serwis`, `wycofany`. Dostępność kierowcy: `aktywny`, `urlop`, `nieaktywny`. Zlecenie dostarczone jest zamknięte (zmiana statusu zwraca 409).

Przykład — żądanie:

```http
POST /api/orders
Content-Type: application/json

{ "client": "Eurotech Parts SA", "cargo": "Części samochodowe", "weightKg": 18400, "pallets": 24,
  "loadPlace": "Poznań", "loadCountry": "PL", "loadDate": "2026-12-10",
  "unloadPlace": "Lyon", "unloadCountry": "FR", "unloadDate": "2026-12-12",
  "distanceKm": 1480, "price": 1950, "currency": "EUR", "vehicleId": 1, "driverId": 1 }
```

Odpowiedź `201 Created`:

```json
{ "id": 8, "orderNo": "ZL/2026/0008", "status": "przydzielone", "vehicleId": 1, "driverId": 1,
  "vehiclePlate": "PO4821K", "driverName": "Marek Zieliński", "client": "Eurotech Parts SA", "...": "..." }
```

Przykład błędu — pojazd zajęty w tym terminie, `409 Conflict`:

```json
{ "error": "Konflikt terminów: wybrany zasób ma już inne zlecenie w tym czasie.",
  "errors": { "vehicleId": "Pojazd jest zajęty: ZL/2026/0003 (07.12.2026 – 09.12.2026)." } }
```

## 7. Struktura kodu

- `lib/schema.ts` — jedna definicja pól trzech zasobów: kolumny, walidacja, formularze, strony szczegółów.
- `lib/orders.ts` — reguły dyspozytora (ładowność, terminy, dokumenty, konflikty, przebieg).
- `lib/repo.ts`, `lib/repos.ts` — CRUD na SQLite; `lib/api.ts` — wspólne handlery REST.
- `components/fleet/` — `ResourceForm`, `ResourceList`, `StatusActions`, `DeleteButton`, `primitives`.
- `DESIGN.md` — reguły wyglądu (kierunek „editorial logbook”, fonty, kolory).

## 8. Bezpieczeństwo

- Walidacja po stronie **serwera** (`validate` w `lib/schema.ts`) przed każdym zapisem. W formularzu ta sama funkcja daje tylko podpowiedzi.
- Zapytania SQL tylko z parametrami nazwanymi. Nazwy kolumn pochodzą ze schematu w kodzie, nie od użytkownika. Frazy wyszukiwania mają usunięte znaki `%` i `_`.
- `.env` w `.gitignore`, w repozytorium tylko `.env.example`. Katalog `data/` poza repozytorium.
- Usuwanie wymaga potwierdzenia, a zasoby z aktywnymi zleceniami są chronione.
- Audyt zależności: `npm audit` → **found 0 vulnerabilities** (2026-12-06).
- Ograniczenie: brak logowania i ról (element dodatkowy, niezrealizowany). Aplikacja jest przeznaczona do zaufanej sieci firmy.
