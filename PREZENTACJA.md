# Ściągawka do prezentacji (ok. 10 minut)

Slajdów nie trzeba: pokazujesz działającą aplikację, kod i README. Punkty: demonstracja aplikacji i testów 8, omówienie frameworków 6, odpowiedzi na pytania 6.

## Przed prezentacją (5 minut wcześniej)

Dane przykładowe mają daty liczone od dnia pierwszego uruchomienia. Żeby demo miało świeże terminy, usuń starą bazę i zbuduj aplikację:

```powershell
Remove-Item data\flota.db* -ErrorAction SilentlyContinue
npm run build
npm run start
```

Aplikacja: http://localhost:3000. Miej otwarte: przeglądarkę, edytor z kodem i terminal. Sprawdź `npm test` na sucho (powinno być 9 zielonych).

## Plan czasowy

| Czas | Etap | Co robisz |
|---|---|---|
| 1 min | Wprowadzenie | Patrz niżej, „Co powiedzieć na start”. |
| 4 min | Demonstracja | Patrz niżej, „Scenariusz demo”. |
| 1 min | Testy | `npm test`, pokaż wynik 9 passed, omów jeden test. |
| 2 min | Frameworki | Patrz niżej, „Frameworki”. |
| 2–3 min | Pytania | Patrz niżej, „Pytania i odpowiedzi”. |

## Co powiedzieć na start (1 min)

„Aplikacja dla dyspozytora firmy transportowej, która wozi towary ciężarówkami po Europie. Zlecenia, pojazdy i kierowcy były w arkuszach i mailach, więc łatwo przydzielić zajęty zestaw, przeładować pojazd albo wysłać kierowcę z wygasłą kartą. Aplikacja trzyma zlecenia, tabor i kierowców w jednym miejscu i pilnuje tych reguł sama.”

## Scenariusz demo (4 min)

Dane z bazy startowej. Nazwy zleceń i tablic są takie jak w aplikacji.

1. **Pulpit** (`/`): pokaż „Do przydzielenia: 2”, listę „W trasie” i panel „Dokumenty” (np. DW6K220 po terminie na badaniu technicznym).
2. **Przydział i błąd 1: za mała ładowność.** Otwórz zlecenie `ZL/…/0001` (Aalsmeer → Warszawa, 8 800 kg), „Przydziel pojazd i kierowcę”. Na liście pojazdów bus `KR5W120` (1 200 kg) jest zablokowany z dopiskiem „za mała ładowność”. Powiedz, że serwer i tak odrzuci to z kodem 400.
3. **Błąd 2: konflikt terminów.** Wybierz `PO4821K` i dowolnego kierowcę, zapisz. Dostaniesz komunikat, że pojazd jest zajęty (zlecenie `0003`), to kod 409.
4. **Przydział poprawny.** Wybierz `1SK4417` i Tomasza Kamińskiego (lub Andrzeja Wójcika), zapisz. Pojawia się powiadomienie „Zapisano”, a status zmienia się na „Przydzielone”.
5. **Przepływ statusów.** Kliknij „Wyjazd — w trasie”, potem „Oznacz jako dostarczone”. Pokaż na karcie pojazdu `1SK4417`, że przebieg wzrósł o dystans zlecenia (1 140 km).
6. **Walidacja formularza.** `/zlecenia/nowy`: podaj rozładunek wcześniej niż załadunek. Błąd pojawia się przy polu i nic nie jest wysyłane.
7. **Edycja i usunięcie.** Zmień coś w pojeździe (`Edytuj`), pokaż powiadomienie. Kliknij „Usuń” i pokaż okno potwierdzenia (anuluj, nic się nie dzieje).
8. **Telefon.** Zmniejsz okno przeglądarki (F12, tryb urządzenia) i pokaż, że układ się składa.

## Testy (1 min)

```powershell
npm test
```

Omów dokładnie jeden, np. **negatywny**: „rozładunek przed załadunkiem nie jest wysyłany”. Test wypełnia formularz, klika „Zapisz” i sprawdza dwie rzeczy: pojawił się komunikat przy polu i żądanie `POST` do API nie poszło. Gdyby walidacja w formularzu przestała działać, test by się wywalił, bo wysłałoby się żądanie.

## Frameworki (2 min)

| Framework | Kategoria | Rola w projekcie | Dlaczego ten, a nie alternatywa |
|---|---|---|---|
| **Next.js** | A: aplikacja | Strony, routing z plików (`app/`), API REST w Route Handlers (`app/api/**/route.ts`), renderowanie po stronie serwera. Jeden projekt zamiast osobnego frontu i backendu. | Nuxt i SvelteKit robią to samo w innym ekosystemie. Next.js był omawiany na zajęciach i daje API i UI w jednym miejscu. |
| **Tailwind CSS** | B: UI | Układ, siatka, responsywność i cały wygląd (`app/globals.css` + klasy w komponentach). | Bootstrap byłby szybszy do prostych komponentów, ale wygląd byłby generyczny. Tailwind pozwolił zrobić własny motyw. Trudniejsze: samemu pisze się komponenty (przyciski, karty, okno dialogowe). |
| **Playwright** | C: testy | 9 testów end-to-end w prawdziwej przeglądarce plus testy API. | Cypress też robi E2E, ale Playwright ma wbudowany runner i `request` do testowania API w tym samym pliku. |

Dodatkowo `better-sqlite3`: to biblioteka (nie framework) do zapisu w pliku SQLite.

## Pytania i odpowiedzi

**Czym różni się framework od biblioteki? Do której grupy należą narzędzia w projekcie?**
Biblioteka: wywołujesz jej funkcje, kontrolujesz przepływ (np. `better-sqlite3`, React). Framework: narzuca strukturę i sam wywołuje Twój kod (Next.js woła moje strony i handlery zgodnie z układem plików). Next.js jest frameworkiem aplikacji, Tailwind frameworkiem UI, Playwright frameworkiem testowym. React to biblioteka, użyta w ramach Next.js.

**Dlaczego Tailwind, a nie Bootstrap? Co było prostsze, a co trudniejsze?**
Prostsze: własny wygląd i spójne tokeny kolorów (zapisane w `globals.css`). Trudniejsze: brak gotowych komponentów, więc przyciski, karty i dialog trzeba było napisać (`components/fleet/primitives.tsx`).

**Gdzie w projekcie odbywa się walidacja i dlaczego nie wystarczy walidacja w formularzu?**
Walidacja jest w jednym miejscu, `lib/schema.ts` (funkcja `validate`). Serwer wywołuje ją w `lib/api.ts` przed każdym zapisem. Formularz (`ResourceForm.tsx`) używa tej samej funkcji tylko po to, żeby pokazać błędy od razu. Sama walidacja w formularzu nie wystarczy, bo ktoś może wysłać żądanie bezpośrednio do API (curl, inny program) z pominięciem formularza. Reguły biznesowe (ładowność, konflikty, ważność dokumentów) są tylko na serwerze, w `lib/orders.ts`, bo wymagają danych z bazy.

**Czym różni się komponent serwerowy od klienckiego w Next.js?**
Serwerowy działa tylko na serwerze: może czytać bazę bezpośrednio i nie wysyła swojego kodu do przeglądarki. U mnie to strony w `app/` (np. szczegóły zlecenia czytają dane przez `repos[...]`) i pulpit. Kliencki ma `"use client"` na górze, działa w przeglądarce, ma stan i obsługę zdarzeń: `ResourceForm`, `ResourceList`, `StatusActions`, `DeleteButton`. Strony dynamiczne (`/zlecenia/[id]`) czytają dane per żądanie (`await connection()`), żeby liczby i terminy były aktualne.

**Co sprawdza wskazany test i co by się stało, gdyby funkcja przestała działać?**
Przykład: test „pełny przepływ zlecenia” tworzy pojazd i kierowcę przez API, zakłada zlecenie w UI z przydziałem, klika „Wyjazd” i „Dostarczone” i sprawdza, że przebieg pojazdu wzrósł o dystans. Gdyby zmiana statusu albo doliczanie przebiegu się zepsuły, test by się wywalił na odpowiednim kroku. Test „API: reguły przydziału” sprawdza kody 400 i 409 dla przeładowania, zajętego pojazdu i wygasłej karty.

**Które dane nie mogą trafić do repozytorium i jak to zabezpieczono?**
Hasła, klucze i dane dostępowe oraz plik `.env`. U mnie `.env` jest w `.gitignore`, a w repo jest `.env.example` z samą nazwą zmiennej (`FLOTA_DB_PATH`). Projekt nie ma haseł ani kluczy. Baza z danymi (`data/`) też jest w `.gitignore`.

**Jak zabezpieczono się przed SQL injection?**
Wszystkie zapytania używają parametrów nazwanych (`better-sqlite3`), a wartości od użytkownika nigdy nie są doklejane do SQL. Nazwy kolumn pochodzą ze schematu w kodzie, nie od użytkownika. W wyszukiwaniu usuwam znaki `%` i `_`.

**Co z logowaniem?**
Nie ma. To element dodatkowy, którego nie robiłem. Aplikacja jest przeznaczona do zaufanej sieci firmy. Można dodać go jako rozszerzenie.

**Dlaczego jedna definicja pól (`lib/schema.ts`)?**
Żeby formularz, walidacja, tabele w bazie i strona szczegółów zawsze były zgodne. Nowe pole dodaje się w jednym miejscu.

## Mapa kodu (gdy prowadzący zapyta „gdzie to jest?”)

| Co | Gdzie |
|---|---|
| Definicja pól, walidacja | `lib/schema.ts` |
| Baza, migracja, dane startowe | `lib/db.ts` |
| CRUD (zapytania SQL) | `lib/repo.ts`, `lib/repos.ts` |
| Reguły dyspozytora (ładowność, konflikty, dokumenty, przebieg) | `lib/orders.ts` |
| Statystyki pulpitu | `lib/stats.ts` |
| Handlery REST (wspólne) | `lib/api.ts`; trasy w `app/api/**/route.ts` |
| Strony | `app/page.tsx` (pulpit), `app/[res]/…` (listy, formularze, szczegóły) |
| Komponenty | `components/fleet/` (`ResourceList`, `ResourceForm`, `StatusActions`, `DeleteButton`, `Toaster`, `Sidebar`, `primitives`) |
| Testy | `tests/fleet.spec.ts`, `playwright.config.ts` |
| Wygląd | `app/globals.css`, `DESIGN.md` |

## Ograniczenia, o których warto powiedzieć samemu

- Brak logowania i ról.
- Strona nieistniejącego rekordu pokazuje komunikat 404, ale kod HTTP to 200 (strumieniowanie w Next.js 16).
- Wersja 2 schematu bazy usuwa starą bazę przy pierwszym uruchomieniu (zmiana modelu z pojazdów osobowych na ciężarowe).
