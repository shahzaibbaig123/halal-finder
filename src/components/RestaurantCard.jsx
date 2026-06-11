import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'

import { COUNTRY_BY_CODE } from '../data/countries.js'
import { useFavorites } from '../hooks/useFavorites.js'
import { formatDistance } from '../utils/geo.js'
import { isOpenNow } from '../utils/hours.js'
import CertBadge from './CertBadge.jsx'
import RatingStars from './RatingStars.jsx'

export default function RestaurantCard({
  restaurant,
  selected = false,
  onHover,
}) {
  const { t } = useTranslation()
  const { favorites, toggle } = useFavorites()
  const r = restaurant
  const open = isOpenNow(r.hours)
  const country = COUNTRY_BY_CODE[r.country]
  const saved = favorites.has(r.id)

  return (
    <article
      className={`card restaurant-card ${selected ? 'selected' : ''}`}
      onMouseEnter={onHover ? () => onHover(r.id) : undefined}
      onMouseLeave={onHover ? () => onHover(null) : undefined}
      data-id={r.id}
    >
      <div className="card-head">
        <h3 className="card-title">
          <Link to={`/restaurant/${r.id}`}>{r.name}</Link>
        </h3>
        <span className="card-head-right">
          <CertBadge type={r.certification?.type} compact />
          <button
            type="button"
            className={`fav-btn ${saved ? 'saved' : ''}`}
            aria-pressed={saved}
            aria-label={saved ? t('favorites.remove') : t('favorites.save')}
            title={saved ? t('favorites.remove') : t('favorites.save')}
            onClick={() => toggle(r.id)}
          >
            {saved ? '♥' : '♡'}
          </button>
        </span>
      </div>

      <p className="card-meta">
        {country ? `${country.flag} ` : ''}
        {r.city}
        {r.cuisine?.length ? ` · ${r.cuisine.join(', ')}` : ''}
        {r.price ? ` · ${'€'.repeat(r.price)}` : ''}
      </p>

      <p className="card-meta">
        <RatingStars rating={r.rating} />
        {r.reviewCount > 0 && (
          <span className="community-count" title={t('community.cardSource')}>
            {t('community.cardReviews', { count: r.reviewCount })}
          </span>
        )}
        {open != null && (
          <span className={open ? 'open-pill open' : 'open-pill closed'}>
            {open ? t('card.openNow') : t('card.closed')}
          </span>
        )}
        {r.distance != null && (
          <span className="distance">{formatDistance(r.distance)}</span>
        )}
      </p>

      {r.certification?.authority && (
        <p className="card-authority">
          {t('cert.authorityLabel')}: {r.certification.authority}
        </p>
      )}
    </article>
  )
}
