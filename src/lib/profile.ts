/**
 * Profile Library
 * Handles all Supabase read/write for citizen_profiles.
 * Pattern mirrors src/lib/documents.ts
 */

import { supabase } from './supabase'
import type { CitizenProfile, ProfileSaveResult } from '../types/profile'
import { encryptData, decryptData } from './crypto'

const TABLE = 'citizen_profiles'

async function encryptProfile(profile: CitizenProfile, userId: string): Promise<CitizenProfile> {
  return {
    ...profile,
    full_name: profile.full_name ? await encryptData(profile.full_name, userId) : null,
    gender: profile.gender ? await encryptData(profile.gender, userId) : null,
    state: profile.state ? await encryptData(profile.state, userId) : null,
    occupation: profile.occupation ? await encryptData(profile.occupation, userId) : null,
  }
}

async function decryptProfile(profile: CitizenProfile, userId: string): Promise<CitizenProfile> {
  return {
    ...profile,
    full_name: profile.full_name ? await decryptData(profile.full_name, userId) : null,
    gender: profile.gender ? await decryptData(profile.gender, userId) : null,
    state: profile.state ? await decryptData(profile.state, userId) : null,
    occupation: profile.occupation ? await decryptData(profile.occupation, userId) : null,
  }
}

/**
 * Fetch the citizen profile for the given user.
 * Returns null if no profile exists yet. Supports local fallback.
 */
export async function fetchProfile(
  userId: string,
): Promise<{ data: CitizenProfile | null; error: string | null }> {
  try {
    const { data, error } = await supabase
      .from(TABLE)
      .select('*')
      .eq('user_id', userId)
      .maybeSingle()

    if (error) {
      console.warn(`Supabase fetchProfile error (${error.message}), checking localStorage fallback.`);
      const localData = localStorage.getItem(`egov_profile_${userId}`)
      if (localData) {
        try {
          const decrypted = await decryptProfile(JSON.parse(localData) as CitizenProfile, userId)
          return { data: decrypted, error: null }
        } catch (parseErr) {
          console.error('Failed to parse profile from localStorage', parseErr)
        }
      }
      return { data: null, error: null }
    }
    if (data) {
      const decrypted = await decryptProfile(data as CitizenProfile, userId)
      return { data: decrypted, error: null }
    }
    return { data: null, error: null }
  } catch (err) {
    console.error('fetchProfile exception:', err)
    const localData = localStorage.getItem(`egov_profile_${userId}`)
    if (localData) {
      try {
        const decrypted = await decryptProfile(JSON.parse(localData) as CitizenProfile, userId)
        return { data: decrypted, error: null }
      } catch (parseErr) {
        // ignore
      }
    }
    return { data: null, error: null }
  }
}

/**
 * Create or update the citizen profile.
 * Uses UPSERT on user_id — safe for both first save and edits. Supports local fallback.
 */
export async function saveProfile(
  userId: string,
  profile: CitizenProfile,
): Promise<ProfileSaveResult> {
  const encrypted = await encryptProfile(profile, userId)
  const payload = {
    user_id: userId,
    full_name: encrypted.full_name?.trim() || null,
    age: profile.age ?? null,
    gender: encrypted.gender || null,
    state: encrypted.state || null,
    occupation: encrypted.occupation || null,
    annual_income: profile.annual_income ?? null,
    is_disabled: profile.is_disabled,
    is_senior: profile.is_senior,
    updated_at: new Date().toISOString(),
  }

  try {
    const { data, error } = await supabase
      .from(TABLE)
      .upsert(payload, { onConflict: 'user_id' })
      .select()
      .single()

    if (error) {
      console.warn(`Supabase saveProfile error (${error.message}), falling back to localStorage.`);
      localStorage.setItem(`egov_profile_${userId}`, JSON.stringify(payload))
      const decrypted = await decryptProfile(payload as CitizenProfile, userId)
      return { success: true, data: decrypted }
    }
    localStorage.setItem(`egov_profile_${userId}`, JSON.stringify(data))
    const decrypted = await decryptProfile(data as CitizenProfile, userId)
    return { success: true, data: decrypted }
  } catch (err) {
    console.error('saveProfile exception:', err)
    localStorage.setItem(`egov_profile_${userId}`, JSON.stringify(payload))
    const decrypted = await decryptProfile(payload as CitizenProfile, userId)
    return { success: true, data: decrypted }
  }
}
