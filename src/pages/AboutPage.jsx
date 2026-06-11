import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'

import CertBadge from '../components/CertBadge.jsx'
import { COUNTRIES } from '../data/countries.js'

const CERT_TYPES = ['certified', 'self-certified', 'halal-options']

export default function AboutPage() {
  const { t } = useTranslation()

  return (
    <div className="container about-page section">
      <h1 className="page-title">{t('about.title')}</h1>
      <p className="lead">{t('about.intro')}</p>

      <section className="section" aria-labelledby="levels-heading">
        <h2 id="levels-heading" className="section-title">
          {t('about.levelsTitle')}
        </h2>
        <div className="about-levels">
          {CERT_TYPES.map((type) => (
            <div key={type} className="card about-level">
              <CertBadge type={type} />
              <p>{t(`cert.${type}.desc`)}</p>
              <p className="about-level-trust">{t(`cert.${type}.trust`)}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="section" aria-labelledby="countries-heading">
        <h2 id="countries-heading" className="section-title">
          {t('about.countriesTitle')}
        </h2>
        <p>{t('about.countriesIntro')}</p>
        <div className="about-countries">
          {COUNTRIES.map((c) => (
            <div key={c.code} className="card about-country">
              <h3>
                {c.flag} {t(`countries.${c.code}`)}
              </h3>
              <p>{t(`about.country.${c.code}`)}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="section" aria-labelledby="method-heading">
        <h2 id="method-heading" className="section-title">
          {t('about.methodTitle')}
        </h2>
        <p>{t('about.methodBody1')}</p>
        <p>{t('about.methodBody2')}</p>
        <p className="cert-disclaimer">{t('cert.disclaimer')}</p>
      </section>

      <section className="section" aria-labelledby="help-heading">
        <h2 id="help-heading" className="section-title">
          {t('about.helpTitle')}
        </h2>
        <p>{t('about.helpBody')}</p>
        <Link to="/submit" className="btn btn-primary">
          {t('home.submitCta')}
        </Link>
      </section>
    </div>
  )
}
