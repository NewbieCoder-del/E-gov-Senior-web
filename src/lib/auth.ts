import { supabase } from '../lib/supabase'
import type { SignUpCredentials, LoginCredentials, AuthResult, AuthUser } from '../types/auth'
import type { User } from '@supabase/supabase-js'

/**
 * Derive display-friendly user object from a Supabase User
 */
export function toAuthUser(user: User): AuthUser {
  const fullName =
    (user.user_metadata?.full_name as string | undefined) ??
    user.email?.split('@')[0] ??
    'User'

  const initials = fullName
    .split(' ')
    .map((w: string) => w[0])
    .join('')
    .toUpperCase()
    .slice(0, 2)

  return {
    id: user.id,
    email: user.email ?? '',
    fullName,
    initials,
    preferredLanguage: user.user_metadata?.preferred_language as string | undefined,
  }
}

/**
 * Sign up a new user with email + password
 */
export async function signUp({
  fullName,
  email,
  password,
}: SignUpCredentials): Promise<AuthResult> {
  const { error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: { full_name: fullName },
    },
  })

  if (error) return { success: false, error: friendlyError(error.message) }
  return { success: true }
}

/**
 * Sign in with email + password
 */
export async function signIn({
  email,
  password,
}: LoginCredentials): Promise<AuthResult> {
  const { error } = await supabase.auth.signInWithPassword({ email, password })
  if (error) return { success: false, error: friendlyError(error.message) }
  return { success: true }
}

/**
 * Sign out the current user
 */
export async function signOut(): Promise<AuthResult> {
  const { error } = await supabase.auth.signOut()
  if (error) return { success: false, error: friendlyError(error.message) }
  return { success: true }
}

/**
 * Map Supabase error messages to user-friendly text
 */
function friendlyError(message: string): string {
  const map: Record<string, string> = {
    'Invalid login credentials': 'Incorrect email or password. Please try again.',
    'Email not confirmed': 'Please verify your email address before signing in.',
    'User already registered': 'An account with this email already exists. Please sign in.',
    'Password should be at least 6 characters': 'Password must be at least 6 characters long.',
    'Unable to validate email address: invalid format': 'Please enter a valid email address.',
  }

  for (const [key, friendly] of Object.entries(map)) {
    if (message.includes(key)) return friendly
  }

  return message || 'An unexpected error occurred. Please try again.'
}

/**
 * Form validation helpers
 */
export const validators = {
  email: (v: string) =>
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim()) ? '' : 'Please enter a valid email address.',

  password: (v: string) =>
    v.length >= 6 ? '' : 'Password must be at least 6 characters.',

  confirmPassword: (v: string, original: string) =>
    v === original ? '' : 'Passwords do not match.',

  fullName: (v: string) =>
    v.trim().length >= 2 ? '' : 'Please enter your full name.',
}
