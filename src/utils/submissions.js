// Community submissions — storage layer.
//
// Submissions always keep a localStorage copy (it powers the "Your
// submissions" list and works offline). When the Supabase backend is
// configured, each submission is *also* sent to the server-side moderation
// queue; the UI never needs to know which mode is active.

import * as communityApi from './communityApi.js'

const STORAGE_KEY = 'halal-finder.submissions.v1'

function readAll() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    const parsed = raw ? JSON.parse(raw) : []
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

function writeAll(submissions) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(submissions))
}

/** All submissions made on this device, newest first. */
export async function listSubmissions() {
  return [...readAll()].reverse()
}

/**
 * Save a new submission. `data` is the raw form payload; we attach an id,
 * timestamp and a review status so the moderation flow exists from day one.
 */
export async function addSubmission(data) {
  const submission = {
    id: `sub-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    status: 'pending', // reviewed in the Supabase dashboard before publishing
    createdAt: new Date().toISOString(),
    ...data,
  }
  writeAll([...readAll(), submission])

  if (communityApi.isConfigured()) {
    // Server copy is best-effort: if it fails the local copy survives and
    // can be re-sent once a retry queue exists.
    try {
      await communityApi.addSubmission(data)
    } catch (err) {
      console.warn('Submission not sent to backend:', err)
    }
  }
  return submission
}

export async function removeSubmission(id) {
  writeAll(readAll().filter((s) => s.id !== id))
}
