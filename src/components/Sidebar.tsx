import { NavLink } from 'react-router-dom'
import { navItems } from '../config/navigation'
import { Shield, ChevronRight, ShieldCheck } from 'lucide-react'
import { useLanguage } from '../contexts/LanguageContext'

interface SidebarProps {
  collapsed?: boolean
}

export function Sidebar({ collapsed = false }: SidebarProps) {
  const { t } = useLanguage()

  return (
    <aside
      id="sidebar"
      role="navigation"
      aria-label="Main navigation"
      className={`sidebar ${collapsed ? 'sidebar--collapsed' : ''}`}
    >
      {/* Brand */}
      <div className="sidebar__brand">
        <div className="sidebar__brand-icon" aria-hidden="true">
          <Shield size={22} strokeWidth={2} />
        </div>
        {!collapsed && (
          <div className="sidebar__brand-text">
            <span className="sidebar__brand-name">E-Gov</span>
            <span className="sidebar__brand-tagline">Citizen Portal</span>
          </div>
        )}
      </div>

      {/* Divider */}
      <div className="sidebar__divider" role="separator" />

      {/* Nav links */}
      <nav className="sidebar__nav" aria-label="Site sections">
        <ul role="list" className="sidebar__nav-list">
          {navItems.map((item) => {
            const Icon = item.icon
            const translatedLabel = t(`nav.${item.id}`)
            return (
              <li key={item.id}>
                <NavLink
                  to={item.path}
                  end={item.path === '/'}
                  className={({ isActive }) =>
                    `sidebar__nav-link ${isActive ? 'sidebar__nav-link--active' : ''}`
                  }
                  aria-label={collapsed ? translatedLabel : undefined}
                  title={collapsed ? translatedLabel : undefined}
                >
                  <span className="sidebar__nav-icon" aria-hidden="true">
                    <Icon size={20} strokeWidth={1.8} />
                  </span>
                  {!collapsed && (
                    <>
                      <span className="sidebar__nav-label">{translatedLabel}</span>
                      <span className="sidebar__nav-arrow" aria-hidden="true">
                        <ChevronRight size={14} />
                      </span>
                    </>
                  )}
                </NavLink>
              </li>
            )
          })}
        </ul>
      </nav>

      {/* Security Badge */}
      {!collapsed && (
        <div 
          className="sidebar__security-badge" 
          style={{
            margin: '0.75rem 1rem',
            padding: '0.75rem',
            background: 'rgba(16, 185, 129, 0.08)',
            border: '1px solid rgba(16, 185, 129, 0.2)',
            borderRadius: '0.5rem',
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
            fontSize: '0.75rem',
            color: '#047857',
            transition: 'all 0.3s ease'
          }}
        >
          <ShieldCheck size={16} style={{ color: '#10B981', flexShrink: 0 }} aria-hidden="true" />
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <span style={{ fontWeight: 700, letterSpacing: '0.01em' }}>AES-256 Vault Active</span>
            <span style={{ color: '#065F46', opacity: 0.8, fontSize: '0.68rem', marginTop: '0.05rem' }}>Local encryption enabled</span>
          </div>
        </div>
      )}

      {/* Footer */}
      <div className="sidebar__footer">
        {!collapsed && (
          <p className="sidebar__footer-text">
            © 2025 Government of India
          </p>
        )}
      </div>
    </aside>
  )
}
