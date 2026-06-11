import { useCallback, useEffect, useState } from 'react'

import {
  fetchReviews,
  fetchVenueStats,
  isConfigured,
} from '../utils/communityApi.js'

// Stats are fetched once per session and shared (same pattern as the
// Overpass load in useRestaurants).
let statsInflight = null

function loadStats() {
  if (!statsInflight) {
    statsInflight = fetchVenueStats().then((rows) => {
      const byVenue = {}
      rows.forEach((row) => {
        byVenue[row.venue_id] = {
          avgRating: row.avg_rating != null ? Number(row.avg_rating) : null,
          ratingCount: row.rating_count,
          reviewCount: row.review_count,
          halalConfirmed: row.halal_confirmed_count,
          notHalal: row.not_halal_count,
        }
      })
      return byVenue
    })
    statsInflight.catch(() => {
      statsInflight = null
    })
  }
  return statsInflight
}

/** Map of venueId → aggregate community stats ({} until loaded/unconfigured). */
export function useVenueStats() {
  const [stats, setStats] = useState({})

  useEffect(() => {
    if (!isConfigured()) return undefined
    let cancelled = false
    loadStats()
      .then((byVenue) => {
        if (!cancelled) setStats(byVenue)
      })
      .catch(() => {
        /* community layer is optional — fail silent, app works without it */
      })
    return () => {
      cancelled = true
    }
  }, [])

  return stats
}

/** Reviews for one venue + a refresh() used after posting a new review. */
export function useReviews(venueId) {
  const [reviews, setReviews] = useState([])
  const [loading, setLoading] = useState(isConfigured())

  const refresh = useCallback(() => {
    if (!isConfigured() || !venueId) return
    fetchReviews(venueId)
      .then((rows) => {
        setReviews(rows)
        setLoading(false)
        // Aggregates changed too — refetch them next session; for this one,
        // the detail page shows the fresh review list which matters most.
      })
      .catch(() => setLoading(false))
  }, [venueId])

  useEffect(() => {
    refresh()
  }, [refresh])

  return { reviews, loading, refresh }
}
