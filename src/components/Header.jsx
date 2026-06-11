import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, NavLink } from 'react-router-dom'

import { SUPPORTED_LANGUAGES } from '../i18n/index.js'

export default function Header() {
  const { t, i18n } = useTranslation()
  const [open, setOpen] = useState(false)

  const close = () => setOpen(false)
  const linkClass = ({ isActive }) => (isActive ? 'nav-link active' : 'nav-link')

  return (
    <header className="header">
      <div className="container header-inner">
        <Link to="/" className="brand" onClick={close}>
          <span className="brand-mark" aria-hidden="true">
            ☪
          </span>
          <span className="brand-name">{t('app.name')}</span>
        </Link>

        <button
          type="button"
          className="nav-toggle"
          aria-expanded={open}
          aria-controls="site-nav"
          aria-label={t('nav.menu')}
          onClick={() => setOpen((v) => !v)}
        >
          <span aria-hidden="true">{open ? '✕' : '☰'}</span>
        </button>

        <nav id="site-nav" className={`nav ${open ? 'open' : ''}`}>
          <NavLink to="/" end className={linkClass} onClick={close}>
            {t('nav.home')}
          </NavLink>
          <NavLink to="/results" className={linkClass} onClick={close}>
            {t('nav.explore')}
          </NavLink>
          <NavLink to="/about" className={linkClass} onClick={close}>
            {t('nav.about')}
          </NavLink>
          <NavLink to="/submit" className="nav-link nav-cta" onClick={close}>
            {t('nav.submit')}
          </NavLink>
          <label className="lang-switch">
            <span aria-hidden="true">🌐</span>
            <span className="visually-hidden">{t('nav.language')}</span>
            <select
              value={i18n.resolvedLanguage}
              onChange={(e) => i18n.changeLanguage(e.target.value)}
            >
              {SUPPORTED_LANGUAGES.map((lang) => (
                <option key={lang.code} value={lang.code}>
                  {lang.label}
                </option>
              ))}
            </select>
          </label>
        </nav>
      </div>
    </header>
  )
}
