/**
 * Citizen Profile Types
 * Central profile used by all future modules (Scheme Finder, Pension Analyzer, etc.)
 */

export interface CitizenProfile {
  id?: string
  user_id?: string
  full_name: string | null
  age: number | null
  gender: string | null
  state: string | null
  occupation: string | null
  annual_income: number | null
  is_disabled: boolean
  is_senior: boolean
  created_at?: string
  updated_at?: string
}

export interface ProfileSaveResult {
  success: boolean
  error?: string
  data?: CitizenProfile
}

export interface ProfileCompletion {
  percent: number
  filledFields: number
  totalFields: number
  missingLabels: string[]
}

/* ── Constants ──────────────────────────────────────────── */

export const INDIAN_STATES: string[] = [
  'Andhra Pradesh',
  'Arunachal Pradesh',
  'Assam',
  'Bihar',
  'Chhattisgarh',
  'Goa',
  'Gujarat',
  'Haryana',
  'Himachal Pradesh',
  'Jharkhand',
  'Karnataka',
  'Kerala',
  'Madhya Pradesh',
  'Maharashtra',
  'Manipur',
  'Meghalaya',
  'Mizoram',
  'Nagaland',
  'Odisha',
  'Punjab',
  'Rajasthan',
  'Sikkim',
  'Tamil Nadu',
  'Telangana',
  'Tripura',
  'Uttar Pradesh',
  'Uttarakhand',
  'West Bengal',
  // Union Territories
  'Andaman and Nicobar Islands',
  'Chandigarh',
  'Dadra and Nagar Haveli and Daman and Diu',
  'Delhi',
  'Jammu and Kashmir',
  'Ladakh',
  'Lakshadweep',
  'Puducherry',
]

export const GENDER_OPTIONS = [
  'Male',
  'Female',
  'Other',
  'Prefer not to say',
] as const

export const OCCUPATION_OPTIONS = [
  'Farmer',
  'Government Employee',
  'Private Sector Employee',
  'Self-Employed / Business',
  'Daily Wage Worker',
  'Homemaker',
  'Student',
  'Retired',
  'Unemployed',
  'Other',
] as const

/* ── Profile field metadata (for completion calculation) ── */

type FieldCheck = {
  label: string
  isFilled: (p: CitizenProfile) => boolean
}

const PROFILE_FIELDS: FieldCheck[] = [
  { label: 'Full Name',      isFilled: (p) => !!p.full_name?.trim() },
  { label: 'Age',            isFilled: (p) => p.age !== null && p.age > 0 },
  { label: 'State',          isFilled: (p) => !!p.state },
  { label: 'Gender',         isFilled: (p) => !!p.gender },
  { label: 'Occupation',     isFilled: (p) => !!p.occupation },
  { label: 'Annual Income',  isFilled: (p) => p.annual_income !== null && p.annual_income >= 0 },
  { label: 'Disability Status', isFilled: () => true }, // boolean — always "filled"
  { label: 'Senior Status',     isFilled: () => true }, // boolean — always "filled"
]

/**
 * Compute how complete a citizen profile is.
 * Boolean fields (is_disabled, is_senior) are always considered filled.
 */
export function computeCompletion(profile: CitizenProfile | null): ProfileCompletion {
  if (!profile) {
    return {
      percent: 0,
      filledFields: 0,
      totalFields: PROFILE_FIELDS.length,
      missingLabels: PROFILE_FIELDS.slice(0, 3).map((f) => f.label),
    }
  }

  const filled = PROFILE_FIELDS.filter((f) => f.isFilled(profile))
  const missing = PROFILE_FIELDS.filter((f) => !f.isFilled(profile))

  return {
    percent: Math.round((filled.length / PROFILE_FIELDS.length) * 100),
    filledFields: filled.length,
    totalFields: PROFILE_FIELDS.length,
    missingLabels: missing.slice(0, 3).map((f) => f.label),
  }
}

/** Empty profile template for new users */
export const EMPTY_PROFILE: CitizenProfile = {
  full_name: null,
  age: null,
  gender: null,
  state: null,
  occupation: null,
  annual_income: null,
  is_disabled: false,
  is_senior: false,
}
