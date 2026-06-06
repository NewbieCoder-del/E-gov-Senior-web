/**
 * Insurance Database & Matcher
 *
 * Sources (official only):
 *  - jansuraksha.gov.in (PMSBY, PMJJBY)
 *  - pmjay.gov.in (Ayushman Bharat)
 *  - pmfby.gov.in (PM Fasal Bima Yojana)
 *  - State government insurance portals
 *
 * Design: mirrors pensionMatcher.ts & schemesMatcher.ts pattern.
 */

import type { CitizenProfile } from '../types/profile'

/* ── Insurance Types ─────────────────────────────────────── */

export type InsuranceType = 'Life' | 'Accidental' | 'Health' | 'Crop'

export interface InsuranceEligibility {
  minAge?: number
  maxAge?: number
  genders?: ('Male' | 'Female' | 'Other')[]
  targetStates: string[]     // ['All'] = nationwide
  maxIncome?: number
  requiresDisability?: boolean
  requiresSenior?: boolean
  occupations?: string[]     // Specific occupations eligible
}

export interface InsuranceScheme {
  id: string
  name: string
  shortName: string
  authority: string          // Issuing department/ministry
  type: InsuranceType
  description: string
  premium: string            // E.g. "₹20 / year"
  coverageAmount: string     // E.g. "₹2 Lakh"
  eligibility: InsuranceEligibility
  documents: string[]
  applyLink: string
  helpline?: string
}

/* ── Insurance Database ──────────────────────────────────── */

export const INSURANCE: InsuranceScheme[] = [
  /* ── Central Insurance Schemes ───────────────────────── */
  {
    id: 'pmsby',
    name: 'Pradhan Mantri Suraksha Bima Yojana',
    shortName: 'PMSBY',
    authority: 'Ministry of Finance',
    type: 'Accidental',
    description:
      'Accidental death and disability insurance scheme offering coverage of ₹2 lakh at an annual premium of just ₹20.',
    premium: '₹20 / year',
    coverageAmount: '₹2 Lakh (Accidental Death/Total Disability)',
    eligibility: {
      minAge: 18,
      maxAge: 70,
      targetStates: ['All'],
    },
    documents: [
      'Aadhaar card',
      'Bank account details (for auto-debit)',
      'Mobile number linked with bank',
      'Nominee details',
    ],
    applyLink: 'https://jansuraksha.gov.in',
    helpline: '1800-180-1111',
  },
  {
    id: 'pmjjby',
    name: 'Pradhan Mantri Jeevan Jyoti Bima Yojana',
    shortName: 'PMJJBY',
    authority: 'Ministry of Finance',
    type: 'Life',
    description:
      'Life insurance scheme offering coverage of ₹2 lakh for death due to any reason at an annual premium of ₹436.',
    premium: '₹436 / year',
    coverageAmount: '₹2 Lakh (Life Cover for death due to any cause)',
    eligibility: {
      minAge: 18,
      maxAge: 50,
      targetStates: ['All'],
    },
    documents: [
      'Aadhaar card',
      'Bank passbook/account details (for auto-debit)',
      'Consent form for auto-debit',
      'Nominee details',
    ],
    applyLink: 'https://jansuraksha.gov.in',
    helpline: '1800-180-1111',
  },
  {
    id: 'pmjay',
    name: 'Ayushman Bharat - Pradhan Mantri Jan Arogya Yojana',
    shortName: 'PM-JAY',
    authority: 'National Health Authority (NHA)',
    type: 'Health',
    description:
      'Provides cashless health insurance cover up to ₹5 lakh per family per year for secondary and tertiary care hospitalization to BPL households.',
    premium: 'Free / Fully funded by Govt',
    coverageAmount: '₹5 Lakh per family per year',
    eligibility: {
      targetStates: ['All'],
      maxIncome: 120000,
    },
    documents: [
      'Aadhaar card / Voter card',
      'Ration card / PM-JAY letter containing family ID',
      'Income certificate',
    ],
    applyLink: 'https://pmjay.gov.in',
    helpline: '14555',
  },
  {
    id: 'pmfby',
    name: 'Pradhan Mantri Fasal Bima Yojana',
    shortName: 'PMFBY',
    authority: 'Ministry of Agriculture & Farmers Welfare',
    type: 'Crop',
    description:
      'Yield-based crop insurance scheme that protects farmers against crop loss/damage due to natural calamities, pests, and diseases.',
    premium: '1.5% - 2% for Food crops, 5% for Horticultural crops',
    coverageAmount: 'Varies by crop, district, and land area',
    eligibility: {
      targetStates: ['All'],
      occupations: ['Farmer'],
    },
    documents: [
      'Land records (Patta / Khata Number)',
      'Sowing certificate (signed by Patwari/Agricultural Officer)',
      'Bank passbook photocopy',
      'Aadhaar card',
    ],
    applyLink: 'https://pmfby.gov.in',
    helpline: '1800-180-1551',
  },
  {
    id: 'aaby',
    name: 'Aam Aadmi Bima Yojana',
    shortName: 'AABY',
    authority: 'Life Insurance Corporation of India (LIC)',
    type: 'Life',
    description:
      'Social security group insurance scheme for rural landless households and unorganized sector workers.',
    premium: '₹200 / year (50% shared by Central/State government)',
    coverageAmount: '₹30,000 (Natural Death) / ₹75,000 (Accidental Death)',
    eligibility: {
      minAge: 18,
      maxAge: 59,
      targetStates: ['All'],
      occupations: ['Daily Wage Worker', 'Farmer', 'Self-Employed / Business', 'Unemployed'],
    },
    documents: [
      'Aadhaar card / Identity card',
      'Ration card / Proof of rural landless status',
      'Age proof document',
    ],
    applyLink: 'https://licindia.in',
    helpline: '022-68276827',
  },

  /* ── State Health/Accidental Insurance Schemes ─────────── */
  {
    id: 'rj-chiranjeevi',
    name: 'Mukhyamantri Chiranjeevi Swasthya Bima Yojana',
    shortName: 'Chiranjeevi Swasthya',
    authority: 'Government of Rajasthan (Health)',
    type: 'Health',
    description:
      'Universal health insurance scheme for Rajasthan residents providing cashless medical coverage in private and public empanelled hospitals.',
    premium: 'Free for BPL/NFSA; ₹850 / year for others',
    coverageAmount: '₹25 Lakh per family per year',
    eligibility: {
      targetStates: ['Rajasthan'],
    },
    documents: [
      'Jan Aadhaar Card / Bhamashah Card',
      'Aadhaar card',
      'Ration card',
    ],
    applyLink: 'https://chiranjeevi.rajasthan.gov.in',
    helpline: '181',
  },
  {
    id: 'mh-mjpjay',
    name: 'Mahatma Jyotiba Phule Jan Arogya Yojana',
    shortName: 'MJPJAY Maharashtra',
    authority: 'Government of Maharashtra (State Health Society)',
    type: 'Health',
    description:
      'Cashless medical insurance scheme providing surgical and medical therapies to identified families holding yellow/orange ration cards.',
    premium: 'Free / Fully funded by State',
    coverageAmount: '₹5 Lakh per family per year',
    eligibility: {
      targetStates: ['Maharashtra'],
      maxIncome: 200000,
    },
    documents: [
      'Yellow/Orange Ration Card',
      'Aadhaar card / Driving License / Voter Card',
      'Income Certificate',
    ],
    applyLink: 'https://www.jeevandayee.gov.in',
    helpline: '155356',
  },
  {
    id: 'up-mjay',
    name: 'Uttar Pradesh Mukhyamantri Jan Arogya Yojana',
    shortName: 'UP Jan Arogya',
    authority: 'Government of Uttar Pradesh (Health)',
    type: 'Health',
    description:
      'UP state government insurance scheme extending PM-JAY benefits to left-out eligible families in the state.',
    premium: 'Free / Fully funded by State',
    coverageAmount: '₹5 Lakh per family per year',
    eligibility: {
      targetStates: ['Uttar Pradesh'],
      maxIncome: 100000,
    },
    documents: [
      'Ration Card / Family ID',
      'Aadhaar card',
      'Income Certificate',
    ],
    applyLink: 'https://sspy-up.gov.in',
    helpline: '1800-180-5145',
  },
  {
    id: 'ka-ark',
    name: 'Ayushman Bharat - Arogya Karnataka',
    shortName: 'Arogya Karnataka',
    authority: 'Government of Karnataka (Suvarna Arogya Suraksha Trust)',
    type: 'Health',
    description:
      'Integrated health insurance scheme providing primary, secondary, and tertiary care to co-beneficiaries in Karnataka.',
    premium: 'Free for eligible BPL; 30% co-payment for APL families',
    coverageAmount: '₹5 Lakh per family per year (for BPL)',
    eligibility: {
      targetStates: ['Karnataka'],
    },
    documents: [
      'Aadhaar card',
      'Ration card (BPL/APL card)',
      'ArK ID / Card (if issued)',
    ],
    applyLink: 'https://arogya.karnataka.gov.in',
    helpline: '104',
  },
  {
    id: 'tn-cmchis',
    name: "Chief Minister's Comprehensive Health Insurance Scheme",
    shortName: 'TN CMCHIS',
    authority: 'Government of Tamil Nadu (United India Insurance)',
    type: 'Health',
    description:
      'Comprehensive health insurance scheme to provide quality medical care to eligible families in Tamil Nadu with low annual income.',
    premium: 'Free / Fully funded by State',
    coverageAmount: '₹5 Lakh per family per year',
    eligibility: {
      targetStates: ['Tamil Nadu'],
      maxIncome: 120000,
    },
    documents: [
      'Smart Ration Card / Family Card',
      'Income Certificate from VAO',
      'Aadhaar card',
    ],
    applyLink: 'https://www.cmchistn.com',
    helpline: '1800-425-3993',
  },
  {
    id: 'wb-swasthya-sathy',
    name: 'Swasthya Sathy Health Scheme',
    shortName: 'Swasthya Sathy',
    authority: 'Government of West Bengal (Health & Family Welfare)',
    type: 'Health',
    description:
      'Cashless basic and tertiary healthcare scheme for the entire population of West Bengal, with cards issued in the name of the female head of the family.',
    premium: 'Free / Fully funded by State',
    coverageAmount: '₹5 Lakh per family per year',
    eligibility: {
      targetStates: ['West Bengal'],
    },
    documents: [
      'Aadhaar card',
      'Ration card / Khadya Sathy Card',
      'Mobile number linked to Aadhaar',
    ],
    applyLink: 'https://swasthyasathi.gov.in',
    helpline: '1800-345-5384',
  },
  {
    id: 'kl-kasp',
    name: 'Karunya Arogya Suraksha Padhathi',
    shortName: 'Karunya KASP',
    authority: 'Government of Kerala (State Health Agency)',
    type: 'Health',
    description:
      'Integrated health insurance scheme in Kerala aligning PM-JAY and state healthcare funds for comprehensive cashless coverage.',
    premium: 'Free / Fully funded by State',
    coverageAmount: '₹5 Lakh per family per year',
    eligibility: {
      targetStates: ['Kerala'],
    },
    documents: [
      'Ration Card / KASP ID card',
      'Aadhaar card',
      'Resident proof certificate',
    ],
    applyLink: 'https://sha.kerala.gov.in/kasp',
    helpline: '1056',
  },
  {
    id: 'gj-ma',
    name: 'Mukhyamantri Amrutam Yojana',
    shortName: 'MA Gujarat',
    authority: 'Government of Gujarat (Health & Family Welfare)',
    type: 'Health',
    description:
      'Tertiary care medical insurance scheme for lower-income families in Gujarat, covering catastrophic illness surgeries.',
    premium: 'Free / Fully funded by State',
    coverageAmount: '₹5 Lakh per family per year',
    eligibility: {
      targetStates: ['Gujarat'],
      maxIncome: 400000,
    },
    documents: [
      'Income Certificate (Tehsildar signed)',
      'Aadhaar card',
      'Ration Card / BPL certificate',
    ],
    applyLink: 'https://magujarat.com',
    helpline: '1800-233-1022',
  },
  {
    id: 'ap-aarogyasri',
    name: 'Dr. YSR Aarogyasri Health Insurance Scheme',
    shortName: 'Dr. YSR Aarogyasri',
    authority: 'Government of Andhra Pradesh (Aarogyasri Health Care Trust)',
    type: 'Health',
    description:
      'Cashless healthcare system designed to assist poor and lower-middle-class families in Andhra Pradesh for critical medical treatments.',
    premium: 'Free / Fully funded by State',
    coverageAmount: '₹5 Lakh per family per year',
    eligibility: {
      targetStates: ['Andhra Pradesh'],
      maxIncome: 500000,
    },
    documents: [
      'Aarogyasri Card / Rice Card',
      'Aadhaar card',
      'Income Certificate',
    ],
    applyLink: 'https://www.ysraarogyasri.ap.gov.in',
    helpline: '104',
  },
  {
    id: 'ts-aarogyasri',
    name: 'Aarogyasri Health Scheme Telangana',
    shortName: 'TS Aarogyasri',
    authority: 'Government of Telangana (Aarogyasri Health Care Trust)',
    type: 'Health',
    description:
      'Telangana state health insurance providing free medical treatment up to cap limits in corporate empanelled hospitals.',
    premium: 'Free / Fully funded by State',
    coverageAmount: '₹5 Lakh per family per year',
    eligibility: {
      targetStates: ['Telangana'],
      maxIncome: 500000,
    },
    documents: [
      'Aadhaar card',
      'Ration Card (FSC Card)',
      'Income Certificate',
    ],
    applyLink: 'https://aarogyasri.telangana.gov.in',
    helpline: '104',
  },
]

/* ── Insurance Matcher ───────────────────────────────────── */

export interface MatchedInsurance {
  insurance: InsuranceScheme
  /** 0–100 eligibility score */
  score: number
  /** Human-readable qualification reasons */
  reasons: string[]
  /** Conditions that may disqualify */
  caveats: string[]
  /** Is this insurance fully eligible (score ≥ 75) */
  isEligible: boolean
}

export const INSURANCE_TYPE_META: Record<
  InsuranceType,
  { emoji: string; label: string; color: string }
> = {
  Life: { emoji: '🕊️', label: 'Life Insurance', color: 'badge--blue' },
  Accidental: { emoji: '🛡️', label: 'Accidental Insurance', color: 'badge--indigo' },
  Health: { emoji: '🏥', label: 'Health Insurance', color: 'badge--teal' },
  Crop: { emoji: '🌾', label: 'Crop Insurance', color: 'badge--green' },
}

function incomeLabel(income: number): string {
  if (income >= 100000) return `₹${(income / 100000).toFixed(1)}L/year`
  return `₹${income.toLocaleString('en-IN')}/year`
}

function scoreInsuranceScheme(
  profile: CitizenProfile,
  insurance: InsuranceScheme,
): { score: number; reasons: string[]; caveats: string[] } {
  const rules: Array<{
    label: string
    passes: boolean | null
    reason: string
    caveat?: string
  }> = []

  const e = insurance.eligibility

  /* 1. Age */
  if (e.minAge !== undefined || e.maxAge !== undefined) {
    if (profile.age === null) {
      rules.push({
        label: 'age',
        passes: null,
        reason: '',
        caveat: 'Add your age to check age eligibility',
      })
    } else {
      const minOk = e.minAge === undefined || profile.age >= e.minAge
      const maxOk = e.maxAge === undefined || profile.age <= e.maxAge
      const passes = minOk && maxOk
      const range =
        e.minAge !== undefined && e.maxAge !== undefined
          ? `age ${e.minAge}–${e.maxAge}`
          : e.minAge !== undefined
            ? `age ${e.minAge}+`
            : `age up to ${e.maxAge}`
      rules.push({
        label: 'age',
        passes,
        reason: passes ? `Your age (${profile.age}) meets the requirement (${range})` : '',
        caveat: passes ? undefined : `Requires ${range}`,
      })
    }
  }

  /* 2. Gender */
  if (e.genders && e.genders.length > 0) {
    if (!profile.gender) {
      rules.push({
        label: 'gender',
        passes: null,
        reason: '',
        caveat: 'Add your gender for accurate matching',
      })
    } else {
      const passes = e.genders.includes(profile.gender as 'Male' | 'Female' | 'Other')
      rules.push({
        label: 'gender',
        passes,
        reason: passes ? `Available to ${e.genders.join('/')} — matches your profile` : '',
        caveat: passes ? undefined : `Available to ${e.genders.join('/')} only`,
      })
    }
  }

  /* 3. State */
  const isNational = e.targetStates.includes('All')
  if (!isNational) {
    if (!profile.state) {
      rules.push({
        label: 'state',
        passes: null,
        reason: '',
        caveat: 'Add your state to check state eligibility',
      })
    } else {
      const passes = e.targetStates.includes(profile.state)
      rules.push({
        label: 'state',
        passes,
        reason: passes ? `Available in ${profile.state}` : '',
        caveat: passes ? undefined : `Available in ${e.targetStates.join(', ')} only`,
      })
    }
  }

  /* 4. Income */
  if (e.maxIncome !== undefined) {
    if (profile.annual_income === null) {
      rules.push({
        label: 'income',
        passes: null,
        reason: '',
        caveat: 'Add your income to check income eligibility',
      })
    } else {
      const passes = profile.annual_income <= e.maxIncome
      rules.push({
        label: 'income',
        passes,
        reason: passes
          ? `Your income (${incomeLabel(profile.annual_income)}) is within the limit (${incomeLabel(e.maxIncome)})`
          : '',
        caveat: passes ? undefined : `Income limit: ${incomeLabel(e.maxIncome)}`,
      })
    }
  }

  /* 5. Disability */
  if (e.requiresDisability) {
    const passes = profile.is_disabled
    rules.push({
      label: 'disability',
      passes,
      reason: passes ? 'You have disability status — you qualify for this program' : '',
      caveat: passes ? undefined : 'Requires disability certificate status',
    })
  }

  /* 6. Senior */
  if (e.requiresSenior) {
    const isSenior = profile.is_senior || (profile.age !== null && profile.age >= 60)
    rules.push({
      label: 'senior',
      passes: isSenior,
      reason: isSenior ? 'You qualify as a senior citizen' : '',
      caveat: isSenior ? undefined : 'Requires senior citizen status (age 60+)',
    })
  }

  /* 7. Occupation */
  if (e.occupations && e.occupations.length > 0) {
    if (!profile.occupation) {
      rules.push({
        label: 'occupation',
        passes: null,
        reason: '',
        caveat: 'Add your occupation to verify eligibility',
      })
    } else {
      const passes = e.occupations.includes(profile.occupation)
      rules.push({
        label: 'occupation',
        passes,
        reason: passes ? `Your occupation (${profile.occupation}) is eligible` : '',
        caveat: passes ? undefined : `Targets: ${e.occupations.slice(0, 3).join(', ')}`,
      })
    }
  }

  /* ── Score ── */
  const applicable = rules.filter((r) => r.passes !== null)
  const passing = applicable.filter((r) => r.passes === true)
  const baseScore = applicable.length === 0 ? 80 : Math.round((passing.length / applicable.length) * 100)
  const stateBonus = !isNational && profile.state && e.targetStates.includes(profile.state) ? 10 : 0
  const score = Math.min(100, baseScore + stateBonus)

  const reasons = rules.filter((r) => r.passes === true && r.reason).map((r) => r.reason)
  const caveats = rules.filter((r) => r.passes === false && r.caveat).map((r) => r.caveat!)

  if (reasons.length === 0 && score >= 70) {
    reasons.push('Your profile indicates potential eligibility for this insurance scheme')
  }

  return { score, reasons, caveats }
}

/**
 * Match all insurance schemes against a profile.
 */
export function matchInsurance(
  profile: CitizenProfile | null,
  schemes: InsuranceScheme[] = INSURANCE,
  minScore = 40,
): MatchedInsurance[] {
  if (!profile) return []

  return schemes
    .map((scheme) => {
      const { score, reasons, caveats } = scoreInsuranceScheme(profile, scheme)
      const isEligible = score >= 75
      return { insurance: scheme, score, reasons, caveats, isEligible }
    })
    .filter((m) => m.score >= minScore)
    .sort((a, b) => b.score - a.score)
}

/**
 * Get top N recommended insurance schemes for dashboard widget.
 */
export function getTopInsuranceRecommendations(
  profile: CitizenProfile | null,
  n = 2,
): MatchedInsurance[] {
  return matchInsurance(profile, INSURANCE, 60).slice(0, n)
}
