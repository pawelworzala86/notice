# notice

**notice** to polski serwis ogłoszeń lokalnych z interaktywną mapą. Aplikacja pozwala wyszukiwać ogłoszenia, filtrować je według kategorii i atrybutów oraz publikować własne ogłoszenia z wyborem lokalizacji.

![Widok aplikacji notice](image.jpg)

## Funkcje

- wyszukiwanie ogłoszeń po tytułach, opisach i tagach,
- filtrowanie według kategorii, atrybutów i własnych tagów,
- wyświetlanie wyników na liście i interaktywnej mapie Leaflet,
- rejestracja i logowanie użytkowników,
- tworzenie ogłoszeń z wyborem współrzędnych geograficznych,
- profil użytkownika z ustawieniami widoczności numeru telefonu,
- panel administratora dla pierwszego zarejestrowanego konta,
- zarządzanie kategoriami, grupami atrybutów i użytkownikami,
- automatyczny fallback do przykładowych ogłoszeń, gdy MongoDB nie jest skonfigurowane.

## Technologie

- Next.js 16, React 19 i TypeScript
- Tailwind CSS 4 i CSS
- MongoDB Driver
- Leaflet i React Leaflet
- Zod
- Vitest i ESLint

## Wymagania

- Node.js 20 lub nowszy
- npm
- działające MongoDB — lokalne lub zdalne

## Konfiguracja

1. Zainstaluj zależności:

```powershell
npm install
```

2. Skopiuj przykładową konfigurację:

```powershell
Copy-Item .env.example .env
```

3. Ustaw zmienne środowiskowe w pliku `.env`:

```dotenv
MONGODB_URI=mongodb://127.0.0.1:27017
MONGODB_DB=notice
```

`MONGODB_URI` i `MONGODB_DB` są opcjonalne z punktu widzenia uruchomienia aplikacji. Jeśli `MONGODB_URI` nie zostanie ustawione, API:

- zwróci wbudowany zestaw przykładowych ogłoszeń,
- nie pozwoli utworzyć konta ani opublikować nowych ogłoszeń,
- zwróci puste listy kategorii i grup atrybutów.

## Uruchomienie

Tryb deweloperski:

```powershell
npm run dev
```

Aplikacja będzie dostępna pod adresem `http://localhost:3000`.

Build produkcyjny:

```powershell
npm run build
npm start
```

## Dane i konta

MongoDB używa baz danych i kolekcji:

- `users` — konta i hasła,
- `sessions` — sesje logowania,
- `listings` — ogłoszenia,
- `categories` — taksonomia kategorii,
- `category_groups` — grupy filtrów i ich opcje.

Hasła są zabezpieczane algorytmem `scrypt`. Sesje są przechowywane w MongoDB i przekazywane przez zaszytowany po stronie serwera, http-only cookie `notice_session`.

Pierwsze konto utworzone w pustej bazie otrzymuje rolę `super_admin`. Tylko administrator może:

- zarządzać użytkownikami,
- dodawać, edytować i usuwać kategorie,
- zarządzać grupami atrybutów,
- przeglądać wszystkie ogłoszenia.

## Główne endpointy

| Metoda | Endpoint | Opis |
|---|---|---|
| `GET` | `/api/listings` | Pobiera i filtruje ogłoszenia |
| `POST` | `/api/listings` | Dodaje ogłoszenie zalogowanego użytkownika |
| `GET` | `/api/categories` | Pobiera kategorie |
| `POST` | `/api/categories` | Dodaje kategorię jako administrator |
| `GET` | `/api/category-groups` | Pobiera grupy atrybutów |
| `POST` | `/api/category-groups` | Dodaje grupę atrybutów jako administrator |
| `POST` | `/api/auth/register` | Rejestruje użytkownika |
| `POST` | `/api/auth/login` | Loguje użytkownika |
| `POST` | `/api/auth/logout` | Usuwa sesję |
| `GET` | `/api/auth/me` | Zwraca bieżącego użytkownika |
| `PATCH` | `/api/account` | Aktualizuje ustawienia profilu |
| `GET` | `/api/admin/users` | Zwraca użytkowników dla administratora |

Parametry ogłoszeń obsługiwane przez `GET /api/listings`:

- `q` — fraza wyszukiwania,
- `category` — nazwa kategorii,
- `tags` — tagi rozdzielone przecinkami,
- `filter` — wielokrotny parametr w formacie `Nazwa grupy::Opcja`,
- `mine=1` — ogłoszenia bieżącego użytkownika; administrator widzi wszystkie.

## Testy i kontrola jakości

```powershell
npm test
npm run typecheck
npm run lint
npm run build
```

Testy Vitest znajdują się obok modułów w katalogu `src/lib` i obejmują filtrowanie ogłoszeń oraz funkcje haszowania i weryfikacji haseł.