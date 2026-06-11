import { useTranslation } from 'react-i18next'

// Maps certification types to badge styling. Trust is the core promise of the
// app, so this badge appears everywhere a restaurant does.
const TYPE_META = {
  certified: { className: 'cert-badge certified', icon: '✓' },
  'self-certified': { className: 'cert-badge self-certified', icon: '◐' },
  'halal-options': { className: 'cert-badge halal-options', icon: '◌' },
}

export default function CertBadge({ type, compact = false }) {
  const { t } = useTranslation()
  const meta = TYPE_META[type]
  if (!meta) return null

  return (
    <span className={meta.className} title={t(`cert.${type}.desc`)}>
      <span aria-hidden="true">{meta.icon}</span>{' '}
      {compact ? t(`cert.${type}.short`) : t(`cert.${type}.label`)}
    </span>
  )
}
