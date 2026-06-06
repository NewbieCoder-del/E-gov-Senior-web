import { useLocation, useNavigate } from 'react-router-dom'
import { navItems } from '../config/navigation'
import { Bell, Accessibility, Eye } from 'lucide-react'
import { useState } from 'react'
import { useAuth } from '../contexts/AuthContext'
import { useAccessibility } from '../contexts/AccessibilityContext'
import { useLanguage } from '../contexts/LanguageContext'

export function TopBar() {
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const [notifOpen, setNotifOpen] = useState(false)
  const { user } = useAuth()
  const { seniorMode, highContrast, toggleSeniorMode, toggleHighContrast } = useAccessibility()
  const { language, changeLanguage, t } = useLanguage()

  const current = navItems.find((n) =>
    n.path === '/' ? pathname === '/' : pathname.startsWith(n.path)
  )

  const pageTitle = current ? t(`nav.${current.id}`) : 'E-Gov'

  return (
    <header className="topbar" role="banner">
      {/* Skip link for keyboard accessibility */}
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>

      <div className="topbar__left">
        <h1 className="topbar__page-title">{pageTitle}</h1>
        <p className="topbar__page-desc">{current?.description}</p>
      </div>

      <div className="topbar__right" style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
        {/* Language Selector */}
        <div className="topbar__lang-selector-wrapper" style={{ position: 'relative' }}>
          <select
            value={language}
            onChange={(e) => changeLanguage(e.target.value as any)}
            className="topbar__lang-select"
            style={{
              backgroundColor: 'var(--color-bg-container, #ffffff)',
              color: 'var(--color-text, #1E293B)',
              border: '1px solid var(--color-border)',
              borderRadius: '20px',
              padding: '0.45rem 2.25rem 0.45rem 1rem',
              fontSize: '0.875rem',
              fontWeight: '600',
              cursor: 'pointer',
              outline: 'none',
              appearance: 'none',
              WebkitAppearance: 'none',
              MozAppearance: 'none',
              backgroundImage: `url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='%2364748B' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'><polyline points='6 9 12 15 18 9'></polyline></svg>")`,
              backgroundRepeat: 'no-repeat',
              backgroundPosition: 'right 0.75rem center',
              backgroundSize: '1rem',
              boxShadow: '0 1px 2px rgba(0,0,0,0.05)',
              transition: 'all 0.2s',
            }}
            aria-label="Select Language / भाषा चुनें / ಭಾಷೆಯನ್ನು ಆಯ್ಕೆಮಾಡಿ"
          >
            <option value="en">English (en-IN)</option>
            <option value="hi">हिन्दी (hi-IN)</option>
            <option value="kn">ಕನ್ನಡ (kn-IN)</option>
          </select>
        </div>
        {/* Senior Mode Toggle */}
        <button
          type="button"
          className={`topbar__icon-btn ${seniorMode ? 'topbar__icon-btn--active' : ''}`}
          style={{
            position: 'relative',
            backgroundColor: seniorMode ? '#7C3AED' : 'transparent',
            color: seniorMode ? '#FFFFFF' : 'inherit',
            border: '1px solid var(--color-border)',
            borderRadius: '50%',
            width: '40px',
            height: '40px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer'
          }}
          title="Toggle Senior Mode (Large text & layouts)"
          aria-label="Toggle Senior Mode"
          aria-pressed={seniorMode}
          onClick={toggleSeniorMode}
        >
          <Accessibility size={20} />
        </button>

        {/* High Contrast Toggle */}
        <button
          type="button"
          className={`topbar__icon-btn ${highContrast ? 'topbar__icon-btn--active' : ''}`}
          style={{
            position: 'relative',
            backgroundColor: highContrast ? '#000000' : 'transparent',
            color: highContrast ? '#FFFFFF' : 'inherit',
            border: '1px solid var(--color-border)',
            borderRadius: '50%',
            width: '40px',
            height: '40px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer'
          }}
          title="Toggle High Contrast Mode"
          aria-label="Toggle High Contrast Mode"
          aria-pressed={highContrast}
          onClick={toggleHighContrast}
        >
          <Eye size={20} />
        </button>

        {/* Notifications */}
        <button
          type="button"
          className="topbar__icon-btn"
          aria-label="Notifications"
          aria-expanded={notifOpen}
          onClick={() => setNotifOpen((o) => !o)}
          style={{
            border: '1px solid var(--color-border)',
            borderRadius: '50%',
            width: '40px',
            height: '40px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer'
          }}
        >
          <Bell size={20} strokeWidth={1.8} />
          <span className="topbar__notif-badge" aria-label="3 new notifications" style={{ top: '-4px', right: '-4px' }}>3</span>
        </button>

        {/* User avatar — navigates to profile */}
        <button
          type="button"
          className="topbar__avatar"
          aria-label={`Profile: ${user?.fullName ?? 'User'}. Go to profile.`}
          onClick={() => navigate('/profile')}
          style={{
            width: '40px',
            height: '40px',
            borderRadius: '50%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer'
          }}
        >
          <span aria-hidden="true">{user?.initials ?? 'U'}</span>
        </button>
      </div>
    </header>
  )
}
