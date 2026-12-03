import { Wrench } from 'lucide-react'

/**
 * Central brand configuration.
 * To rebrand the dashboard, update this object (and replace the asset at logoSrc).
 * All app surfaces should render the logo through BrandLogo rather than drawing it inline.
 */
export const BRAND = {
  name: 'GaragePilot',
  descriptor: 'GARAGE DASHBOARD',
  logoSrc: '/brand/garagepilot-mark.svg',
  logoAlt: 'GaragePilot',
} as const

export function BrandLogo({ compact = false }: { compact?: boolean }) {
  return (
    <div className={`brand-lockup ${compact ? 'brand-lockup-compact' : ''}`}>
      <img className="brand-image" src={BRAND.logoSrc} alt={BRAND.logoAlt} />
      {!compact && (
        <div className="brand-copy">
          <strong>{BRAND.name}</strong>
          <small>{BRAND.descriptor}</small>
        </div>
      )}
    </div>
  )
}
