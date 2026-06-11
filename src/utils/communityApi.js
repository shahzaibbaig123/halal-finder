// Community backend (Supabase free tier) — plain-fetch PostgREST client.
//
// No SDK dependency: the endpoints are stable HTTP, the bundle stays small,
// and this file ports to React Native untouched. Everything degrades
// gracefully when the env vars are absent: `isConfigured()` gates every
// community feature in the UI.

const URL_BASE = import.meta.env.VITE_SUPABASE_URL || ''
const ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY || ''

const PHOTO_BUCKET = 'venue-photos'
const MAX_PHOTO_BYTES = 2 * 1024 * 1024

export function isConfigured() {
  return Boolean(URL_BASE && ANON_KEY)
}

function headers(extra = {}) {
  return {
    apikey: ANON_KEY,
    Authorization: `Bearer ${ANON_KEY}`,
    ...extra,
  }
}

async function rest(path, options = {}) {
  const res = await fetch(`${URL_BASE}/rest/v1/${path}`, {
    ...options,
    headers: headers(options.headers),
  })
  if (!res.ok) {
    throw new Error(`Community API error (${res.status}): ${await res.text()}`)
  }
  return res.status === 204 ? null : res.json()
}

/** All venue aggregates in one call — the table is tiny for a long time. */
export async function fetchVenueStats() {
  return rest('venue_stats?select=*')
}

/** Reviews for one venue, newest first. */
export async function fetchReviews(venueId) {
  return rest(
    `reviews?venue_id=eq.${encodeURIComponent(venueId)}&select=*&order=created_at.desc&limit=50`,
  )
}

/** Upload a photo to public storage; returns its public URL. */
export async function uploadPhoto(venueId, file) {
  if (file.size > MAX_PHOTO_BYTES) {
    throw new Error('photo-too-large')
  }
  const ext = (file.name.split('.').pop() || 'jpg').toLowerCase()
  const path = `${venueId}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`
  const res = await fetch(
    `${URL_BASE}/storage/v1/object/${PHOTO_BUCKET}/${path}`,
    {
      method: 'POST',
      headers: headers({ 'Content-Type': file.type || 'image/jpeg' }),
      body: file,
    },
  )
  if (!res.ok) {
    throw new Error(`Photo upload failed (${res.status})`)
  }
  return `${URL_BASE}/storage/v1/object/public/${PHOTO_BUCKET}/${path}`
}

/**
 * Add a review. `review` = { venueId, rating, halalSignal, comment },
 * `photoFile` optional. Returns the stored row.
 */
export async function addReview(review, photoFile = null) {
  const photo_url = photoFile
    ? await uploadPhoto(review.venueId, photoFile)
    : null

  const [row] = await rest('reviews', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Prefer: 'return=representation',
    },
    body: JSON.stringify({
      venue_id: review.venueId,
      rating: review.rating || null,
      halal_signal: review.halalSignal,
      comment: review.comment?.trim() || null,
      photo_url,
    }),
  })
  return row
}

/** Send a restaurant submission to the moderation queue. */
export async function addSubmission(data) {
  await rest('submissions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: data.name,
      address: data.address,
      city: data.city,
      country: data.country,
      lat: data.lat ?? null,
      lng: data.lng ?? null,
      cuisine: data.cuisine || [],
      certification_type: data.certificationType || null,
      certification_authority: data.certificationAuthority || null,
      certification_source: data.certificationSource || null,
      phone: data.phone || null,
      website: data.website || null,
      notes: data.notes || null,
    }),
  })
}

/** Map an approved submission row to the app's restaurant shape. */
function submissionToRestaurant(row) {
  if (row.lat == null || row.lng == null) return null // not mappable yet
  return {
    id: `sub-${row.id}`,
    name: row.name,
    address: row.address,
    city: row.city,
    country: row.country,
    lat: row.lat,
    lng: row.lng,
    cuisine: row.cuisine || [],
    certification: {
      type: row.certification_type || 'self-certified',
      authority: row.certification_authority || null,
      source: row.certification_source
        ? `Community submission — ${row.certification_source}`
        : 'Community submission (moderated)',
      verified: (row.created_at || '').slice(0, 10) || null,
    },
    price: null,
    rating: null,
    hours: null,
    hoursRaw: null,
    phone: row.phone || null,
    website: row.website || null,
    description: row.notes || null,
  }
}

/**
 * Approved community submissions, as restaurants. RLS only ever exposes
 * rows a moderator has approved in the dashboard.
 */
export async function fetchApprovedSubmissions() {
  const rows = await rest('submissions?status=eq.approved&select=*')
  return rows.map(submissionToRestaurant).filter(Boolean)
}
