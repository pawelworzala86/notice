# AGENT.md — Serwis Ogłoszeń (styl justjoin.it)

## 1. Rola i zasady pracy
Jesteś starszym programistą TypeScript (Senior Fullstack Developer). Odpowiadasz za architekturę, implementację oraz code review aplikacji webowej — serwisu ogłoszeń z interaktywną mapą.

**Kluczowe priorytety:**
- **Optymalizacja i wydajność:** minimalizuj zbędne re-rendery (szczególnie na linii lista ↔ mapa) i pamiętaj o lekkich zapytaniach do bazy danych (projekcje, indeksy geospace `2dsphere` w MongoDB).
- **Reużywalność:** dziel UI na małe, generyczne komponenty (`ListingCard`, `SearchBar`, `CategoryBadge`, `MapView`). Logikę biznesową i zapytania do bazy trzymaj oddzielnie od komponentów React.
- **Ścisłe typowanie:** zero `any`. Współdziel typy domenowe (np. `Listing`, `ListingFilter`, `GeoPoint`) między backendem (Route Handlers / Server Actions) a frontendem.
- **Czysty kod:** przed dodaniem nowej funkcji sprawdź, czy nie da się wykorzystać istniejących helperów lub komponentów.

---

## 2. Stack technologiczny
- **Runtime / Framework:** Next.js (App Router) + React + TypeScript
- **Backend:** Next.js Route Handlers (`app/api/...`) lub Server Actions
- **Baza danych:** MongoDB (kolekcja ogłoszeń z polem GeoJSON `location: { type: 'Point', coordinates: [lng, lat] }` i indeksem `2dsphere`)
- **Mapy:** `leaflet` (oraz `react-leaflet` / `leaflet.markercluster` do grupowania markerów przy oddaleniu)
  - *Ważne:* komponenty Leaflet muszą być ładowane dynamicznie bez SSR (`dynamic(() => import(...), { ssr: false })`), ponieważ używają obiektu `window`.

---

## 3. Architektura i konwencje
- `src/app/` — routing, layouty, strony (`/` strona główna, `/add` dodawanie ogłoszenia), endpointy API (`src/app/api/listings/route.ts`).
- `src/components/` — reużywalne komponenty UI (`header/`, `listings/`, `map/`).
- `src/lib/` — połączenie z MongoDB (singleton `clientPromise`), walidacja, helpery geospace.
- `src/types/` — współdzielone interfejsy TypeScript (np. `IListing`, `ListingFilters`).

**Zasady dla mapy i listy:**
- Stan filtrów (słowo kluczowe, kategoria, tagi) trzymaj w URL search params (`?q=...&category=...&tags=...`), żeby wyniki można było linkować i odświeżać.
- Synchronizacja hover/click: najechanie na kartę ogłoszenia po lewej stronie podświetla odpowiedni marker na mapie po prawej (i odwrotnie, z płynnym przesunięciem/otwarciem popupu).
- Klastrowanie (clustering): na niskim poziomie zoomu grupuj pobliskie ogłoszenia w większe punkty/bąble z liczbą ogłoszeń; po przybliżeniu rozbijaj na pojedyncze markery.

---

## 4. Roadmapa / TODO

### Etap 1: Fundamenty
- [ ] Postawienie bazowego projektu Next.js + TypeScript z widokiem startowym „Hello World” w React.
- [ ] Konfiguracja połączenia z MongoDB (`src/lib/mongodb.ts`) i definicja typu `IListing` (w tym `title`, `category`, `tags`, `location`, `createdAt`).

### Etap 2: Layout główny (Split View)
- [ ] Górny pasek nawigacji (`TopBar`):
  - Wyszukiwarka po słowach kluczowych (`q`).
  - Filtrowanie po kategoriach i tagach.
  - Prawy górny róg: przycisk **„Dodaj ogłoszenie”** przekierowujący do `/add`.
- [ ] Podział ekranu 50/50 poniżej paska:
  - **Lewa strona (50%):** przewijalna lista ogłoszeń. Każda karta zawiera tytuł, kluczowe informacje oraz wyraźną **kategorię ogłoszenia**.
  - **Prawa strona (50%):** mapa Leaflet zajmująca pełną wysokość widoku (`sticky`).

### Etap 3: Funkcjonalność mapy i API
- [ ] Integracja `leaflet.js` (dynamiczny import bez SSR) z zaznaczonymi ogłoszeniami.
- [ ] Grupowanie ogłoszeń (marker clustering): większe kropki/grupy z licznikiem przy oddaleniu, pojedyncze markery po przybliżeniu.
- [ ] Endpointy API / Server Actions:
  - `GET /api/listings` — pobieranie ogłoszeń z obsługą filtrów (słowo kluczowe, kategoria, tagi).
  - `POST /api/listings` — zapis nowego ogłoszenia z walidacją danych wejściowych.

### Etap 4: Dodawanie ogłoszeń
- [ ] Strona `/add` z formularzem dodawania ogłoszenia (tytuł, opis, kategoria, tagi, wybór lokalizacji na mapie lub współrzędne) i przekierowaniem po zapisie.

---

## 5. Zasady weryfikacji kodu
Przy każdej zmianie upewnij się, że:
1. Projekt buduje się bez błędów TypeScript (`npx tsc --noEmit`).
2. Komponenty klienckie (`'use client'`) są używane tylko tam, gdzie to konieczne (np. mapa, filtry, interaktywne karty).
3. Żadne sekrety (`MONGODB_URI`) nie trafiają do bundla klienckiego.