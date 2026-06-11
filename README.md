# Halal Finder

Find halal restaurants across **Germany, the Netherlands, Belgium, Austria and Switzerland** — with transparent certification info on every listing.

Built entirely on free and open-source tools: no API keys, no paid services, no backend required.

## Features

- **Map + list** of halal restaurants, synced (hover a card → the pin highlights; click a pin → popup with details link)
- **Filters**: country, city, cuisine, halal status, price, rating, open now, distance
- **"Near me"** via browser geolocation, with Nominatim address search as fallback
- **Restaurant detail pages**: certification info + authority + source + last-verified date, opening hours, contact, OSM directions
- **Halal transparency** — three clearly explained trust levels (`certified` / `self-certified` / `halal options`), never collapsed into one vague label
- **Submit a restaurant** form (saved to `localStorage` for now; the storage layer is async so a real backend drops in later)
- **i18n-ready** (English shipped; de/nl/fr/it are a locale file away)
- Mobile-first, accessible (skip link, ARIA, keyboard-navigable search autocomplete, reduced-motion support)

## Stack — all free

| Concern | Tool |
|---|---|
| UI | React 18 + Vite |
| Maps | Leaflet + react-leaflet, OpenStreetMap raster tiles (no key) |
| Geocoding | Nominatim (OSM, no key — debounced to respect the 1 req/s policy) |
| Restaurant data | Live OpenStreetMap via Overpass API (~1,500 `diet:halal` venues), cached 24h, seed JSON fallback |
| Routing | react-router (HashRouter → works on any static host) |
| i18n | i18next + react-i18next |
| Hosting | Any static host: GitHub Pages, Netlify, Vercel free tier |

## Getting started

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # static output in dist/
npm run preview  # serve the production build locally
```

## Project structure

```
src/
  data/        countries + seed restaurants (the data contract)
  utils/       pure logic: filters, geo, hours, nominatim, overpass, submissions
  hooks/       useRestaurants (data source switch), useGeolocation
  components/  MapView, SearchBar, FilterPanel, RestaurantCard, CertBadge, …
  pages/       Home, Results, RestaurantDetail, About, Submit
  i18n/        i18next setup + locales/en.json
```

`utils/` and `data/` are framework-free and `hooks/` are UI-free, so the
whole domain layer ports directly to React Native — only `components/` and
`pages/` need rewriting for mobile.

## Restaurant data

The app loads live OpenStreetMap data on first visit: every venue in the five
countries tagged `diet:halal=yes|only|limited` (~1,500 places), via the
Overpass API. Details:

- **Cached for 24h** in localStorage, so only the first visit pays the
  network cost (~0.6 MB normalised).
- **Mirror fallback** — public Overpass instances are rate-limited per IP, so
  the adapter tries `overpass-api.de` then `overpass.kumi.systems`, with a
  75s timeout each.
- **Offline/seed fallback** — if every endpoint fails, the built-in demo set
  loads and the UI says so.
- **Country resolution** — most OSM venues lack `addr:country`; the adapter
  derives it from postcode patterns and bounding boxes (`resolveCountry` in
  `src/utils/overpass.js`).
- **Honest labels** — OSM doesn't record certifying authorities, so imported
  venues are labelled community-reported ("self-certified" / "halal
  options"), never "certified".

Switch back to the demo set with `DATA_SOURCE = 'seed'` in
`src/hooks/useRestaurants.js`.

## Community layer (optional, free)

Ratings, photos and "I visited, it's halal" confirmations come from app users
and live in a [Supabase](https://supabase.com) free-tier project (500 MB
database + 1 GB storage, no credit card — comfortably handles ~50K monthly
users). The app works fully without it; community features simply stay hidden.

Setup (one time, ~5 minutes):

1. Create a free project at supabase.com.
2. Open **SQL Editor**, paste and run [`supabase/schema.sql`](supabase/schema.sql).
3. Open **Storage → New bucket**: name `venue-photos`, public, 2 MB file limit.
4. Copy **Project Settings → API** values into `.env` (see `.env.example`):
   `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`. Set the same two variables
   in your Netlify/Vercel project settings for production.

Moderation: reviews are public instantly (delete abuse in the Supabase table
editor); restaurant submissions land in a write-only `submissions` table and
are never publicly readable until you approve them. Before a serious launch,
add bot protection (Cloudflare Turnstile is free) — the MVP ships with a
honeypot field and a one-review-per-venue-per-device guard only.

Why not Google Places for photos/ratings/reviews? Verified June 2026: reviews
need the Enterprise SKU ($20/1K calls), photos $7/1K, ratings $17/1K, with
small free quotas, mandatory display on a Google map (not Leaflet/OSM), no
caching, and no derived databases (so halal-classification from reviews is
prohibited at any price). At real traffic that's thousands of dollars per
month; the outbound "Photos & reviews on Google Maps" link on detail pages is
the free, compliant alternative.

## Deployment (free)

- **Netlify / Vercel**: import the repo, build command `npm run build`, output `dist/`. Done.
- **GitHub Pages**: `npm run build`, push `dist/` (e.g. with `gh-pages` or a Pages action). `vite.config.js` already sets `base: './'` and HashRouter avoids 404s on deep links.

## Honest-data notes

- Live venues are community-tagged on OpenStreetMap — accurate locations and
  halal tags, but no ratings/prices, and the halal status is unaudited.
- The 19 seed restaurants (offline fallback) are **realistic demo data**.
- Nominatim, Overpass and the OSM tile servers are free community services
  with usage policies (≤1 req/s, attribution). The app respects both; for
  serious traffic, self-host or use a free OSS-friendly tile provider.

## Roadmap hooks already in place

- **Backend**: `src/utils/submissions.js` is fully async — swap localStorage for fetch calls without touching the UI. Submissions carry a `status: 'pending'` field for a moderation flow.
- **Languages**: add `src/i18n/locales/de.json` (etc.), register it in `src/i18n/index.js`, uncomment the entry in `SUPPORTED_LANGUAGES`.
- **React Native**: reuse `data/`, `utils/`, and the logic in `hooks/`; replace Leaflet with `react-native-maps` (OSM tiles) and the geolocation hook's internals with `expo-location`.
