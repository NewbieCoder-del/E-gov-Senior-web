/**
 * Scheme Matching Engine
 *
 * Pure functions — no API calls, no side effects.
 * Consumes CitizenProfile (from ProfileContext) + SCHEMES database.
 * Returns ranked list of matched schemes with eligibility scores and reasons.
 */

import type { CitizenProfile } from '../types/profile'
import type { Scheme } from '../data/schemes'

export interface MatchedScheme {
  scheme: Scheme
  /** 0–100 eligibility score */
  score: number
  /** Human-readable qualification reasons shown to user */
  reasons: string[]
  /** Fields that partially disqualify (for transparency) */
  caveats: string[]
}

/* ── Helpers ─────────────────────────────────────────────── */

function incomeLabel(income: number): string {
  if (income >= 100000) return `₹${(income / 100000).toFixed(1)}L/year`
  return `₹${income.toLocaleString('en-IN')}/year`
}

/* ── Core Matcher ────────────────────────────────────────── */

/**
 * Score a single scheme against a citizen profile.
 * Each rule is weighted equally. Bonus +10 for exact state match.
 */
function scoreScheme(
  profile: CitizenProfile,
  scheme: Scheme,
): { score: number; reasons: string[]; caveats: string[] } {
  const rules: Array<{
    label: string
    passes: boolean | null // null = rule doesn't apply
    reason: string
    caveat?: string
  }> = []

  const elig = scheme.eligibility

  /* 1. Age */
  if (elig.minAge !== undefined || elig.maxAge !== undefined) {
    if (profile.age === null) {
      rules.push({ label: 'age', passes: null, reason: '', caveat: 'Add your age for better matching' })
    } else {
      const minOk = elig.minAge === undefined || profile.age >= elig.minAge
      const maxOk = elig.maxAge === undefined || profile.age <= elig.maxAge
      const passes = minOk && maxOk
      const ageRange =
        elig.minAge !== undefined && elig.maxAge !== undefined
          ? `age ${elig.minAge}–${elig.maxAge}`
          : elig.minAge !== undefined
            ? `age ${elig.minAge}+`
            : `age up to ${elig.maxAge}`
      rules.push({
        label: 'age',
        passes,
        reason: passes ? `Your age (${profile.age}) falls in required ${ageRange}` : '',
        caveat: passes ? undefined : `Requires ${ageRange}`,
      })
    }
  }

  /* 2. Gender */
  if (elig.genders && elig.genders.length > 0) {
    if (!profile.gender) {
      rules.push({ label: 'gender', passes: null, reason: '', caveat: 'Add your gender for accurate matching' })
    } else {
      const profileGender = profile.gender as 'Male' | 'Female' | 'Other'
      const passes = elig.genders.includes(profileGender)
      rules.push({
        label: 'gender',
        passes,
        reason: passes ? `Open to ${elig.genders.join('/')} — matches your profile` : '',
        caveat: passes ? undefined : `This scheme is for ${elig.genders.join('/')} only`,
      })
    }
  }

  /* 3. State */
  const isNational = elig.targetStates.includes('All')
  if (!isNational) {
    if (!profile.state) {
      rules.push({ label: 'state', passes: null, reason: '', caveat: 'Add your state for state-scheme matching' })
    } else {
      const passes = elig.targetStates.includes(profile.state)
      rules.push({
        label: 'state',
        passes,
        reason: passes ? `Available in ${profile.state}` : '',
        caveat: passes ? undefined : `Available only in: ${elig.targetStates.join(', ')}`,
      })
    }
  }

  /* 4. Occupation */
  if (elig.occupations && elig.occupations.length > 0) {
    if (!profile.occupation) {
      rules.push({ label: 'occupation', passes: null, reason: '', caveat: 'Add your occupation for better matching' })
    } else {
      const passes = elig.occupations.includes(profile.occupation)
      rules.push({
        label: 'occupation',
        passes,
        reason: passes ? `Your occupation (${profile.occupation}) qualifies` : '',
        caveat: passes ? undefined : `Targets: ${elig.occupations.slice(0, 3).join(', ')}`,
      })
    }
  }

  /* 5. Income */
  if (elig.maxIncome !== undefined) {
    if (profile.annual_income === null) {
      rules.push({ label: 'income', passes: null, reason: '', caveat: 'Add your income for income-based schemes' })
    } else {
      const passes = profile.annual_income <= elig.maxIncome
      rules.push({
        label: 'income',
        passes,
        reason: passes
          ? `Your income (${incomeLabel(profile.annual_income)}) is within the limit (${incomeLabel(elig.maxIncome)})`
          : '',
        caveat: passes ? undefined : `Income limit: ${incomeLabel(elig.maxIncome)}`,
      })
    }
  }

  /* 6. Disability */
  if (elig.requiresDisability) {
    const passes = profile.is_disabled
    rules.push({
      label: 'disability',
      passes,
      reason: passes ? 'Available for persons with disability — you qualify' : '',
      caveat: passes ? undefined : 'Requires disability certification',
    })
  }

  /* 7. Senior */
  if (elig.requiresSenior) {
    const isSenior = profile.is_senior || (profile.age !== null && profile.age >= 60)
    rules.push({
      label: 'senior',
      passes: isSenior,
      reason: isSenior ? 'Available to senior citizens — you qualify' : '',
      caveat: isSenior ? undefined : 'Requires age 60+ / senior citizen status',
    })
  }

  /* ── Score calculation ── */
  const applicable = rules.filter((r) => r.passes !== null)
  const passing = applicable.filter((r) => r.passes === true)

  // If no applicable rules (fully generic scheme), give it a high base score
  const baseScore = applicable.length === 0 ? 80 : Math.round((passing.length / applicable.length) * 100)

  // State bonus: exact state match for state schemes
  const stateBonus =
    !isNational && profile.state && elig.targetStates.includes(profile.state) ? 10 : 0

  const score = Math.min(100, baseScore + stateBonus)

  const reasons = rules.filter((r) => r.passes && r.reason).map((r) => r.reason)
  const caveats = rules.filter((r) => r.passes === false && r.caveat).map((r) => r.caveat!)

  // For generic national schemes with no disqualifying rules, add a generic reason
  if (reasons.length === 0 && score >= 70) {
    reasons.push('This scheme is open to all eligible citizens')
  }

  return { score, reasons, caveats }
}

/**
 * Match all schemes against a profile.
 *
 * @param profile  - CitizenProfile from ProfileContext (may be null for new users)
 * @param schemes  - Full SCHEMES array from schemes.ts
 * @param minScore - Minimum score threshold (default: 40 — partial match)
 * @returns        - Matched schemes sorted by score descending
 */
export function matchSchemes(
  profile: CitizenProfile | null,
  schemes: Scheme[],
  minScore = 40,
): MatchedScheme[] {
  if (!profile) return []

  return schemes
    .map((scheme) => {
      const { score, reasons, caveats } = scoreScheme(profile, scheme)
      return { scheme, score, reasons, caveats }
    })
    .filter((m) => m.score >= minScore)
    .sort((a, b) => b.score - a.score)
}

/**
 * Get top N recommended schemes for dashboard widget.
 */
export function getTopRecommendations(
  profile: CitizenProfile | null,
  schemes: Scheme[],
  n = 3,
): MatchedScheme[] {
  return matchSchemes(profile, schemes, 60).slice(0, n)
}

/**
 * Get score colour class for CSS
 */
export function scoreColorClass(score: number): string {
  if (score >= 80) return 'score--high'
  if (score >= 55) return 'score--medium'
  return 'score--low'
}

/**
 * Get human-readable score label
 */
export function scoreLabel(score: number): string {
  if (score >= 90) return 'Excellent match'
  if (score >= 75) return 'Strong match'
  if (score >= 55) return 'Good match'
  return 'Partial match'
}
