import { NavLink } from 'react-router-dom'
import { navItems } from '../config/navigation'
import { Shield, ChevronRight } from 'lucide-react'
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
