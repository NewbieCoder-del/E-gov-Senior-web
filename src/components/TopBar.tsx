import { useLocation, useNavigate } from 'react-router-dom'
import { navItems } from '../config/navigation'
import { Bell, Accessibility, Eye } from 'lucide-react'
import { useState } from 'react'
import { useAuth } from '../contexts/AuthContext'
import { useAccessibility } from '../contexts/AccessibilityContext'

export function TopBar() {
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const [notifOpen, setNotifOpen] = useState(false)
  const { user } = useAuth()
  const { seniorMode, highContrast, toggleSeniorMode, toggleHighContrast } = useAccessibility()

  const current = navItems.find((n) =>
    n.path === '/' ? pathname === '/' : pathname.startsWith(n.path)
  )

  return (
    <header className="topbar" role="banner">
      {/* Skip link for keyboard accessibility */}
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>

      <div className="topbar__left">
        <h1 className="topbar__page-title">{current?.label ?? 'E-Gov'}</h1>
        <p className="topbar__page-desc">{current?.description}</p>
      </div>

      <div className="topbar__right" style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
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
