import { useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useNavigate } from 'react-router-dom'

import MapView from '../components/MapView.jsx'
import SearchBar from '../components/SearchBar.jsx'
import CertBadge from '../components/CertBadge.jsx'
import { COUNTRIES, REGION_CENTER, REGION_ZOOM } from '../data/countries.js'
import { useRestaurants } from '../hooks/useRestaurants.js'
import { useGeolocation } from '../hooks/useGeolocation.js'

export default function HomePage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const { restaurants, loading } = useRestaurants()
  const geo = useGeolocation()

  // When "near me" succeeds, jump to results centred on the user.
  useEffect(() => {
    if (geo.status === 'success' && geo.position) {
      navigate(
        `/results?lat=${geo.position.lat.toFixed(5)}&lng=${geo.position.lng.toFixed(5)}&loc=${encodeURIComponent(t('results.myLocation'))}&sort=distance&dist=25`,
      )
    }
  }, [geo.status, geo.position, navigate, t])

  const onPickLocation = (place) => {
    navigate(
      `/results?lat=${place.lat.toFixed(5)}&lng=${place.lng.toFixed(5)}&loc=${encodeURIComponent(place.label)}&sort=distance&dist=25`,
    )
  }

  const countByCountry = (code) =>
    restaurants.filter((r) => r.country === code).length

  return (
    <>
      <section className="hero">
        <div className="container hero-inner">
          <h1 className="hero-title">{t('home.heroTitle')}</h1>
          <p className="hero-subtitle">{t('home.heroSubtitle')}</p>

          <div className="hero-search">
            <SearchBar onPick={onPickLocation} placeholder={t('home.searchPlaceholder')} />
            <button
              type="button"
              className="btn btn-primary nearme-btn"
              onClick={geo.locate}
              disabled={geo.status === 'loading'}
            >
              <span aria-hidden="true">📍</span>{' '}
              {geo.status === 'loading' ? t('home.locating') : t('home.nearMe')}
            </button>
          </div>
          {geo.status === 'error' && (
            <p className="hero-geo-error" role="alert">
              {t(`geo.${geo.error}`)} {t('geo.fallbackHint')}
            </p>
          )}

          <div className="hero-trust">
            <CertBadge type="certified" compact />
            <CertBadge type="self-certified" compact />
            <CertBadge type="halal-options" compact />
            <Link to="/about" className="hero-trust-link">
              {t('home.trustLink')}
            </Link>
          </div>
        </div>
      </section>

      <section className="container section">
        <h2 className="section-title">{t('home.countriesTitle')}</h2>
        <ul className="country-grid">
          {COUNTRIES.map((c) => (
            <li key={c.code}>
              <Link to={`/results?country=${c.code}`} className="country-card">
                <span className="country-flag" aria-hidden="true">
                  {c.flag}
                </span>
                <span className="country-name">{t(`countries.${c.code}`)}</span>
                <span className="country-count">
                  {loading
                    ? t('common.loading')
                    : t('home.placeCount', { count: countByCountry(c.code) })}
                </span>
                <span className="country-cities">{c.cities.join(' · ')}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section className="container section">
        <div className="section-head">
          <h2 className="section-title">{t('home.mapTitle')}</h2>
          <Link to="/results" className="btn btn-ghost">
            {t('home.browseAll')}
          </Link>
        </div>
        <div className="home-map">
          <MapView
            restaurants={restaurants}
            center={REGION_CENTER}
            zoom={REGION_ZOOM}
            fitToMarkers={false}
          />
        </div>
      </section>

      <section className="container section">
        <h2 className="section-title">{t('home.howTitle')}</h2>
        <div className="how-grid">
          {['verify', 'filter', 'contribute'].map((step) => (
            <div key={step} className="card how-card">
              <h3>{t(`home.how.${step}.title`)}</h3>
              <p>{t(`home.how.${step}.body`)}</p>
            </div>
          ))}
        </div>
        <p className="section-foot">
          <Link to="/submit" className="btn btn-primary">
            {t('home.submitCta')}
          </Link>
        </p>
      </section>
    </>
  )
}
