import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'

import CertBadge from '../components/CertBadge.jsx'
import { COUNTRIES } from '../data/countries.js'
import { CERTIFICATION_TYPES, PRICE_RANGES } from '../data/restaurants.js'
import {
  addSubmission,
  listSubmissions,
  removeSubmission,
} from '../utils/submissions.js'

const EMPTY_FORM = {
  name: '',
  address: '',
  city: '',
  country: '',
  cuisine: '',
  certificationType: '',
  certificationAuthority: '',
  certificationSource: '',
  phone: '',
  website: '',
  notes: '',
}

export default function SubmitPage() {
  const { t } = useTranslation()
  const [form, setForm] = useState(EMPTY_FORM)
  const [errors, setErrors] = useState({})
  const [submitted, setSubmitted] = useState(false)
  const [submissions, setSubmissions] = useState([])

  useEffect(() => {
    listSubmissions().then(setSubmissions)
  }, [])

  const set = (key) => (e) => {
    setForm((f) => ({ ...f, [key]: e.target.value }))
    setErrors((errs) => ({ ...errs, [key]: undefined }))
  }

  const validate = () => {
    const errs = {}
    for (const key of ['name', 'address', 'city', 'country', 'certificationType']) {
      if (!form[key].trim()) errs[key] = t('submit.required')
    }
    if (
      form.certificationType === 'certified' &&
      !form.certificationAuthority.trim()
    ) {
      errs.certificationAuthority = t('submit.authorityRequired')
    }
    return errs
  }

  const onSubmit = async (e) => {
    e.preventDefault()
    const errs = validate()
    setErrors(errs)
    if (Object.keys(errs).length > 0) return

    await addSubmission({
      ...form,
      cuisine: form.cuisine
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
    })
    setSubmissions(await listSubmissions())
    setForm(EMPTY_FORM)
    setSubmitted(true)
    window.scrollTo(0, 0)
  }

  const onRemove = async (id) => {
    await removeSubmission(id)
    setSubmissions(await listSubmissions())
  }

  const field = (key, label, props = {}) => (
    <div className={`form-field ${errors[key] ? 'has-error' : ''}`}>
      <label htmlFor={`sf-${key}`}>
        {label}
        {props.required && <span aria-hidden="true"> *</span>}
      </label>
      <input
        id={`sf-${key}`}
        type={props.type || 'text'}
        value={form[key]}
        onChange={set(key)}
        aria-invalid={Boolean(errors[key])}
        aria-describedby={errors[key] ? `sf-${key}-err` : undefined}
        {...props.input}
      />
      {errors[key] && (
        <p className="form-error" id={`sf-${key}-err`}>
          {errors[key]}
        </p>
      )}
    </div>
  )

  return (
    <div className="container submit-page section">
      <h1 className="page-title">{t('submit.title')}</h1>
      <p className="lead">{t('submit.intro')}</p>

      {submitted && (
        <div className="card success-banner" role="status">
          <h2>{t('submit.successTitle')}</h2>
          <p>{t('submit.successBody')}</p>
        </div>
      )}

      <form className="submit-form" onSubmit={onSubmit} noValidate>
        <fieldset>
          <legend>{t('submit.sectionBasics')}</legend>
          {field('name', t('submit.name'), { required: true })}
          {field('address', t('submit.address'), { required: true })}
          <div className="form-row">
            {field('city', t('submit.city'), { required: true })}
            <div className={`form-field ${errors.country ? 'has-error' : ''}`}>
              <label htmlFor="sf-country">
                {t('filters.country')}
                <span aria-hidden="true"> *</span>
              </label>
              <select
                id="sf-country"
                value={form.country}
                onChange={set('country')}
                aria-invalid={Boolean(errors.country)}
              >
                <option value="">{t('submit.selectCountry')}</option>
                {COUNTRIES.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.flag} {t(`countries.${c.code}`)}
                  </option>
                ))}
              </select>
              {errors.country && <p className="form-error">{errors.country}</p>}
            </div>
          </div>
          {field('cuisine', t('submit.cuisine'), {
            input: { placeholder: t('submit.cuisinePlaceholder') },
          })}
        </fieldset>

        <fieldset>
          <legend>{t('submit.sectionHalal')}</legend>
          <p className="form-hint">{t('submit.halalHint')}</p>
          <div
            className={`form-field ${errors.certificationType ? 'has-error' : ''}`}
            role="radiogroup"
            aria-label={t('filters.certification')}
          >
            {CERTIFICATION_TYPES.map((type) => (
              <label key={type} className="radio-option">
                <input
                  type="radio"
                  name="certificationType"
                  value={type}
                  checked={form.certificationType === type}
                  onChange={set('certificationType')}
                />
                <span>
                  <strong>{t(`cert.${type}.label`)}</strong>
                  <br />
                  <small>{t(`cert.${type}.desc`)}</small>
                </span>
              </label>
            ))}
            {errors.certificationType && (
              <p className="form-error">{errors.certificationType}</p>
            )}
          </div>
          {form.certificationType === 'certified' &&
            field('certificationAuthority', t('submit.authority'), {
              required: true,
              input: { placeholder: t('submit.authorityPlaceholder') },
            })}
          {field('certificationSource', t('submit.source'), {
            input: { placeholder: t('submit.sourcePlaceholder') },
          })}
        </fieldset>

        <fieldset>
          <legend>{t('submit.sectionContact')}</legend>
          <div className="form-row">
            {field('phone', t('detail.phone'), { type: 'tel' })}
            {field('website', t('detail.website'), {
              type: 'url',
              input: { placeholder: 'https://…' },
            })}
          </div>
          <div className="form-field">
            <label htmlFor="sf-notes">{t('submit.notes')}</label>
            <textarea
              id="sf-notes"
              rows={4}
              value={form.notes}
              onChange={set('notes')}
            />
          </div>
        </fieldset>

        <button type="submit" className="btn btn-primary btn-lg">
          {t('submit.submitBtn')}
        </button>
        <p className="form-hint">{t('submit.storageNote')}</p>
      </form>

      {submissions.length > 0 && (
        <section className="section" aria-labelledby="subs-heading">
          <h2 id="subs-heading" className="section-title">
            {t('submit.yourSubmissions')}
          </h2>
          <ul className="submission-list">
            {submissions.map((s) => (
              <li key={s.id} className="card submission-item">
                <div>
                  <strong>{s.name}</strong>
                  <span className="submission-status">{t('submit.pending')}</span>
                  <p className="card-meta">
                    {s.city} · {s.address}
                  </p>
                  {s.certificationType && (
                    <CertBadge type={s.certificationType} compact />
                  )}
                </div>
                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={() => onRemove(s.id)}
                >
                  {t('submit.remove')}
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}
