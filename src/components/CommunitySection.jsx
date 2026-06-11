import { useState } from 'react'
import { useTranslation } from 'react-i18next'

import { useReviews } from '../hooks/useCommunity.js'
import { addReview, isConfigured } from '../utils/communityApi.js'
import RatingStars from './RatingStars.jsx'

const SIGNALS = ['confirmed', 'unsure', 'not_halal']
const REVIEWED_KEY = 'halal-finder.reviewed.v1'

function hasReviewed(venueId) {
  try {
    return JSON.parse(localStorage.getItem(REVIEWED_KEY) || '[]').includes(venueId)
  } catch {
    return false
  }
}

function markReviewed(venueId) {
  try {
    const seen = JSON.parse(localStorage.getItem(REVIEWED_KEY) || '[]')
    localStorage.setItem(REVIEWED_KEY, JSON.stringify([...seen, venueId]))
  } catch {
    /* storage unavailable — duplicate reviews are a moderation concern, not fatal */
  }
}

function ReviewForm({ venueId, onPosted }) {
  const { t } = useTranslation()
  const [rating, setRating] = useState(0)
  const [signal, setSignal] = useState('')
  const [comment, setComment] = useState('')
  const [photo, setPhoto] = useState(null)
  const [honeypot, setHoneypot] = useState('')
  const [status, setStatus] = useState('idle') // idle | sending | error
  const [errorKey, setErrorKey] = useState(null)

  const submit = async (e) => {
    e.preventDefault()
    if (honeypot) return // bots fill every field; humans never see this one
    if (!signal) {
      setErrorKey('community.signalRequired')
      return
    }
    setStatus('sending')
    setErrorKey(null)
    try {
      await addReview(
        { venueId, rating: rating || null, halalSignal: signal, comment },
        photo,
      )
      markReviewed(venueId)
      onPosted()
    } catch (err) {
      setStatus('error')
      setErrorKey(
        err.message === 'photo-too-large'
          ? 'community.photoTooLarge'
          : 'community.postFailed',
      )
    }
  }

  return (
    <form className="review-form" onSubmit={submit}>
      <h3>{t('community.formTitle')}</h3>

      <div className="form-field">
        <span className="form-label-text">{t('community.yourRating')}</span>
        <div className="star-picker" role="radiogroup" aria-label={t('community.yourRating')}>
          {[1, 2, 3, 4, 5].map((n) => (
            <button
              key={n}
              type="button"
              className={`star-btn ${n <= rating ? 'on' : ''}`}
              aria-pressed={n <= rating}
              aria-label={t('community.starLabel', { count: n })}
              onClick={() => setRating(n === rating ? 0 : n)}
            >
              ★
            </button>
          ))}
        </div>
      </div>

      <div className="form-field" role="radiogroup" aria-label={t('community.halalQuestion')}>
        <span className="form-label-text">{t('community.halalQuestion')}</span>
        {SIGNALS.map((s) => (
          <label key={s} className="radio-option">
            <input
              type="radio"
              name="halal-signal"
              value={s}
              checked={signal === s}
              onChange={() => setSignal(s)}
            />
            <span>{t(`community.signal.${s}`)}</span>
          </label>
        ))}
      </div>

      <div className="form-field">
        <label htmlFor="review-comment">{t('community.comment')}</label>
        <textarea
          id="review-comment"
          rows={3}
          maxLength={1000}
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          placeholder={t('community.commentPlaceholder')}
        />
      </div>

      <div className="form-field">
        <label htmlFor="review-photo">{t('community.photo')}</label>
        <input
          id="review-photo"
          type="file"
          accept="image/*"
          onChange={(e) => setPhoto(e.target.files?.[0] || null)}
        />
      </div>

      {/* Honeypot — visually hidden; bots that fill it are dropped client-side. */}
      <input
        type="text"
        value={honeypot}
        onChange={(e) => setHoneypot(e.target.value)}
        className="visually-hidden"
        tabIndex={-1}
        autoComplete="off"
        aria-hidden="true"
      />

      {errorKey && (
        <p className="form-error" role="alert">
          {t(errorKey)}
        </p>
      )}

      <button type="submit" className="btn btn-primary" disabled={status === 'sending'}>
        {status === 'sending' ? t('community.posting') : t('community.post')}
      </button>
    </form>
  )
}

export default function CommunitySection({ venueId, stats }) {
  const { t } = useTranslation()
  const { reviews, refresh } = useReviews(venueId)
  const [posted, setPosted] = useState(false)

  if (!isConfigured()) return null

  const alreadyReviewed = posted || hasReviewed(venueId)
  const photos = reviews.filter((r) => r.photo_url)

  return (
    <section className="card detail-card community-section" aria-labelledby="community-heading">
      <h2 id="community-heading">{t('community.title')}</h2>
      <p className="community-note">{t('community.note')}</p>

      {stats ? (
        <div className="community-stats">
          {stats.avgRating != null && (
            <p>
              <RatingStars rating={stats.avgRating} />{' '}
              <span className="community-count">
                {t('community.ratingCount', { count: stats.ratingCount })}
              </span>
            </p>
          )}
          {stats.halalConfirmed > 0 && (
            <p className="community-confirmed">
              ✓ {t('community.confirmedCount', { count: stats.halalConfirmed })}
            </p>
          )}
          {stats.notHalal > 0 && (
            <p className="community-flagged">
              ⚠ {t('community.notHalalCount', { count: stats.notHalal })}
            </p>
          )}
        </div>
      ) : (
        <p className="community-empty">{t('community.beFirst')}</p>
      )}

      {photos.length > 0 && (
        <div className="photo-strip">
          {photos.slice(0, 8).map((r) => (
            <a key={r.id} href={r.photo_url} target="_blank" rel="noreferrer">
              <img src={r.photo_url} alt={t('community.photoAlt')} loading="lazy" />
            </a>
          ))}
        </div>
      )}

      {reviews.length > 0 && (
        <ul className="review-list">
          {reviews.slice(0, 10).map((r) => (
            <li key={r.id} className="review-item">
              <div className="review-head">
                {r.rating != null && <RatingStars rating={r.rating} />}
                <span className={`signal-pill ${r.halal_signal}`}>
                  {t(`community.signal.${r.halal_signal}`)}
                </span>
                <time dateTime={r.created_at}>
                  {new Date(r.created_at).toLocaleDateString()}
                </time>
              </div>
              {r.comment && <p className="review-comment">{r.comment}</p>}
            </li>
          ))}
        </ul>
      )}

      {alreadyReviewed ? (
        <p className="community-thanks" role="status">
          {t('community.thanks')}
        </p>
      ) : (
        <ReviewForm
          venueId={venueId}
          onPosted={() => {
            setPosted(true)
            refresh()
          }}
        />
      )}
    </section>
  )
}
