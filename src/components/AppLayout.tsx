import { Outlet } from 'react-router-dom'
import { Sidebar } from './Sidebar'
import { MobileNav } from './MobileNav'
import { TopBar } from './TopBar'

export function AppLayout() {
  return (
    <div className="app-layout">
      {/* Desktop sidebar */}
      <Sidebar />

      {/* Right column: topbar + page */}
      <div className="app-layout__body">
        <TopBar />

        <main
          id="main-content"
          className="app-layout__main"
          tabIndex={-1}
        >
          <div className="app-layout__content animate-fade-in-up">
            <Outlet />
          </div>
        </main>
      </div>

      {/* Mobile bottom nav */}
      <MobileNav />
    </div>
  )
}
