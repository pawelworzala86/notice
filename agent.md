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
- **Style** tailwind.css
- **Dokumentacja** openApi - na backendzie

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

### Zadania do zrobienia
[ ] Popraw że filtry będą mieć 20% szerokości a lista ogłoszen bez zmian, mapka niech jest większa
[ ] Dodaj dodawanie tagów przy dodawaniu ogłoszenia, dodawanie ogłoszenia niech jest na pełen ekran
[ ] Przerób stronę tak aby korzystała z tailwind.css
[ ] Do /types/*.ts - dodaj typowanie z Zod - niech jest wykorzystywane w backendzie i dokumentacji
[ ] Do Endpointów z backendu dopisz dokumentajcę OpenAPI w komentarzu

---

## 5. Zasady weryfikacji kodu
Przy każdej zmianie upewnij się, że:
1. Projekt buduje się bez błędów TypeScript (`npx tsc --noEmit`).
2. Komponenty klienckie (`'use client'`) są używane tylko tam, gdzie to konieczne (np. mapa, filtry, interaktywne karty).
3. Żadne sekrety (`MONGODB_URI`) nie trafiają do bundla klienckiego.