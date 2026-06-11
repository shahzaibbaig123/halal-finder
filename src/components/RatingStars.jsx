import { useTranslation } from 'react-i18next'

export default function RatingStars({ rating }) {
  const { t } = useTranslation()
  if (rating == null) return null

  const full = Math.round(rating)
  return (
    <span
      className="rating"
      role="img"
      aria-label={t('common.ratingLabel', { rating: rating.toFixed(1) })}
    >
      <span className="rating-stars" aria-hidden="true">
        {'★'.repeat(full)}
        {'☆'.repeat(5 - full)}
      </span>{' '}
      <span className="rating-value">{rating.toFixed(1)}</span>
    </span>
  )
}
