import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { Shield } from 'lucide-react'

export function ProtectedRoute() {
  const { user, loading } = useAuth()
  const location = useLocation()

  /* Show a full-screen spinner while the session is resolving */
  if (loading) {
    return (
      <div className="auth-loading" role="status" aria-label="Loading your session">
        <div className="auth-loading__spinner" aria-hidden="true" />
        <div className="auth-loading__brand">
          <div className="auth-loading__icon" aria-hidden="true">
            <Shield size={28} strokeWidth={1.8} />
          </div>
          <span>E-Gov Portal</span>
        </div>
        <p className="auth-loading__text">Loading your session…</p>
      </div>
    )
  }

  /* Redirect unauthenticated users to login, preserving the intended path */
  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />
  }

  return <Outlet />
}
