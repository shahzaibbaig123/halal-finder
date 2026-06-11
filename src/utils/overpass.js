// Overpass API adapter — the free path to real OpenStreetMap restaurant data.
//
// Produces the same shape as the seed data in `src/data/restaurants.js`, so
// the UI doesn't care which source is active (see `useRestaurants`).
//
// OSM tags we rely on:
//   amenity=restaurant|fast_food|cafe
//   diet:halal=yes|only|limited  → maps to our certification "type"
//   name, cuisine, addr:*, opening_hours, phone, website
//
// Note: OSM does not record a certifying *authority*, so anything imported
// from Overpass is treated as community-reported ("self-certified" or
// "halal-options") and labelled accordingly for transparency.

import { distanceKm } from './geo.js'

// Public Overpass instances are rate-limited per IP (and return an HTML
// error page with HTTP 200 when over quota), so we try more than one.
const OVERPASS_ENDPOINTS = [
  'https://overpass-api.de/api/interpreter',
  'https://overpass.kumi.systems/api/interpreter',
]

// The five-country query can take 30s+ when the servers are busy; give up
// per-endpoint after this long so the UI can fall back instead of hanging.
const REQUEST_TIMEOUT_MS = 75_000

/** Overpass QL: all halal-tagged food venues in the 5 supported countries. */
export function buildHalalQuery() {
  return `[out:json][timeout:90];
(
  area["ISO3166-1"="DE"][admin_level=2];
  area["ISO3166-1"="NL"][admin_level=2];
  area["ISO3166-1"="BE"][admin_level=2];
  area["ISO3166-1"="AT"][admin_level=2];
  area["ISO3166-1"="CH"][admin_level=2];
)->.region;
nwr["diet:halal"~"yes|only|limited"]["amenity"~"restaurant|fast_food|cafe"](area.region);
out center tags;`
}

// ─── Country resolution ────────────────────────────────────────────────
// Only ~28% of OSM food venues carry addr:country, so we fall back to
// postcode patterns and then coarse bounding boxes. Bboxes overlap near
// borders; the check order (small countries first, AT split at lng 13 to
// keep Munich out) plus the postcode rules keep mistakes rare and cosmetic
// (worst case: a border venue lands in the neighbouring country's filter).

const COUNTRY_ALIASES = {
  DE: 'DE', Deutschland: 'DE', Germany: 'DE',
  NL: 'NL', Nederland: 'NL', Netherlands: 'NL',
  BE: 'BE', België: 'BE', Belgie: 'BE', Belgique: 'BE', Belgium: 'BE',
  AT: 'AT', Österreich: 'AT', Austria: 'AT',
  CH: 'CH', Schweiz: 'CH', Suisse: 'CH', Svizzera: 'CH', Switzerland: 'CH',
}

// [code, latMin, latMax, lngMin, lngMax]
const BBOXES = [
  ['BE', 49.49, 51.51, 2.51, 6.42],
  ['NL', 50.75, 53.7, 3.2, 7.23],
  ['CH', 45.82, 47.81, 5.95, 10.5],
  ['AT', 46.37, 49.02, 9.53, 17.17],
  ['DE', 47.27, 55.06, 5.86, 15.04],
]

function countryFromBbox(lat, lng) {
  for (const [code, latMin, latMax, lngMin, lngMax] of BBOXES) {
    if (lat < latMin || lat > latMax || lng < lngMin || lng > lngMax) continue
    // Western Austria never reaches above ~47.8°N; without this split the
    // AT box would swallow Munich and most of southern Bavaria.
    if (code === 'AT' && lng < 13 && lat > 47.8) continue
    return code
  }
  return null
}

export function resolveCountry(tags, lat, lng) {
  const tagged = COUNTRY_ALIASES[(tags['addr:country'] || '').trim()]
  if (tagged) return tagged

  const postcode = (tags['addr:postcode'] || '').trim()
  if (/^\d{4}\s?[A-Za-z]{2}$/.test(postcode)) return 'NL' // unique NL format
  if (/^\d{5}$/.test(postcode)) return 'DE' // only DE uses 5 digits here

  return countryFromBbox(lat, lng)
}

// ─── City / cuisine normalisation ──────────────────────────────────────
// OSM uses local city names; our filters use the English names from
// `data/countries.js`. Map the featured cities, pass everything else through.
const CITY_NAMES = {
  München: 'Munich',
  Wien: 'Vienna',
  Zürich: 'Zurich',
  Genève: 'Geneva',
  Antwerpen: 'Antwerp',
  Bruxelles: 'Brussels',
  Brussel: 'Brussels',
  'City of Brussels': 'Brussels',
}

// Many venues carry no addr:city at all (e.g. nearly all of central
// Brussels). For the featured cities the filter depends on, infer the city
// from proximity to the centre when the tag is missing.
const CITY_CENTERS = [
  ['Berlin', 52.52, 13.405],
  ['Munich', 48.137, 11.575],
  ['Amsterdam', 52.372, 4.9],
  ['Rotterdam', 51.922, 4.479],
  ['Brussels', 50.847, 4.352],
  ['Antwerp', 51.221, 4.405],
  ['Vienna', 48.208, 16.373],
  ['Zurich', 47.374, 8.541],
  ['Geneva', 46.204, 6.143],
]
const CITY_RADIUS_KM = 8

function nearestFeaturedCity(lat, lng) {
  let best = null
  let bestDist = CITY_RADIUS_KM
  for (const [city, clat, clng] of CITY_CENTERS) {
    const d = distanceKm(lat, lng, clat, clng)
    if (d < bestDist) {
      best = city
      bestDist = d
    }
  }
  return best
}

// OSM cuisine values look like "turkish;doner_kebab" — prettify for display.
function prettyCuisine(value) {
  return value
    .split(/[;,]/)
    .map((s) => s.trim())
    .filter(Boolean)
    .map((s) =>
      s
        .split('_')
        .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
        .join(' '),
    )
}

/** Map an OSM diet:halal value to our certification type. */
function halalToCertType(value) {
  if (value === 'yes' || value === 'only') return 'self-certified'
  return 'halal-options' // "limited" or anything else
}

/** Convert one Overpass element into our restaurant shape. */
export function normalizeOverpassElement(el) {
  const t = el.tags || {}
  const lat = el.lat ?? el.center?.lat
  const lng = el.lon ?? el.center?.lon
  if (lat == null || lng == null || !t.name) return null

  const street = [t['addr:street'], t['addr:housenumber']]
    .filter(Boolean)
    .join(' ')
  const address = [street, t['addr:postcode'], t['addr:city']]
    .filter(Boolean)
    .join(', ')
  const rawCity = t['addr:city'] || null

  return {
    id: `osm-${el.type}-${el.id}`,
    name: t.name,
    address: address || null,
    city: rawCity
      ? CITY_NAMES[rawCity] || rawCity
      : nearestFeaturedCity(lat, lng),
    country: resolveCountry(t, lat, lng),
    lat,
    lng,
    cuisine: t.cuisine ? prettyCuisine(t.cuisine) : [],
    certification: {
      type: halalToCertType(t['diet:halal']),
      authority: null,
      source: 'OpenStreetMap (community-tagged)',
      verified: null,
    },
    price: null,
    rating: null,
    // opening_hours uses OSM syntax; we keep the raw string for display.
    hours: null,
    hoursRaw: t.opening_hours || null,
    phone: t.phone || t['contact:phone'] || null,
    website: t.website || t['contact:website'] || null,
    description: null,
  }
}

/** Fetch and normalise live halal venues from Overpass. */
export async function fetchHalalRestaurants({ signal } = {}) {
  let lastError = null

  for (const endpoint of OVERPASS_ENDPOINTS) {
    try {
      const timeout = AbortSignal.timeout(REQUEST_TIMEOUT_MS)
      const res = await fetch(endpoint, {
        method: 'POST',
        signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: `data=${encodeURIComponent(buildHalalQuery())}`,
      })
      if (!res.ok) throw new Error(`Overpass request failed (${res.status})`)
      // Rate-limited instances answer 200 with an HTML error page; treat
      // anything that isn't valid JSON as a failure and try the next mirror.
      const data = await res.json()
      return (data.elements || []).map(normalizeOverpassElement).filter(Boolean)
    } catch (err) {
      if (signal?.aborted) throw err
      lastError = err
    }
  }
  throw lastError || new Error('All Overpass endpoints failed')
}
