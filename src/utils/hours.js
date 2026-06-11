// Opening-hours helpers. Hours are stored as a 7-element array (Mon..Sun);
// each day is either null (closed), a single { open, close } range, or an
// array of such ranges. Times are 24h "HH:MM" local strings.

const toMinutes = (hhmm) => {
  const [h, m] = hhmm.split(':').map(Number)
  return h * 60 + m
}

// JS getDay(): 0 = Sunday … 6 = Saturday. We index Mon..Sun (0..6).
const dayIndex = (date) => (date.getDay() + 6) % 7

const dayRanges = (slot) => (Array.isArray(slot) ? slot : slot ? [slot] : [])

/**
 * Is the venue open at `now`? Handles ranges that cross midnight (e.g. 18:00–02:00)
 * by also checking yesterday's late session.
 */
export function isOpenNow(hours, now = new Date()) {
  if (!Array.isArray(hours) || hours.length !== 7) return null
  const minutes = now.getHours() * 60 + now.getMinutes()

  for (const range of dayRanges(hours[dayIndex(now)])) {
    const open = toMinutes(range.open)
    const close = toMinutes(range.close)
    if (close > open) {
      if (minutes >= open && minutes < close) return true
    } else if (minutes >= open) {
      // crosses midnight — open from `open` until end of day
      return true
    }
  }

  // Yesterday's session may run past midnight into today.
  const yesterdayIdx = (dayIndex(now) + 6) % 7
  for (const range of dayRanges(hours[yesterdayIdx])) {
    const open = toMinutes(range.open)
    const close = toMinutes(range.close)
    if (close <= open && close > 0 && minutes < close) return true
  }
  return false
}

const DAY_KEYS = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun']

/**
 * Returns rows of { dayKey, label, isToday } for rendering an hours table.
 * `label` is "HH:MM – HH:MM" (comma-joined for split shifts) or null (closed).
 */
export function hoursRows(hours, now = new Date()) {
  if (!Array.isArray(hours)) return []
  const todayIdx = dayIndex(now)
  return hours.map((slot, i) => {
    const ranges = dayRanges(slot)
    return {
      dayKey: DAY_KEYS[i],
      label: ranges.length
        ? ranges.map((r) => `${r.open} – ${r.close}`).join(', ')
        : null,
      isToday: i === todayIdx,
    }
  })
}

// ─── OSM opening_hours parser ───────────────────────────────────────────
// Parses the common subset of OSM's opening_hours syntax into our 7-day
// structure: day rules ("Mo-Fr", "Sa,Su", wrap-arounds like "Su-Th"),
// multiple time ranges ("11:30-14:30,17:30-23:00"), "off"/"closed", "24/7",
// and holiday rules ("PH off"), which are skipped as they don't affect
// weekdays. Anything more exotic (seasonal months, sunrise/sunset, week
// numbers) returns null so the UI falls back to showing the raw string.

const OSM_DAYS = { Mo: 0, Tu: 1, We: 2, Th: 3, Fr: 4, Sa: 5, Su: 6 }
const TIME_RANGE_RE = /^(\d{1,2}):(\d{2})\s*-\s*(\d{1,2}):(\d{2})$/
const BAIL_RE =
  /(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec|week|sunrise|sunset|dawn|dusk|easter|\+|\[)/i

function parseDaySpec(spec) {
  const days = new Set()
  for (const part of spec.split(',')) {
    // Holiday tokens inside a day list ("Su,PH off") refine holidays only.
    if (/^(PH|SH)$/.test(part.trim())) continue
    const m = part.trim().match(/^([A-Z][a-z])(?:\s*-\s*([A-Z][a-z]))?$/)
    if (!m || !(m[1] in OSM_DAYS)) return null
    if (m[2] != null) {
      if (!(m[2] in OSM_DAYS)) return null
      // Ranges may wrap the week end, e.g. "Su-Th".
      for (let d = OSM_DAYS[m[1]]; ; d = (d + 1) % 7) {
        days.add(d)
        if (d === OSM_DAYS[m[2]]) break
      }
    } else {
      days.add(OSM_DAYS[m[1]])
    }
  }
  return [...days]
}

const pad = (n) => String(n).padStart(2, '0')

function parseTimeRanges(spec) {
  const ranges = []
  for (const part of spec.split(',')) {
    const m = part.trim().match(TIME_RANGE_RE)
    if (!m) return null
    const [oh, om, ch, cm] = m.slice(1).map(Number)
    if (oh > 24 || ch > 24 || om > 59 || cm > 59) return null
    ranges.push({
      open: `${pad(oh)}:${pad(om)}`,
      close: `${pad(ch % 24)}:${pad(cm)}`,
    })
  }
  return ranges
}

/**
 * Parse an OSM opening_hours string. Returns our 7-day hours structure, or
 * null when the string uses syntax beyond the supported subset.
 */
export function parseOpeningHours(value) {
  if (!value || typeof value !== 'string') return null
  const text = value.trim()
  if (text === '24/7') {
    return Array.from({ length: 7 }, () => [{ open: '00:00', close: '24:00' }])
  }
  if (BAIL_RE.test(text)) return null

  const days = Array.from({ length: 7 }, () => null)
  let sawRule = false
  let lastRuleDays = null

  // Rules are ';'-separated, but taggers also chain them with commas
  // ("Su-Th 11:30-24:00,Fr-Sa 11:30-01:00"). Split on a comma only when it
  // sits between a time range and a day token — a comma after a day token
  // ("Fr,Sa 12:00-…") is a day list and must stay intact.
  const rules = text
    .split(';')
    .flatMap((r) =>
      r.split(/(?<=\d{2}:\d{2})\s*,\s*(?=(?:Mo|Tu|We|Th|Fr|Sa|Su|PH|SH)\b)/),
    )

  for (const rawRule of rules) {
    const rule = rawRule.trim().replace(/,\s*$/, '')
    if (!rule) continue
    // Holiday-only rules don't affect the weekly pattern.
    if (/^(PH|SH)\b/.test(rule)) continue

    const m = rule.match(
      /^((?:(?:[A-Z][a-z]|PH|SH)(?:\s*-\s*[A-Z][a-z])?)(?:\s*,\s*(?:[A-Z][a-z]|PH|SH)(?:\s*-\s*[A-Z][a-z])?)*)?\s*(.*)$/,
    )
    // A day-less rule following day rules ("Mo-Su 11:30-14:30; 17:30-01:00")
    // is in practice a second shift for the same days, not an override.
    const continuation = !m[1] && sawRule
    const ruleDays = m[1]
      ? parseDaySpec(m[1])
      : continuation
        ? lastRuleDays
        : [0, 1, 2, 3, 4, 5, 6]
    if (!ruleDays) return null

    const body = (m[2] || '').trim()
    if (/^(off|closed)$/i.test(body)) {
      ruleDays.forEach((d) => {
        days[d] = null
      })
      sawRule = true
      lastRuleDays = ruleDays
      continue
    }
    const ranges = parseTimeRanges(body)
    if (!ranges) return null
    ruleDays.forEach((d) => {
      // Later rules override the days they name (OSM semantics) unless this
      // is a continuation shift, which extends them.
      days[d] = continuation ? [...(days[d] || []), ...ranges] : ranges
    })
    sawRule = true
    lastRuleDays = ruleDays
  }

  return sawRule ? days : null
}
