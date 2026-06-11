// Free geocoding via OpenStreetMap's Nominatim. No API key required.
//
// Usage policy: max 1 request/second, must send a descriptive User-Agent /
// Referer, and bulk/heavy use is discouraged. We debounce in the UI and limit
// results to the five supported countries. For production-scale traffic you
// would self-host Nominatim or use a hosted OSM provider — both still free/OSS.

const ENDPOINT = 'https://nominatim.openstreetmap.org/search'
const SUPPORTED_COUNTRY_CODES = 'de,nl,be,at,ch'

/**
 * Search for a place/address and return up to `limit` matches.
 * @returns {Promise<Array<{ label: string, lat: number, lng: number }>>}
 */
export async function geocode(query, { signal, limit = 6 } = {}) {
  if (!query || query.trim().length < 2) return []

  const params = new URLSearchParams({
    q: query.trim(),
    format: 'jsonv2',
    addressdetails: '1',
    limit: String(limit),
    countrycodes: SUPPORTED_COUNTRY_CODES,
    'accept-language': 'en',
  })

  const res = await fetch(`${ENDPOINT}?${params}`, {
    signal,
    headers: { Accept: 'application/json' },
  })
  if (!res.ok) throw new Error(`Geocoding failed (${res.status})`)

  const data = await res.json()
  return data.map((item) => ({
    label: item.display_name,
    lat: Number(item.lat),
    lng: Number(item.lon),
  }))
}

/**
 * Reverse-geocode coordinates to a short human label (used after "near me").
 */
export async function reverseGeocode(lat, lng, { signal } = {}) {
  const params = new URLSearchParams({
    lat: String(lat),
    lon: String(lng),
    format: 'jsonv2',
    'accept-language': 'en',
  })
  const res = await fetch(
    `https://nominatim.openstreetmap.org/reverse?${params}`,
    { signal, headers: { Accept: 'application/json' } },
  )
  if (!res.ok) throw new Error(`Reverse geocoding failed (${res.status})`)
  const data = await res.json()
  const a = data.address || {}
  const place = a.city || a.town || a.village || a.suburb || a.county
  return [place, a.country].filter(Boolean).join(', ') || data.display_name
}
