import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'

export default function Footer() {
  const { t } = useTranslation()

  return (
    <footer className="footer">
      <div className="container footer-inner">
        <div className="footer-col">
          <p className="footer-brand">{t('app.name')}</p>
          <p className="footer-note">{t('footer.tagline')}</p>
        </div>
        <nav className="footer-col" aria-label={t('footer.links')}>
          <Link to="/results">{t('nav.explore')}</Link>
          <Link to="/about">{t('nav.about')}</Link>
          <Link to="/submit">{t('nav.submit')}</Link>
        </nav>
        <div className="footer-col">
          <p className="footer-note">
            {t('footer.dataNote')}{' '}
            <a
              href="https://www.openstreetmap.org/copyright"
              target="_blank"
              rel="noreferrer"
            >
              © OpenStreetMap contributors
            </a>
          </p>
          <p className="footer-note">{t('footer.disclaimer')}</p>
        </div>
      </div>
    </footer>
  )
}
