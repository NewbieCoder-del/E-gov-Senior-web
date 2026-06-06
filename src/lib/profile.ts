/**
 * Profile Library
 * Handles all Supabase read/write for citizen_profiles.
 * Pattern mirrors src/lib/documents.ts
 */

import { supabase } from './supabase'
import type { CitizenProfile, ProfileSaveResult } from '../types/profile'

const TABLE = 'citizen_profiles'

/**
 * Fetch the citizen profile for the given user.
 * Returns null if no profile exists yet.
 */
export async function fetchProfile(
  userId: string,
): Promise<{ data: CitizenProfile | null; error: string | null }> {
  const { data, error } = await supabase
    .from(TABLE)
    .select('*')
    .eq('user_id', userId)
    .maybeSingle()

  if (error) return { data: null, error: error.message }
  return { data: data as CitizenProfile | null, error: null }
}

/**
 * Create or update the citizen profile.
 * Uses UPSERT on user_id — safe for both first save and edits.
 */
export async function saveProfile(
  userId: string,
  profile: CitizenProfile,
): Promise<ProfileSaveResult> {
  const payload = {
    user_id: userId,
    full_name: profile.full_name?.trim() || null,
    age: profile.age ?? null,
    gender: profile.gender || null,
    state: profile.state || null,
    occupation: profile.occupation || null,
    annual_income: profile.annual_income ?? null,
    is_disabled: profile.is_disabled,
    is_senior: profile.is_senior,
    updated_at: new Date().toISOString(),
  }

  const { data, error } = await supabase
    .from(TABLE)
    .upsert(payload, { onConflict: 'user_id' })
    .select()
    .single()

  if (error) return { success: false, error: error.message }
  return { success: true, data: data as CitizenProfile }
}
