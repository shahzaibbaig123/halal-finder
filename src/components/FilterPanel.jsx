import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'

import { COUNTRIES } from '../data/countries.js'
import { CERTIFICATION_TYPES, PRICE_RANGES } from '../data/restaurants.js'
import { hasActiveFilters } from '../utils/filters.js'

const RATING_OPTIONS = [0, 3, 3.5, 4, 4.5]
const DISTANCE_OPTIONS = [0, 1, 2, 5, 10, 25]

function Select({ id, label, value, onChange, children }) {
  return (
    <div className="filter-field">
      <label htmlFor={id}>{label}</label>
      <select id={id} value={value} onChange={(e) => onChange(e.target.value)}>
        {children}
      </select>
    </div>
  )
}

/**
 * All result filters. Controlled component: receives `filters` and emits
 * partial updates through `onChange`. Distance options only show when an
 * origin (user/search location) is known.
 */
export default function FilterPanel({
  filters,
  onChange,
  onClear,
  cuisines = [],
  hasOrigin = false,
  hasPriceData = true,
  savedOnly = false,
  onToggleSaved = null,
}) {
  const { t } = useTranslation()
  const set = (key) => (value) => onChange({ [key]: value })

  // Name search is debounced locally so the URL (and filtering) doesn't
  // churn on every keystroke.
  const [nameQuery, setNameQuery] = useState(filters.query)
  useEffect(() => setNameQuery(filters.query), [filters.query])
  useEffect(() => {
    if (nameQuery === filters.query) return undefined
    const timer = setTimeout(() => onChange({ query: nameQuery }), 350)
    return () => clearTimeout(timer)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [nameQuery])

  const country = COUNTRIES.find((c) => c.code === filters.country)
  const cityOptions = country
    ? country.cities
    : COUNTRIES.flatMap((c) => c.cities)

  return (
    <fieldset className="filter-panel">
      <legend className="visually-hidden">{t('filters.title')}</legend>

      <div className="filter-field">
        <label htmlFor="f-name">{t('filters.name')}</label>
        <input
          id="f-name"
          type="search"
          value={nameQuery}
          onChange={(e) => setNameQuery(e.target.value)}
          placeholder={t('filters.namePlaceholder')}
        />
      </div>

      <Select
        id="f-country"
        label={t('filters.country')}
        value={filters.country}
        onChange={(v) => onChange({ country: v, city: '' })}
      >
        <option value="">{t('filters.allCountries')}</option>
        {COUNTRIES.map((c) => (
          <option key={c.code} value={c.code}>
            {c.flag} {t(`countries.${c.code}`)}
          </option>
        ))}
      </Select>

      <Select
        id="f-city"
        label={t('filters.city')}
        value={filters.city}
        onChange={set('city')}
      >
        <option value="">{t('filters.allCities')}</option>
        {cityOptions.map((city) => (
          <option key={city} value={city}>
            {city}
          </option>
        ))}
      </Select>

      <Select
        id="f-cuisine"
        label={t('filters.cuisine')}
        value={filters.cuisine}
        onChange={set('cuisine')}
      >
        <option value="">{t('filters.allCuisines')}</option>
        {cuisines.map((c) => (
          <option key={c} value={c}>
            {c}
          </option>
        ))}
      </Select>

      <Select
        id="f-cert"
        label={t('filters.certification')}
        value={filters.certification}
        onChange={set('certification')}
      >
        <option value="">{t('filters.anyCert')}</option>
        {CERTIFICATION_TYPES.map((type) => (
          <option key={type} value={type}>
            {t(`cert.${type}.label`)}
          </option>
        ))}
      </Select>

      {/* OSM venues carry no price data — hide the filter when it can never match. */}
      {hasPriceData && (
        <Select
          id="f-price"
          label={t('filters.price')}
          value={filters.price}
          onChange={set('price')}
        >
          <option value="">{t('filters.anyPrice')}</option>
          {PRICE_RANGES.map((p) => (
            <option key={p} value={p}>
              {'€'.repeat(p)}
            </option>
          ))}
        </Select>
      )}

      <Select
        id="f-rating"
        label={t('filters.rating')}
        value={String(filters.minRating)}
        onChange={(v) => onChange({ minRating: Number(v) })}
      >
        {RATING_OPTIONS.map((r) => (
          <option key={r} value={r}>
            {r === 0 ? t('filters.anyRating') : t('filters.minRating', { rating: r })}
          </option>
        ))}
      </Select>

      {hasOrigin && (
        <Select
          id="f-distance"
          label={t('filters.distance')}
          value={String(filters.maxDistanceKm)}
          onChange={(v) => onChange({ maxDistanceKm: Number(v) })}
        >
          {DISTANCE_OPTIONS.map((km) => (
            <option key={km} value={km}>
              {km === 0 ? t('filters.anyDistance') : t('filters.withinKm', { km })}
            </option>
          ))}
        </Select>
      )}

      <div className="filter-field filter-checkbox">
        <label htmlFor="f-open">
          <input
            id="f-open"
            type="checkbox"
            checked={filters.openNow}
            onChange={(e) => onChange({ openNow: e.target.checked })}
          />{' '}
          {t('filters.openNow')}
        </label>
        {onToggleSaved && (
          <label htmlFor="f-saved">
            <input
              id="f-saved"
              type="checkbox"
              checked={savedOnly}
              onChange={(e) => onToggleSaved(e.target.checked)}
            />{' '}
            {t('favorites.onlySaved')}
          </label>
        )}
      </div>

      {(hasActiveFilters(filters) || savedOnly) && (
        <button type="button" className="btn btn-ghost filter-clear" onClick={onClear}>
          {t('filters.clear')}
        </button>
      )}
    </fieldset>
  )
}
