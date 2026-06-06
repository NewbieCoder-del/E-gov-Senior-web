import { NavLink } from 'react-router-dom'
import { navItems } from '../config/navigation'
import { useLanguage } from '../contexts/LanguageContext'

export function MobileNav() {
  const { t } = useLanguage()

  return (
    <nav
      id="mobile-nav"
      className="mobile-nav"
      aria-label="Mobile navigation"
    >
      <ul role="list" className="mobile-nav__list">
        {navItems.map((item) => {
          const Icon = item.icon
          const translatedLabel = t(`nav.${item.id}`)
          return (
            <li key={item.id} className="mobile-nav__item">
              <NavLink
                to={item.path}
                end={item.path === '/'}
                className={({ isActive }) =>
                  `mobile-nav__link ${isActive ? 'mobile-nav__link--active' : ''}`
                }
                aria-label={translatedLabel}
              >
                <span className="mobile-nav__icon" aria-hidden="true">
                  <Icon size={22} strokeWidth={1.8} />
                </span>
                <span className="mobile-nav__label">{translatedLabel}</span>
              </NavLink>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
