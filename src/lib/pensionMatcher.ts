/**
 * Pension Database & Matcher
 *
 * Sources (official only):
 *  - nsap.nic.in          (IGNOAPS, IGNWPS, IGNDPS)
 *  - india.gov.in/pension
 *  - socialjustice.gov.in
 *  - State NIC portals     (state-level pensions)
 *
 * Design: mirrors schemesMatcher.ts patterns — pure functions, no API calls.
 * Last verified: June 2025
 */

import type { CitizenProfile } from '../types/profile'

/* ── Pension Types ──────────────────────────────────────── */

export type PensionType =
  | 'Old Age'
  | 'Widow'
  | 'Disability'
  | 'State Old Age'
  | 'State Widow'
  | 'State Disability'

export interface PensionEligibility {
  minAge?: number
  maxAge?: number
  genders?: ('Male' | 'Female' | 'Other')[]
  targetStates: string[]     // ['All'] = nationwide
  maxIncome?: number
  requiresDisability?: boolean
  requiresWidow?: boolean    // true = female only + implicit widow check
  requiresSenior?: boolean
}

export interface PensionScheme {
  id: string
  name: string
  shortName: string
  authority: string          // issuing department/ministry
  type: PensionType
  description: string
  monthlyAmount: string      // e.g. "₹200–₹500" or "₹500"
  estimatedAnnual: string
  eligibility: PensionEligibility
  documents: string[]
  applyLink: string
  helpline?: string
}

/* ── Pension Database ────────────────────────────────────── */

export const PENSIONS: PensionScheme[] = [
  /* ── Central NSAP pensions ─────────────────────────── */
  {
    id: 'ignoaps',
    name: 'Indira Gandhi National Old Age Pension Scheme',
    shortName: 'IGNOAPS',
    authority: 'Ministry of Rural Development (NSAP)',
    type: 'Old Age',
    description:
      'Provides monthly pension to destitute elderly persons aged 60+ from Below Poverty Line households. Central share plus state top-up.',
    monthlyAmount: '₹200 (age 60–79) / ₹500 (age 80+)',
    estimatedAnnual: '₹2,400 – ₹6,000 (Central) + State top-up',
    eligibility: {
      minAge: 60,
      targetStates: ['All'],
      maxIncome: 100000,
      requiresSenior: true,
    },
    documents: [
      'Age proof (Aadhaar / Birth Certificate / School Certificate)',
      'BPL card / Ration card',
      'Bank passbook (for DBT)',
      'Residence proof',
      'Passport-size photograph',
    ],
    applyLink: 'https://nsap.nic.in',
    helpline: '1800-111-555',
  },
  {
    id: 'ignwps',
    name: 'Indira Gandhi National Widow Pension Scheme',
    shortName: 'IGNWPS',
    authority: 'Ministry of Rural Development (NSAP)',
    type: 'Widow',
    description:
      'Provides monthly pension to widows aged 40–79 belonging to BPL households to support their livelihood.',
    monthlyAmount: '₹300/month',
    estimatedAnnual: '₹3,600/year (Central) + State top-up',
    eligibility: {
      minAge: 40,
      maxAge: 79,
      genders: ['Female'],
      targetStates: ['All'],
      maxIncome: 100000,
      requiresWidow: true,
    },
    documents: [
      "Husband's death certificate",
      'Age proof (Aadhaar / Birth Certificate)',
      'BPL card / Ration card',
      'Bank passbook (for DBT)',
      'Residence proof',
      'Passport-size photograph',
    ],
    applyLink: 'https://nsap.nic.in',
    helpline: '1800-111-555',
  },
  {
    id: 'igndps',
    name: 'Indira Gandhi National Disability Pension Scheme',
    shortName: 'IGNDPS',
    authority: 'Ministry of Rural Development (NSAP)',
    type: 'Disability',
    description:
      'Provides monthly pension to disabled persons aged 18–79 belonging to BPL households with 80%+ disability.',
    monthlyAmount: '₹300/month',
    estimatedAnnual: '₹3,600/year (Central) + State top-up',
    eligibility: {
      minAge: 18,
      maxAge: 79,
      targetStates: ['All'],
      maxIncome: 100000,
      requiresDisability: true,
    },
    documents: [
      'Disability certificate (80%+ from authorised medical board)',
      'Age proof (Aadhaar / Birth Certificate)',
      'BPL card / Ration card',
      'Bank passbook (for DBT)',
      'Residence proof',
      'Passport-size photograph',
    ],
    applyLink: 'https://nsap.nic.in',
    helpline: '1800-111-555',
  },
  {
    id: 'nfbs',
    name: 'National Family Benefit Scheme',
    shortName: 'NFBS',
    authority: 'Ministry of Rural Development (NSAP)',
    type: 'Widow',
    description:
      'One-time lump-sum assistance of ₹20,000 to BPL households on the death of the primary breadwinner aged 18–60.',
    monthlyAmount: 'One-time ₹20,000',
    estimatedAnnual: 'One-time payment',
    eligibility: {
      minAge: 18,
      maxAge: 60,
      targetStates: ['All'],
      maxIncome: 100000,
    },
    documents: [
      "Deceased member's death certificate",
      'Age proof of deceased',
      'BPL card',
      'Bank passbook of claimant',
      'Relationship proof',
    ],
    applyLink: 'https://nsap.nic.in',
    helpline: '1800-111-555',
  },

  /* ── State Old Age Pensions ──────────────────────────── */
  {
    id: 'up-oap',
    name: 'Uttar Pradesh Old Age Pension (Vridhavastha Pension)',
    shortName: 'UP Vridhavastha',
    authority: 'Government of Uttar Pradesh (Social Welfare)',
    type: 'State Old Age',
    description:
      "UP state old age pension providing ₹1,000/month to senior citizens aged 60+ from BPL families.",
    monthlyAmount: '₹1,000/month',
    estimatedAnnual: '₹12,000/year',
    eligibility: {
      minAge: 60,
      targetStates: ['Uttar Pradesh'],
      maxIncome: 46080,
      requiresSenior: true,
    },
    documents: [
      'Age proof (Aadhaar)',
      'Residence proof (voter ID / ration card)',
      'Income certificate',
      'Bank passbook',
      'Passport-size photograph',
    ],
    applyLink: 'https://sspy-up.gov.in/HindiPages/oldagepension_h.aspx',
    helpline: '18004190001',
  },
  {
    id: 'up-widow',
    name: 'Uttar Pradesh Widow Pension (Nirashrit Mahila Pension)',
    shortName: 'UP Widow Pension',
    authority: 'Government of Uttar Pradesh (Social Welfare)',
    type: 'State Widow',
    description:
      'UP state widow pension scheme providing ₹1,000/month to destitute widows aged 18+.',
    monthlyAmount: '₹1,000/month',
    estimatedAnnual: '₹12,000/year',
    eligibility: {
      minAge: 18,
      genders: ['Female'],
      targetStates: ['Uttar Pradesh'],
      maxIncome: 200000,
      requiresWidow: true,
    },
    documents: [
      "Husband's death certificate",
      'Age proof (Aadhaar)',
      'Residence proof',
      'Bank passbook',
      'Income certificate',
    ],
    applyLink: 'https://sspy-up.gov.in/HindiPages/widow_h.aspx',
    helpline: '18004190001',
  },
  {
    id: 'up-disability',
    name: 'Uttar Pradesh Disability Pension (Divyangjan Pension)',
    shortName: 'UP Divyangjan',
    authority: 'Government of Uttar Pradesh (Social Welfare)',
    type: 'State Disability',
    description:
      'Monthly pension for persons with disability in Uttar Pradesh.',
    monthlyAmount: '₹1,000/month',
    estimatedAnnual: '₹12,000/year',
    eligibility: {
      minAge: 18,
      targetStates: ['Uttar Pradesh'],
      maxIncome: 200000,
      requiresDisability: true,
    },
    documents: [
      'Disability certificate (40%+ from CMHO)',
      'Age proof (Aadhaar)',
      'Residence proof',
      'Bank passbook',
    ],
    applyLink: 'https://sspy-up.gov.in/HindiPages/handicapped_h.aspx',
    helpline: '18004190001',
  },
  {
    id: 'mh-shravan-bal',
    name: 'Maharashtra Shravan Bal Seva Rajya Nivrutti Vetan Yojana',
    shortName: 'MH Old Age Pension',
    authority: 'Government of Maharashtra (Social Justice)',
    type: 'State Old Age',
    description:
      'Maharashtra old age pension scheme for senior citizens aged 65+ from economically weaker sections.',
    monthlyAmount: '₹600/month',
    estimatedAnnual: '₹7,200/year',
    eligibility: {
      minAge: 65,
      targetStates: ['Maharashtra'],
      maxIncome: 21000,
      requiresSenior: true,
    },
    documents: [
      'Age proof (Aadhaar / Birth Certificate)',
      'Income certificate from Tehsildar',
      'Residence proof',
      'Bank passbook',
      'Ration card',
    ],
    applyLink: 'https://sjsa.maharashtra.gov.in',
    helpline: '022-22025251',
  },
  {
    id: 'mh-widow',
    name: 'Maharashtra Widow Pension Scheme (Indira Gandhi Widow Pension)',
    shortName: 'MH Widow Pension',
    authority: 'Government of Maharashtra (Women & Child)',
    type: 'State Widow',
    description:
      'Monthly financial assistance to destitute widows in Maharashtra aged 18–65.',
    monthlyAmount: '₹900/month',
    estimatedAnnual: '₹10,800/year',
    eligibility: {
      minAge: 18,
      maxAge: 65,
      genders: ['Female'],
      targetStates: ['Maharashtra'],
      maxIncome: 21000,
      requiresWidow: true,
    },
    documents: [
      "Husband's death certificate",
      'Age proof',
      'BPL / income certificate',
      'Residence proof',
      'Bank passbook',
    ],
    applyLink: 'https://aaplesarkar.mahaonline.gov.in',
    helpline: '022-22025251',
  },
  {
    id: 'wb-oap',
    name: 'West Bengal Old Age Pension',
    shortName: 'WB Old Age',
    authority: 'Government of West Bengal (P&RD)',
    type: 'State Old Age',
    description:
      'Old age pension for senior citizens aged 60+ in rural West Bengal from economically weaker sections.',
    monthlyAmount: '₹1,000/month',
    estimatedAnnual: '₹12,000/year',
    eligibility: {
      minAge: 60,
      targetStates: ['West Bengal'],
      maxIncome: 100000,
      requiresSenior: true,
    },
    documents: [
      'Age proof (Aadhaar / Voter ID)',
      'Income certificate',
      'Residence proof',
      'Bank passbook',
      'Photograph',
    ],
    applyLink: 'https://wb.gov.in/portal/web/guest/social-security',
    helpline: '1800-345-5505',
  },
  {
    id: 'tn-oap',
    name: 'Tamil Nadu Old Age Pension (Chief Minister Uzhavar Pathukapu)',
    shortName: 'TN Old Age',
    authority: 'Government of Tamil Nadu (Social Welfare)',
    type: 'State Old Age',
    description:
      'Tamil Nadu old age pension for destitute aged 60+ providing ₹1,000/month with additional state supplement.',
    monthlyAmount: '₹1,000/month',
    estimatedAnnual: '₹12,000/year',
    eligibility: {
      minAge: 60,
      targetStates: ['Tamil Nadu'],
      maxIncome: 75000,
      requiresSenior: true,
    },
    documents: [
      'Age proof (Aadhaar / Birth certificate)',
      'Income certificate from VAO',
      'Residence certificate',
      'Bank passbook',
      'Photograph',
    ],
    applyLink: 'https://www.tnlegalservices.tn.gov.in',
    helpline: '044-29510500',
  },
  {
    id: 'tn-widow',
    name: 'Tamil Nadu Widow Pension',
    shortName: 'TN Widow',
    authority: 'Government of Tamil Nadu (Social Welfare)',
    type: 'State Widow',
    description:
      'Monthly pension for widows in Tamil Nadu aged 20–79 from economically weaker sections.',
    monthlyAmount: '₹1,000/month',
    estimatedAnnual: '₹12,000/year',
    eligibility: {
      minAge: 20,
      maxAge: 79,
      genders: ['Female'],
      targetStates: ['Tamil Nadu'],
      maxIncome: 75000,
      requiresWidow: true,
    },
    documents: [
      "Husband's death certificate",
      'Age proof',
      'Income certificate from VAO',
      'Residence proof',
      'Bank passbook',
    ],
    applyLink: 'https://www.tnlegalservices.tn.gov.in',
    helpline: '044-29510500',
  },
  {
    id: 'rj-oap',
    name: 'Rajasthan Mukhyamantri Vridhjan Samman Pension Yojana',
    shortName: 'RJ Old Age',
    authority: 'Government of Rajasthan (Social Justice)',
    type: 'State Old Age',
    description:
      'Rajasthan state pension for senior citizens 55+ (female) and 58+ (male) from economically weaker sections.',
    monthlyAmount: '₹750 – ₹1,000/month (age-tiered)',
    estimatedAnnual: '₹9,000 – ₹12,000/year',
    eligibility: {
      minAge: 55,
      targetStates: ['Rajasthan'],
      maxIncome: 48000,
      requiresSenior: true,
    },
    documents: [
      'Jan Aadhaar Card / Bhamashah Card',
      'Age proof',
      'Income certificate',
      'Bank passbook',
    ],
    applyLink: 'https://ssp.rajasthan.gov.in',
    helpline: '0141-5111007',
  },
  {
    id: 'rj-widow',
    name: 'Rajasthan Mukhyamantri Ekal Nari Samman Pension Yojana',
    shortName: 'RJ Widow Pension',
    authority: 'Government of Rajasthan (Social Justice)',
    type: 'State Widow',
    description:
      'Pension for widows, divorced women, and abandoned women in Rajasthan aged 18+.',
    monthlyAmount: '₹500 – ₹1,500/month (age-tiered)',
    estimatedAnnual: '₹6,000 – ₹18,000/year',
    eligibility: {
      minAge: 18,
      genders: ['Female'],
      targetStates: ['Rajasthan'],
      maxIncome: 48000,
      requiresWidow: true,
    },
    documents: [
      "Husband's death certificate / divorce decree",
      'Jan Aadhaar / Bhamashah Card',
      'Age proof',
      'Bank passbook',
    ],
    applyLink: 'https://ssp.rajasthan.gov.in',
    helpline: '0141-5111007',
  },
  {
    id: 'mp-oap',
    name: 'Madhya Pradesh Indira Gandhi National Old Age Pension',
    shortName: 'MP Old Age',
    authority: 'Government of Madhya Pradesh (Social Justice)',
    type: 'State Old Age',
    description:
      'Old age pension top-up for MP residents — Central IGNOAPS + State supplement totalling ₹600/month.',
    monthlyAmount: '₹600/month (Central + State)',
    estimatedAnnual: '₹7,200/year',
    eligibility: {
      minAge: 60,
      targetStates: ['Madhya Pradesh'],
      maxIncome: 100000,
      requiresSenior: true,
    },
    documents: [
      'Samagra ID',
      'Aadhaar card',
      'Age proof',
      'BPL / income certificate',
      'Bank passbook',
    ],
    applyLink: 'https://socialjustice.mp.gov.in',
    helpline: '0755-2556916',
  },
  {
    id: 'ka-oap',
    name: 'Karnataka Sandhya Suraksha Yojana',
    shortName: 'KA Sandhya Suraksha',
    authority: 'Government of Karnataka (Social Welfare)',
    type: 'State Old Age',
    description:
      'Karnataka old age pension for senior citizens aged 65+ with no regular income source.',
    monthlyAmount: '₹600 – ₹1,000/month',
    estimatedAnnual: '₹7,200 – ₹12,000/year',
    eligibility: {
      minAge: 65,
      targetStates: ['Karnataka'],
      maxIncome: 150000,
      requiresSenior: true,
    },
    documents: [
      'Aadhaar card',
      'Age proof',
      'Income/BPL certificate',
      'Residence proof',
      'Bank passbook',
    ],
    applyLink: 'https://sevasindhuservices.karnataka.gov.in',
    helpline: '080-22370806',
  },
  {
    id: 'ka-disability',
    name: 'Karnataka Disability Pension (Manovikas)',
    shortName: 'KA Disability',
    authority: 'Government of Karnataka (Social Welfare)',
    type: 'State Disability',
    description:
      'Monthly pension for persons with disability in Karnataka aged 18+.',
    monthlyAmount: '₹600/month',
    estimatedAnnual: '₹7,200/year',
    eligibility: {
      minAge: 18,
      targetStates: ['Karnataka'],
      maxIncome: 150000,
      requiresDisability: true,
    },
    documents: [
      'Disability certificate (40%+)',
      'Aadhaar card',
      'Residence proof',
      'Bank passbook',
      'Income certificate',
    ],
    applyLink: 'https://sevasindhuservices.karnataka.gov.in',
    helpline: '080-22370806',
  },
  {
    id: 'kl-oap',
    name: 'Kerala Social Security Pension (Old Age)',
    shortName: 'KL Social Security',
    authority: 'Government of Kerala (Social Justice)',
    type: 'State Old Age',
    description:
      'Kerala social security pension for senior citizens aged 60+ who are not covered under any other pension.',
    monthlyAmount: '₹1,600/month',
    estimatedAnnual: '₹19,200/year',
    eligibility: {
      minAge: 60,
      targetStates: ['Kerala'],
      maxIncome: 100000,
      requiresSenior: true,
    },
    documents: [
      'Aadhaar card',
      'Age proof',
      'Income certificate from Village Officer',
      'Residence proof',
      'Bank passbook',
    ],
    applyLink: 'https://welfarepension.lsgkerala.gov.in',
    helpline: '0471-2730086',
  },
  {
    id: 'kl-widow',
    name: 'Kerala Widow Pension',
    shortName: 'KL Widow',
    authority: 'Government of Kerala (Social Justice)',
    type: 'State Widow',
    description:
      'Monthly pension for widows in Kerala aged 18–59 with income below the threshold.',
    monthlyAmount: '₹1,600/month',
    estimatedAnnual: '₹19,200/year',
    eligibility: {
      minAge: 18,
      maxAge: 59,
      genders: ['Female'],
      targetStates: ['Kerala'],
      maxIncome: 100000,
      requiresWidow: true,
    },
    documents: [
      "Husband's death certificate",
      'Aadhaar card',
      'Age proof',
      'Income certificate',
      'Bank passbook',
    ],
    applyLink: 'https://welfarepension.lsgkerala.gov.in',
    helpline: '0471-2730086',
  },
  {
    id: 'od-oap',
    name: 'Odisha Madhu Babu Pension Yojana',
    shortName: 'OD Madhu Babu',
    authority: 'Government of Odisha (Social Security)',
    type: 'State Old Age',
    description:
      'Odisha state pension for old age, disability and widow — consolidated scheme providing ₹500 – ₹700/month.',
    monthlyAmount: '₹500 – ₹700/month',
    estimatedAnnual: '₹6,000 – ₹8,400/year',
    eligibility: {
      minAge: 60,
      targetStates: ['Odisha'],
      maxIncome: 100000,
      requiresSenior: true,
    },
    documents: [
      'Aadhaar card',
      'Age proof',
      'BPL card',
      'Bank passbook',
      'Photograph',
    ],
    applyLink: 'https://ssepd.odisha.gov.in',
    helpline: '155335',
  },
  {
    id: 'gj-oap',
    name: 'Gujarat National Old Age Pension Scheme',
    shortName: 'GJ Old Age',
    authority: 'Government of Gujarat (Social Defence)',
    type: 'State Old Age',
    description:
      'Gujarat state old age pension for BPL senior citizens aged 60+.',
    monthlyAmount: '₹400 – ₹600/month',
    estimatedAnnual: '₹4,800 – ₹7,200/year',
    eligibility: {
      minAge: 60,
      targetStates: ['Gujarat'],
      maxIncome: 100000,
      requiresSenior: true,
    },
    documents: [
      'Aadhaar card',
      'BPL card',
      'Age proof',
      'Bank passbook',
    ],
    applyLink: 'https://esamajkalyan.gujarat.gov.in',
    helpline: '079-23253891',
  },
  {
    id: 'pb-oap',
    name: 'Punjab Old Age Pension Scheme',
    shortName: 'PB Old Age',
    authority: 'Government of Punjab (Social Security)',
    type: 'State Old Age',
    description:
      'Punjab old age pension for senior citizens aged 58+ (female) / 65+ (male) from BPL households.',
    monthlyAmount: '₹1,500/month',
    estimatedAnnual: '₹18,000/year',
    eligibility: {
      minAge: 58,
      targetStates: ['Punjab'],
      maxIncome: 60000,
      requiresSenior: true,
    },
    documents: [
      'Aadhaar card',
      'BPL card / income certificate',
      'Age proof',
      'Bank passbook',
    ],
    applyLink: 'https://sswcd.punjab.gov.in',
    helpline: '0172-2740139',
  },
]

/* ── Pension Matcher ─────────────────────────────────────── */

export interface MatchedPension {
  pension: PensionScheme
  /** 0–100 eligibility score */
  score: number
  /** Human-readable qualification reasons */
  reasons: string[]
  /** Conditions that may disqualify */
  caveats: string[]
  /** Is this pension fully eligible (score ≥ 75) */
  isEligible: boolean
}

function incomeLabel(income: number): string {
  if (income >= 100000) return `₹${(income / 100000).toFixed(1)}L/year`
  return `₹${income.toLocaleString('en-IN')}/year`
}

function scorePension(
  profile: CitizenProfile,
  pension: PensionScheme,
): { score: number; reasons: string[]; caveats: string[] } {
  const rules: Array<{
    label: string
    passes: boolean | null
    reason: string
    caveat?: string
  }> = []

  const e = pension.eligibility

  /* 1. Age */
  if (e.minAge !== undefined || e.maxAge !== undefined) {
    if (profile.age === null) {
      rules.push({ label: 'age', passes: null, reason: '', caveat: 'Add your age to check age eligibility' })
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
      rules.push({ label: 'gender', passes: null, reason: '', caveat: 'Add your gender for accurate matching' })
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
      rules.push({ label: 'state', passes: null, reason: '', caveat: 'Add your state to check state pension eligibility' })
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
      rules.push({ label: 'income', passes: null, reason: '', caveat: 'Add your income to check income eligibility' })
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
      reason: passes ? 'You have disability status — you qualify for this pension' : '',
      caveat: passes ? undefined : 'Requires disability certificate (40–80%+ depending on scheme)',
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

  /* 7. Widow (gender + widow-specific) */
  if (e.requiresWidow) {
    // We cannot confirm widow status from profile (no field), so flag as conditional
    const isFemaleProfiled = profile.gender === 'Female'
    rules.push({
      label: 'widow',
      passes: isFemaleProfiled ? null : false, // null = possible (female), false = not applicable (male/other)
      reason: '',
      caveat: isFemaleProfiled
        ? "Requires widow status — you'll need husband's death certificate"
        : 'Available to widows only',
    })
  }

  /* ── Score ── */
  const applicable = rules.filter((r) => r.passes !== null)
  const passing = applicable.filter((r) => r.passes === true)
  const baseScore = applicable.length === 0 ? 80 : Math.round((passing.length / applicable.length) * 100)
  const stateBonus = !isNational && profile.state && e.targetStates.includes(profile.state) ? 10 : 0
  const score = Math.min(100, baseScore + stateBonus)

  const reasons = rules.filter((r) => r.passes === true && r.reason).map((r) => r.reason)
  const caveats = rules.filter((r) => r.passes === false && r.caveat).map((r) => r.caveat!)
  // Also include widow conditional caveat
  const widowRule = rules.find((r) => r.label === 'widow' && r.passes === null)
  if (widowRule?.caveat) caveats.push(widowRule.caveat)

  if (reasons.length === 0 && score >= 70) {
    reasons.push('Your profile indicates potential eligibility for this pension')
  }

  return { score, reasons, caveats }
}

/**
 * Match all pensions against a profile.
 * Returns pensions with score ≥ 40, sorted by score descending.
 */
export function matchPensions(
  profile: CitizenProfile | null,
  pensions: PensionScheme[] = PENSIONS,
  minScore = 40,
): MatchedPension[] {
  if (!profile) return []

  return pensions
    .map((pension) => {
      const { score, reasons, caveats } = scorePension(profile, pension)
      return {
        pension,
        score,
        reasons,
        caveats,
        isEligible: score >= 75,
      }
    })
    .filter((m) => m.score >= minScore)
    .sort((a, b) => b.score - a.score)
}

/**
 * Get top pension recommendations for dashboard widget.
 */
export function getTopPensionRecommendations(
  profile: CitizenProfile | null,
  n = 2,
): MatchedPension[] {
  return matchPensions(profile, PENSIONS, 60).slice(0, n)
}

/**
 * Pension type label and emoji
 */
export const PENSION_TYPE_META: Record<PensionType, { emoji: string; color: string }> = {
  'Old Age':         { emoji: '👴', color: 'pension-type--oldage' },
  'Widow':           { emoji: '🕊️', color: 'pension-type--widow' },
  'Disability':      { emoji: '♿', color: 'pension-type--disability' },
  'State Old Age':   { emoji: '🏛️', color: 'pension-type--state' },
  'State Widow':     { emoji: '🏛️', color: 'pension-type--state' },
  'State Disability':{ emoji: '🏛️', color: 'pension-type--state' },
}
