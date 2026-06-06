import {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
  type ReactNode,
} from 'react'
import { supabase } from '../lib/supabase'
import { toAuthUser, signOut as authSignOut } from '../lib/auth'
import type { AuthState, AuthUser } from '../types/auth'
import type { Session } from '@supabase/supabase-js'

/* ── Context shape ──────────────────────────────────────── */
interface AuthContextValue extends AuthState {
  signOut: () => Promise<void>
  refreshUser: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined)

/* ── Provider ───────────────────────────────────────────── */
export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null)
  const [session, setSession] = useState<Session | null>(null)
  const [loading, setLoading] = useState(true)

  /* Map Supabase session → local state */
  const applySession = useCallback((s: Session | null) => {
    setSession(s)
    setUser(s?.user ? toAuthUser(s.user) : null)
  }, [])

  useEffect(() => {
    /* 1. Load existing session on mount */
    supabase.auth.getSession().then(({ data: { session: s } }) => {
      applySession(s)
      setLoading(false)
    })

    /* 2. Subscribe to auth state changes (login, logout, token refresh) */
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (_event, s) => {
        applySession(s)
        setLoading(false)
      },
    )

    return () => subscription.unsubscribe()
  }, [applySession])

  const signOut = useCallback(async () => {
    await authSignOut()
    setUser(null)
    setSession(null)
  }, [])

  const refreshUser = useCallback(async () => {
    const { data: { session: s } } = await supabase.auth.getSession()
    applySession(s)
  }, [applySession])

  return (
    <AuthContext.Provider value={{ user, session, loading, signOut, refreshUser }}>
      {children}
    </AuthContext.Provider>
  )
}

/* ── Hook ───────────────────────────────────────────────── */
export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>')
  return ctx
}
