import { useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useSearchParams } from 'react-router-dom'

import FilterPanel from '../components/FilterPanel.jsx'
import MapView from '../components/MapView.jsx'
import RestaurantCard from '../components/RestaurantCard.jsx'
import SearchBar from '../components/SearchBar.jsx'
import { REGION_CENTER, REGION_ZOOM } from '../data/countries.js'
import { useFavorites } from '../hooks/useFavorites.js'
import { useGeolocation } from '../hooks/useGeolocation.js'
import { useRestaurants } from '../hooks/useRestaurants.js'
import {
  DEFAULT_FILTERS,
  applyFilters,
  collectCuisines,
  sortRestaurants,
  withDistances,
} from '../utils/filters.js'

// Filters live in the URL so result views are shareable and survive reloads.
function filtersFromParams(params) {
  return {
    query: params.get('q') || '',
    country: params.get('country') || '',
    city: params.get('city') || '',
    cuisine: params.get('cuisine') || '',
    certification: params.get('cert') || '',
    price: params.get('price') || '',
    minRating: Number(params.get('rating')) || 0,
    openNow: params.get('open') === '1',
    maxDistanceKm: Number(params.get('dist')) || 0,
  }
}

// Applied automatically when a location is chosen, so searching a city with
// no listings shows an honest empty state instead of far-away results.
const DEFAULT_RADIUS_KM = 25

// Live data can be 1,000+ venues; keep the DOM small and grow on demand.
const LIST_PAGE_SIZE = 30

const PARAM_KEYS = {
  query: 'q',
  country: 'country',
  city: 'city',
  cuisine: 'cuisine',
  certification: 'cert',
  price: 'price',
  minRating: 'rating',
  openNow: 'open',
  maxDistanceKm: 'dist',
}

export default function ResultsPage() {
  const { t } = useTranslation()
  const [params, setParams] = useSearchParams()
  const { restaurants, loading, error } = useRestaurants()
  const { favorites } = useFavorites()
  const geo = useGeolocation()
  const savedOnly = params.get('fav') === '1'

  const [view, setView] = useState('list') // mobile toggle: list | map
  const [selectedId, setSelectedId] = useState(null)
  const [listLimit, setListLimit] = useState(LIST_PAGE_SIZE)

  const filters = useMemo(() => filtersFromParams(params), [params])
  const sortKey = params.get('sort') || (params.get('lat') ? 'distance' : 'rating')

  const origin = useMemo(() => {
    const lat = Number(params.get('lat'))
    const lng = Number(params.get('lng'))
    return Number.isFinite(lat) && Number.isFinite(lng) && params.get('lat')
      ? { lat, lng, label: params.get('loc') || '' }
      : null
  }, [params])

  const updateParams = (patch) => {
    const next = new URLSearchParams(params)
    Object.entries(patch).forEach(([key, value]) => {
      if (value === '' || value === 0 || value === false || value == null) {
        next.delete(key)
      } else {
        next.set(key, value === true ? '1' : String(value))
      }
    })
    setParams(next, { replace: true })
  }

  const updateFilters = (patch) => {
    const paramPatch = {}
    Object.entries(patch).forEach(([key, value]) => {
      paramPatch[PARAM_KEYS[key]] = value
    })
    updateParams(paramPatch)
  }

  const clearFilters = () => {
    const next = new URLSearchParams()
    if (origin) {
      next.set('lat', params.get('lat'))
      next.set('lng', params.get('lng'))
      if (params.get('loc')) next.set('loc', params.get('loc'))
      next.set('sort', sortKey)
    }
    setParams(next, { replace: true })
  }

  const setLocation = (lat, lng, label) => {
    updateParams({
      lat: lat.toFixed(5),
      lng: lng.toFixed(5),
      loc: label,
      sort: 'distance',
      dist: filters.maxDistanceKm || DEFAULT_RADIUS_KM,
    })
  }

  // "Near me" from within the results page.
  useEffect(() => {
    if (geo.status === 'success' && geo.position) {
      setLocation(geo.position.lat, geo.position.lng, t('results.myLocation'))
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [geo.status, geo.position])

  // Re-collapse the list whenever the result set changes.
  useEffect(() => setListLimit(LIST_PAGE_SIZE), [params])

  const cuisines = useMemo(() => collectCuisines(restaurants), [restaurants])
  const hasPriceData = useMemo(
    () => restaurants.some((r) => r.price != null),
    [restaurants],
  )

  const visible = useMemo(() => {
    const base = savedOnly
      ? restaurants.filter((r) => favorites.has(r.id))
      : restaurants
    const annotated = withDistances(base, origin)
    return sortRestaurants(applyFilters(annotated, filters), sortKey)
  }, [restaurants, savedOnly, favorites, origin, filters, sortKey])

  return (
    <div className="container results-page">
      <header className="results-header">
        <h1 className="page-title">{t('results.title')}</h1>

        <div className="results-location">
          <SearchBar
            onPick={(place) => setLocation(place.lat, place.lng, place.label)}
            placeholder={t('results.searchPlaceholder')}
          />
          <button
            type="button"
            className="btn btn-secondary"
            onClick={geo.locate}
            disabled={geo.status === 'loading'}
          >
            📍 {geo.status === 'loading' ? t('home.locating') : t('home.nearMe')}
          </button>
        </div>

        {geo.status === 'error' && (
          <p className="form-error" role="alert">
            {t(`geo.${geo.error}`)} {t('geo.fallbackHint')}
          </p>
        )}
        {origin && (
          <p className="results-origin">
            {t('results.nearLabel', { place: origin.label || `${origin.lat}, ${origin.lng}` })}{' '}
            <button
              type="button"
              className="btn-link"
              onClick={() => updateParams({ lat: '', lng: '', loc: '', dist: '', sort: '' })}
            >
              {t('results.clearLocation')}
            </button>
          </p>
        )}
      </header>

      <FilterPanel
        filters={filters}
        onChange={updateFilters}
        onClear={clearFilters}
        cuisines={cuisines}
        hasOrigin={Boolean(origin)}
        hasPriceData={hasPriceData}
        savedOnly={savedOnly}
        onToggleSaved={(on) => updateParams({ fav: on ? '1' : '' })}
      />

      <div className="results-toolbar">
        <p className="results-count" role="status">
          {t('results.count', { count: visible.length })}
        </p>
        <div className="results-toolbar-right">
          <label className="sort-field">
            {t('filters.sort')}{' '}
            <select
              value={sortKey}
              onChange={(e) => updateParams({ sort: e.target.value })}
            >
              <option value="rating">{t('filters.sortRating')}</option>
              {origin && <option value="distance">{t('filters.sortDistance')}</option>}
              <option value="name">{t('filters.sortName')}</option>
            </select>
          </label>
          <div className="view-toggle" role="group" aria-label={t('results.viewToggle')}>
            <button
              type="button"
              className={`btn btn-toggle ${view === 'list' ? 'active' : ''}`}
              aria-pressed={view === 'list'}
              onClick={() => setView('list')}
            >
              {t('results.listView')}
            </button>
            <button
              type="button"
              className={`btn btn-toggle ${view === 'map' ? 'active' : ''}`}
              aria-pressed={view === 'map'}
              onClick={() => setView('map')}
            >
              {t('results.mapView')}
            </button>
          </div>
        </div>
      </div>

      {error && (
        <p className="form-error" role="alert">
          {t('common.fallbackNotice')}
        </p>
      )}

      <div className={`results-layout view-${view}`}>
        <section className="results-list" aria-label={t('results.listView')}>
          {loading && (
            <div className="card empty-state" role="status">
              <p>{t('common.loadingLive')}</p>
            </div>
          )}
          {!loading && visible.length === 0 && (
            <div className="card empty-state">
              <h2>{t('results.emptyTitle')}</h2>
              <p>{t('results.emptyBody')}</p>
            </div>
          )}
          {visible.slice(0, listLimit).map((r) => (
            <RestaurantCard
              key={r.id}
              restaurant={r}
              selected={r.id === selectedId}
              onHover={setSelectedId}
            />
          ))}
          {visible.length > listLimit && (
            <button
              type="button"
              className="btn btn-ghost show-more"
              onClick={() => setListLimit((n) => n + LIST_PAGE_SIZE)}
            >
              {t('results.showMore', { count: visible.length - listLimit })}
            </button>
          )}
        </section>

        <section className="results-map" aria-label={t('results.mapView')}>
          <MapView
            restaurants={visible}
            center={origin ? [origin.lat, origin.lng] : REGION_CENTER}
            zoom={origin ? 12 : REGION_ZOOM}
            origin={origin}
            selectedId={selectedId}
            onSelect={setSelectedId}
            fitToMarkers={visible.length > 0}
            resizeSignal={view}
          />
        </section>
      </div>
    </div>
  )
}
