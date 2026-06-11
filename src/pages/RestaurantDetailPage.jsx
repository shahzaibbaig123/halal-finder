import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useParams } from 'react-router-dom'

import CertBadge from '../components/CertBadge.jsx'
import CommunitySection from '../components/CommunitySection.jsx'
import MapView from '../components/MapView.jsx'
import RatingStars from '../components/RatingStars.jsx'
import { COUNTRY_BY_CODE } from '../data/countries.js'
import { useFavorites } from '../hooks/useFavorites.js'
import { useRestaurant } from '../hooks/useRestaurants.js'
import { useVenueStats } from '../hooks/useCommunity.js'
import { hoursRows, isOpenNow } from '../utils/hours.js'

export default function RestaurantDetailPage() {
  const { t } = useTranslation()
  const { id } = useParams()
  const { restaurant: r, loading } = useRestaurant(id)
  const venueStats = useVenueStats()
  const { favorites, toggle } = useFavorites()
  const [copied, setCopied] = useState(false)

  const share = async () => {
    const url = window.location.href
    if (navigator.share) {
      try {
        await navigator.share({ title: r.name, url })
      } catch {
        /* user dismissed the share sheet */
      }
    } else {
      await navigator.clipboard.writeText(url)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    }
  }

  if (loading) {
    return <div className="container section">{t('common.loading')}</div>
  }

  if (!r) {
    return (
      <div className="container section">
        <h1 className="page-title">{t('detail.notFound')}</h1>
        <p>{t('detail.notFoundBody')}</p>
        <Link className="btn btn-primary" to="/results">
          {t('detail.backToResults')}
        </Link>
      </div>
    )
  }

  const country = COUNTRY_BY_CODE[r.country]
  const open = isOpenNow(r.hours)
  const rows = hoursRows(r.hours)
  const directionsUrl = `https://www.openstreetmap.org/directions?to=${r.lat}%2C${r.lng}`
  // Outbound link only — we may not import Google's photos/ratings/reviews,
  // but users are one click away from them there.
  const googleMapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
    `${r.name} ${r.address || `${r.lat},${r.lng}`}`,
  )}`

  return (
    <div className="container detail-page">
      <nav className="breadcrumb" aria-label={t('detail.breadcrumb')}>
        <Link to="/results">{t('nav.explore')}</Link>
        {country && (
          <>
            {' / '}
            <Link to={`/results?country=${r.country}`}>
              {t(`countries.${r.country}`)}
            </Link>
          </>
        )}
        {' / '}
        <span aria-current="page">{r.name}</span>
      </nav>

      <header className="detail-header">
        <div>
          <h1 className="page-title">{r.name}</h1>
          <p className="detail-meta">
            {country ? `${country.flag} ` : ''}
            {r.city}
            {r.cuisine?.length ? ` · ${r.cuisine.join(', ')}` : ''}
            {r.price ? ` · ${'€'.repeat(r.price)}` : ''}
          </p>
          <p className="detail-meta">
            <RatingStars rating={r.rating} />
            {open != null && (
              <span className={open ? 'open-pill open' : 'open-pill closed'}>
                {open ? t('card.openNow') : t('card.closed')}
              </span>
            )}
          </p>
        </div>
        <div className="detail-header-actions">
          <CertBadge type={r.certification?.type} />
          <button
            type="button"
            className={`fav-btn fav-btn-lg ${favorites.has(r.id) ? 'saved' : ''}`}
            aria-pressed={favorites.has(r.id)}
            onClick={() => toggle(r.id)}
          >
            {favorites.has(r.id) ? '♥' : '♡'}{' '}
            {favorites.has(r.id) ? t('favorites.savedLabel') : t('favorites.save')}
          </button>
          <button type="button" className="btn btn-ghost" onClick={share}>
            {copied ? t('detail.linkCopied') : t('detail.share')}
          </button>
        </div>
      </header>

      {r.description && <p className="detail-description">{r.description}</p>}

      <div className="detail-grid">
        <section className="card detail-card" aria-labelledby="cert-heading">
          <h2 id="cert-heading">{t('detail.certTitle')}</h2>
          <p className="cert-explain">{t(`cert.${r.certification?.type}.desc`)}</p>
          <dl className="detail-dl">
            <dt>{t('cert.statusLabel')}</dt>
            <dd>
              <CertBadge type={r.certification?.type} compact />
            </dd>
            {r.certification?.authority && (
              <>
                <dt>{t('cert.authorityLabel')}</dt>
                <dd>{r.certification.authority}</dd>
              </>
            )}
            {r.certification?.source && (
              <>
                <dt>{t('cert.sourceLabel')}</dt>
                <dd>{r.certification.source}</dd>
              </>
            )}
            {r.certification?.verified && (
              <>
                <dt>{t('cert.verifiedLabel')}</dt>
                <dd>{r.certification.verified}</dd>
              </>
            )}
          </dl>
          <p className="cert-disclaimer">{t('cert.disclaimer')}</p>
        </section>

        <section className="card detail-card" aria-labelledby="contact-heading">
          <h2 id="contact-heading">{t('detail.contactTitle')}</h2>
          <dl className="detail-dl">
            <dt>{t('detail.address')}</dt>
            <dd>{r.address}</dd>
            {r.phone && (
              <>
                <dt>{t('detail.phone')}</dt>
                <dd>
                  <a href={`tel:${r.phone.replace(/\s/g, '')}`}>{r.phone}</a>
                </dd>
              </>
            )}
            {r.website && (
              <>
                <dt>{t('detail.website')}</dt>
                <dd>
                  <a href={r.website} target="_blank" rel="noreferrer">
                    {r.website.replace(/^https?:\/\//, '')}
                  </a>
                </dd>
              </>
            )}
          </dl>
          <div className="detail-actions">
            <a
              className="btn btn-primary"
              href={directionsUrl}
              target="_blank"
              rel="noreferrer"
            >
              {t('detail.directions')}
            </a>
            <a
              className="btn btn-ghost"
              href={googleMapsUrl}
              target="_blank"
              rel="noreferrer"
            >
              {t('detail.googleMaps')}
            </a>
          </div>
        </section>

        <section className="card detail-card" aria-labelledby="hours-heading">
          <h2 id="hours-heading">{t('detail.hoursTitle')}</h2>
          {rows.length > 0 ? (
            <table className="hours-table">
              <tbody>
                {rows.map((row) => (
                  <tr key={row.dayKey} className={row.isToday ? 'today' : ''}>
                    <th scope="row">{t(`days.${row.dayKey}`)}</th>
                    <td>{row.label || t('detail.closedDay')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <p>{r.hoursRaw || t('detail.hoursUnknown')}</p>
          )}
        </section>
      </div>

      <CommunitySection venueId={r.id} stats={venueStats[r.id] || null} />

      <section className="detail-map" aria-label={t('detail.mapTitle')}>
        <MapView
          restaurants={[r]}
          center={[r.lat, r.lng]}
          zoom={15}
          fitToMarkers={false}
          interactivePopups={false}
        />
      </section>
    </div>
  )
}
