import {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
  type ReactNode,
} from 'react'
import { useAuth } from './AuthContext'
import { fetchProfile, saveProfile as saveProfileLib } from '../lib/profile'
import { computeCompletion } from '../types/profile'
import type { CitizenProfile, ProfileCompletion, ProfileSaveResult } from '../types/profile'
import type { ProfileSuggestion } from '../types/suggestions'

/* ── Context shape ──────────────────────────────────────── */
interface ProfileContextValue {
  profile: CitizenProfile | null
  loading: boolean
  error: string | null
  completion: ProfileCompletion
  saveProfile: (data: CitizenProfile) => Promise<ProfileSaveResult>
  refresh: () => Promise<void>
  suggestions: ProfileSuggestion | null
  setSuggestions: (s: ProfileSuggestion | null) => void
}

const ProfileContext = createContext<ProfileContextValue | undefined>(undefined)

/* ── Provider ───────────────────────────────────────────── */
export function ProfileProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth()
  const [profile, setProfile] = useState<CitizenProfile | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [suggestions, setSuggestions] = useState<ProfileSuggestion | null>(null)

  const load = useCallback(async () => {
    if (!user?.id) {
      setProfile(null)
      setError(null)
      return
    }
    setLoading(true)
    setError(null)
    const { data, error: fetchError } = await fetchProfile(user.id)
    if (fetchError) {
      setError(fetchError)
      setProfile(null)
    } else {
      setProfile(data)
      setError(null)
    }
    setLoading(false)
  }, [user?.id])

  /* Auto-load whenever authenticated user changes */
  useEffect(() => {
    load()
  }, [load])

  const saveProfile = useCallback(
    async (data: CitizenProfile): Promise<ProfileSaveResult> => {
      if (!user?.id) return { success: false, error: 'Not authenticated' }
      setError(null)
      const result = await saveProfileLib(user.id, data)
      if (result.success && result.data) {
        setProfile(result.data)
      } else if (!result.success && result.error) {
        setError(result.error)
      }
      return result
    },
    [user?.id],
  )

  const refresh = useCallback(async () => {
    await load()
  }, [load])

  const completion = computeCompletion(profile)

  return (
    <ProfileContext.Provider
      value={{
        profile,
        loading,
        error,
        completion,
        saveProfile,
        refresh,
        suggestions,
        setSuggestions,
      }}
    >
      {children}
    </ProfileContext.Provider>
  )
}

/* ── Hook ───────────────────────────────────────────────── */
export function useProfile(): ProfileContextValue {
  const ctx = useContext(ProfileContext)
  if (!ctx) throw new Error('useProfile must be used inside <ProfileProvider>')
  return ctx
}
