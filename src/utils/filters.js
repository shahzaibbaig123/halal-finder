// Pure filtering + sorting logic, decoupled from React so it can be unit-tested
// and reused on React Native.

import { distanceKm } from './geo.js'
import { isOpenNow } from './hours.js'

export const DEFAULT_FILTERS = {
  query: '', // free-text name search
  country: '', // country code or ''
  city: '', // city name or ''
  cuisine: '', // single cuisine or ''
  certification: '', // 'certified' | 'self-certified' | 'halal-options' | ''
  price: '', // 1 | 2 | 3 | ''
  minRating: 0, // number
  openNow: false,
  maxDistanceKm: 0, // 0 = no limit; only applies when origin is set
}

/** Distinct, sorted cuisine list across a restaurant set (for filter options). */
export function collectCuisines(restaurants) {
  const set = new Set()
  restaurants.forEach((r) => (r.cuisine || []).forEach((c) => set.add(c)))
  return [...set].sort((a, b) => a.localeCompare(b))
}

/**
 * Annotate each restaurant with `distance` (km) when an origin is provided.
 */
export function withDistances(restaurants, origin) {
  if (!origin) return restaurants.map((r) => ({ ...r, distance: null }))
  return restaurants.map((r) => ({
    ...r,
    distance: distanceKm(origin.lat, origin.lng, r.lat, r.lng),
  }))
}

/**
 * Apply the active filters. Expects restaurants already annotated with
 * `distance` via `withDistances`.
 */
export function applyFilters(restaurants, filters, now = new Date()) {
  const q = filters.query.trim().toLowerCase()

  return restaurants.filter((r) => {
    if (q) {
      const haystack = `${r.name} ${r.city || ''} ${(r.cuisine || []).join(' ')}`
        .toLowerCase()
      if (!haystack.includes(q)) return false
    }
    if (filters.country && r.country !== filters.country) return false
    if (filters.city && r.city !== filters.city) return false
    if (filters.cuisine && !(r.cuisine || []).includes(filters.cuisine))
      return false
    if (
      filters.certification &&
      r.certification?.type !== filters.certification
    )
      return false
    if (filters.price && r.price !== Number(filters.price)) return false
    if (filters.minRating && (r.rating ?? 0) < filters.minRating) return false
    if (filters.openNow && isOpenNow(r.hours, now) !== true) return false
    if (
      filters.maxDistanceKm &&
      r.distance != null &&
      r.distance > filters.maxDistanceKm
    )
      return false
    return true
  })
}

export const SORTS = {
  distance: (a, b) => (a.distance ?? Infinity) - (b.distance ?? Infinity),
  rating: (a, b) => (b.rating ?? 0) - (a.rating ?? 0),
  name: (a, b) => a.name.localeCompare(b.name),
}

export function sortRestaurants(restaurants, sortKey) {
  const cmp = SORTS[sortKey] || SORTS.rating
  return [...restaurants].sort(cmp)
}

/** True when any filter differs from its default (drives the "clear" button). */
export function hasActiveFilters(filters) {
  return Object.keys(DEFAULT_FILTERS).some(
    (k) => filters[k] !== DEFAULT_FILTERS[k],
  )
}
