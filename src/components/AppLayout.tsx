import { Outlet } from 'react-router-dom'
import { Sidebar } from './Sidebar'
import { MobileNav } from './MobileNav'
import { TopBar } from './TopBar'
import { useAccessibility } from '../contexts/AccessibilityContext'
import { Play, Pause, Square, Volume2 } from 'lucide-react'

export function AppLayout() {
  const { seniorMode, highContrast, speechState, speechTitle, pause, resume, stop } = useAccessibility()

  return (
    <div className={`app-layout ${seniorMode ? 'senior-mode' : ''} ${highContrast ? 'high-contrast' : ''}`}>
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

      {/* Global Speech Controller widget */}
      {speechState !== 'idle' && (
        <div 
          className="global-speech-controller animate-fade-in-up" 
          role="region" 
          aria-label="Speech Reader Controls"
          style={{
            position: 'fixed',
            bottom: '80px', // Raised slightly to clear mobile bottom nav on small screens
            left: '50%',
            transform: 'translateX(-50%)',
            backgroundColor: '#1E293B',
            color: '#FFFFFF',
            padding: '0.75rem 1.5rem',
            borderRadius: '50px',
            boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.3), 0 8px 10px -6px rgba(0, 0, 0, 0.3)',
            display: 'flex',
            alignItems: 'center',
            gap: '1rem',
            zIndex: 9999,
            border: '2px solid #7C3AED',
            minWidth: '320px',
            justifyContent: 'space-between'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.9rem', fontWeight: 700 }}>
            <Volume2 size={18} className="animate-pulse" style={{ color: '#A78BFA' }} />
            <span style={{ maxWidth: '160px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {speechTitle || 'Reading Aloud…'}
            </span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            {speechState === 'playing' ? (
              <button
                type="button"
                onClick={pause}
                style={{
                  color: '#FFFFFF',
                  background: 'none',
                  border: 'none',
                  cursor: 'pointer',
                  padding: '0.25rem',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  minWidth: '36px',
                  minHeight: '36px'
                }}
                aria-label="Pause Reading"
                className="speech-btn"
              >
                <Pause size={18} />
              </button>
            ) : (
              <button
                type="button"
                onClick={resume}
                style={{
                  color: '#FFFFFF',
                  background: 'none',
                  border: 'none',
                  cursor: 'pointer',
                  padding: '0.25rem',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  minWidth: '36px',
                  minHeight: '36px'
                }}
                aria-label="Resume Reading"
                className="speech-btn"
              >
                <Play size={18} />
              </button>
            )}
            <button
              type="button"
              onClick={stop}
              style={{
                color: '#EF4444',
                background: 'none',
                border: 'none',
                cursor: 'pointer',
                padding: '0.25rem',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                minWidth: '36px',
                minHeight: '36px'
              }}
              aria-label="Stop Reading"
              className="speech-btn"
            >
              <Square size={16} fill="#EF4444" />
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
