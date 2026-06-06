import { useLocation, useNavigate } from 'react-router-dom'
import { navItems } from '../config/navigation'
import { Bell } from 'lucide-react'
import { useState } from 'react'
import { useAuth } from '../contexts/AuthContext'

export function TopBar() {
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const [notifOpen, setNotifOpen] = useState(false)
  const { user } = useAuth()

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

      <div className="topbar__right">
        {/* Notifications */}
        <button
          type="button"
          className="topbar__icon-btn"
          aria-label="Notifications"
          aria-expanded={notifOpen}
          onClick={() => setNotifOpen((o) => !o)}
        >
          <Bell size={20} strokeWidth={1.8} />
          <span className="topbar__notif-badge" aria-label="3 new notifications">3</span>
        </button>

        {/* User avatar — navigates to profile */}
        <button
          type="button"
          className="topbar__avatar"
          aria-label={`Profile: ${user?.fullName ?? 'User'}. Go to profile.`}
          onClick={() => navigate('/profile')}
        >
          <span aria-hidden="true">{user?.initials ?? 'U'}</span>
        </button>
      </div>
    </header>
  )
}
