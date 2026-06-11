import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'

import { geocode } from '../utils/nominatim.js'

/**
 * Location search box backed by Nominatim (free OSM geocoder).
 * Debounced to respect the 1 req/s usage policy. Calls `onPick` with
 * { label, lat, lng } when the user chooses a suggestion.
 */
export default function SearchBar({ onPick, placeholder, autoFocus = false }) {
  const { t } = useTranslation()
  const [value, setValue] = useState('')
  const [suggestions, setSuggestions] = useState([])
  const [open, setOpen] = useState(false)
  const [activeIdx, setActiveIdx] = useState(-1)
  const [status, setStatus] = useState('idle') // idle | loading | error | empty
  const rootRef = useRef(null)

  // Debounced geocoding as the user types.
  useEffect(() => {
    if (value.trim().length < 3) {
      setSuggestions([])
      setStatus('idle')
      return undefined
    }
    const controller = new AbortController()
    const timer = setTimeout(async () => {
      setStatus('loading')
      try {
        const results = await geocode(value, { signal: controller.signal })
        setSuggestions(results)
        setStatus(results.length ? 'idle' : 'empty')
        setOpen(true)
        setActiveIdx(-1)
      } catch (err) {
        if (err.name !== 'AbortError') setStatus('error')
      }
    }, 450)
    return () => {
      controller.abort()
      clearTimeout(timer)
    }
  }, [value])

  // Close the dropdown on outside click.
  useEffect(() => {
    const onDocClick = (e) => {
      if (rootRef.current && !rootRef.current.contains(e.target)) setOpen(false)
    }
    document.addEventListener('mousedown', onDocClick)
    return () => document.removeEventListener('mousedown', onDocClick)
  }, [])

  const pick = (s) => {
    setValue(s.label)
    setOpen(false)
    setSuggestions([])
    onPick(s)
  }

  const onKeyDown = (e) => {
    if (!open || suggestions.length === 0) return
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setActiveIdx((i) => (i + 1) % suggestions.length)
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setActiveIdx((i) => (i - 1 + suggestions.length) % suggestions.length)
    } else if (e.key === 'Enter' && activeIdx >= 0) {
      e.preventDefault()
      pick(suggestions[activeIdx])
    } else if (e.key === 'Escape') {
      setOpen(false)
    }
  }

  return (
    <div className="searchbar" ref={rootRef}>
      <input
        type="search"
        className="searchbar-input"
        role="combobox"
        aria-expanded={open}
        aria-controls="search-suggestions"
        aria-autocomplete="list"
        aria-label={placeholder || t('search.placeholder')}
        placeholder={placeholder || t('search.placeholder')}
        value={value}
        autoFocus={autoFocus}
        onChange={(e) => setValue(e.target.value)}
        onFocus={() => suggestions.length && setOpen(true)}
        onKeyDown={onKeyDown}
      />

      {open && (
        <ul id="search-suggestions" className="search-suggestions" role="listbox">
          {status === 'loading' && (
            <li className="search-note">{t('search.searching')}</li>
          )}
          {status === 'empty' && (
            <li className="search-note">{t('search.noResults')}</li>
          )}
          {status === 'error' && (
            <li className="search-note">{t('search.error')}</li>
          )}
          {suggestions.map((s, i) => (
            <li key={`${s.lat}-${s.lng}-${i}`} role="option" aria-selected={i === activeIdx}>
              <button
                type="button"
                className={`search-suggestion ${i === activeIdx ? 'active' : ''}`}
                onClick={() => pick(s)}
              >
                {s.label}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
