import { useEffect, useMemo, useState } from 'react'

import { RESTAURANTS } from '../data/restaurants.js'
import {
  fetchApprovedSubmissions,
  isConfigured,
} from '../utils/communityApi.js'
import { parseOpeningHours } from '../utils/hours.js'
import { fetchHalalRestaurants } from '../utils/overpass.js'
import { useVenueStats } from './useCommunity.js'

// OSM stores hours as strings; parse the common formats into our structured
// shape so "Open now" works. Applied after the cache read as well, so parser
// improvements reach already-cached data without a refetch.
const withParsedHours = (data) =>
  data.map((r) =>
    r.hours == null && r.hoursRaw
      ? { ...r, hours: parseOpeningHours(r.hoursRaw) }
      : r,
  )

// Single data-source switch. 'overpass' = live OpenStreetMap data (cached for
// a day); 'seed' = the built-in demo set. Both share the same shape.
const DATA_SOURCE = 'overpass'

const CACHE_KEY = 'halal-finder.overpass-cache.v1'
const CACHE_TTL_MS = 24 * 60 * 60 * 1000

function readCache() {
  try {
    const { ts, data } = JSON.parse(localStorage.getItem(CACHE_KEY))
    if (Date.now() - ts < CACHE_TTL_MS && Array.isArray(data) && data.length) {
      return data
    }
  } catch {
    /* no cache / corrupt cache — fall through to a fresh fetch */
  }
  return null
}

function writeCache(data) {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify({ ts: Date.now(), data }))
  } catch {
    /* quota exceeded or storage disabled — caching is best-effort */
  }
}

// One in-flight request shared by every component using this hook (Home and
// Results both mount it), so Overpass is hit at most once per session.
let inflight = null

// Moderator-approved community submissions, fetched once per session.
let approvedInflight = null

function loadApproved() {
  if (!approvedInflight) {
    approvedInflight = fetchApprovedSubmissions().catch(() => [])
  }
  return approvedInflight
}

function loadLive() {
  if (!inflight) {
    inflight = fetchHalalRestaurants().then((data) => {
      writeCache(data)
      return data
    })
    // Allow a retry on the next mount after a failure.
    inflight.catch(() => {
      inflight = null
    })
  }
  return inflight
}

export function useRestaurants() {
  const [state, setState] = useState(() => {
    if (DATA_SOURCE === 'seed') {
      return { restaurants: RESTAURANTS, loading: false, error: null }
    }
    const cached = readCache()
    return cached
      ? { restaurants: withParsedHours(cached), loading: false, error: null }
      : { restaurants: [], loading: true, error: null }
  })

  useEffect(() => {
    if (DATA_SOURCE === 'seed' || !state.loading) return undefined

    let cancelled = false
    let liveSettled = false
    let snapshotShown = false

    // Bundled snapshot: same-origin, renders in well under a second. Shown
    // immediately while the live Overpass fetch revalidates in the background.
    fetch(`${import.meta.env.BASE_URL}data/restaurants-snapshot.json`)
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error(res.status))))
      .then(({ restaurants }) => {
        if (cancelled || liveSettled || !Array.isArray(restaurants)) return
        snapshotShown = true
        setState({
          restaurants: withParsedHours(restaurants),
          loading: false,
          error: null,
        })
      })
      .catch(() => {
        /* snapshot missing (e.g. fresh clone before `npm run snapshot`) —
           the live fetch below still covers us */
      })

    loadLive()
      .then((data) => {
        liveSettled = true
        if (!cancelled)
          setState({
            restaurants: withParsedHours(data),
            loading: false,
            error: null,
          })
      })
      .catch((err) => {
        liveSettled = true
        // Live source unreachable: the snapshot is real (if slightly older)
        // data, so it stands without an error banner. The tiny demo seed is
        // the last resort only when both are unavailable.
        if (!cancelled && !snapshotShown) {
          setState({ restaurants: RESTAURANTS, loading: false, error: err })
        }
      })
    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Moderator-approved community submissions join the dataset as venues.
  const [approved, setApproved] = useState([])
  useEffect(() => {
    if (!isConfigured()) return undefined
    let cancelled = false
    loadApproved().then((rows) => {
      if (!cancelled) setApproved(rows)
    })
    return () => {
      cancelled = true
    }
  }, [])

  // Blend in community aggregates. Venues keep their own `rating` when they
  // have one (seed data); live OSM venues have none, so the community average
  // also becomes their effective rating — which makes the rating filter/sort
  // meaningful. `communityRating`/`reviewCount` stay separate so the UI can
  // label the source honestly.
  const venueStats = useVenueStats()
  const restaurants = useMemo(() => {
    const combined = approved.length
      ? [...state.restaurants, ...approved]
      : state.restaurants
    if (Object.keys(venueStats).length === 0) return combined
    return combined.map((r) => {
      const stats = venueStats[r.id]
      if (!stats) return r
      return {
        ...r,
        rating: r.rating ?? stats.avgRating,
        communityRating: stats.avgRating,
        reviewCount: stats.reviewCount,
        halalConfirmed: stats.halalConfirmed,
      }
    })
  }, [state.restaurants, approved, venueStats])

  return { ...state, restaurants }
}

/** Look up one restaurant by id (used by the detail page). */
export function useRestaurant(id) {
  const { restaurants, loading, error } = useRestaurants()
  return {
    restaurant: restaurants.find((r) => r.id === id) || null,
    loading,
    error,
  }
}
