import type { User, Session, AuthError } from '@supabase/supabase-js'

export interface AuthUser {
  id: string
  email: string
  fullName: string
  initials: string
  preferredLanguage?: string
}

export interface AuthState {
  user: AuthUser | null
  session: Session | null
  loading: boolean
}

export interface SignUpCredentials {
  fullName: string
  email: string
  password: string
}

export interface LoginCredentials {
  email: string
  password: string
}

export interface AuthResult {
  success: boolean
  error?: string
}

export type { User, Session, AuthError }
