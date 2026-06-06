/**
 * Government Scheme Database
 *
 * Sources (official only):
 *  - myscheme.gov.in    (national aggregator)
 *  - pmkisan.gov.in
 *  - pmjay.gov.in
 *  - jansuraksha.gov.in  (PMSBY / PMJJBY)
 *  - nrega.nic.in
 *  - pmuy.gov.in
 *  - nsap.nic.in         (IGNOAPS / IGNWPS / IGNDPS)
 *  - scholarships.gov.in
 *  - pmegp.kvic.gov.in
 *  - nhm.gov.in
 *  - wcd.nic.in
 *  - skill.gov.in
 *  - india.gov.in
 *
 * Last verified: June 2025
 */

export type SchemeLevel = 'Central' | 'State'
export type SchemeCategory =
  | 'Agriculture'
  | 'Healthcare'
  | 'Insurance'
  | 'Employment'
  | 'Education'
  | 'Housing'
  | 'Finance'
  | 'Women & Child'
  | 'Disability'
  | 'Senior Citizen'
  | 'Startup'
  | 'Skill Development'

export interface SchemeEligibility {
  /** Inclusive minimum age (undefined = no lower bound) */
  minAge?: number
  /** Inclusive maximum age (undefined = no upper bound) */
  maxAge?: number
  /** Genders eligible — undefined means any */
  genders?: ('Male' | 'Female' | 'Other')[]
  /** States/UTs where scheme applies — ['All'] means nationwide */
  targetStates: string[]
  /** Occupations that qualify — undefined means any */
  occupations?: string[]
  /** Maximum annual income in INR (undefined = no cap) */
  maxIncome?: number
  /** Requires disability status */
  requiresDisability?: boolean
  /** Requires senior citizen status (or age >= 60) */
  requiresSenior?: boolean
}

export interface Scheme {
  id: string
  name: string
  shortName: string
  ministry: string
  description: string
  benefits: string[]
  eligibility: SchemeEligibility
  applyLink: string
  level: SchemeLevel
  category: SchemeCategory
  beneficiaries: string
}

export const SCHEMES: Scheme[] = [
  /* ── Agriculture ─────────────────────────────────────── */
  {
    id: 'pm-kisan',
    name: 'PM Kisan Samman Nidhi',
    shortName: 'PM-KISAN',
    ministry: 'Ministry of Agriculture & Farmers Welfare',
    description:
      'Provides income support of ₹6,000 per year to all small and marginal farmer families across the country to supplement their financial needs.',
    benefits: [
      '₹6,000 per year in 3 equal instalments of ₹2,000',
      'Direct benefit transfer to bank account',
      'No middlemen — funds direct to farmer',
    ],
    eligibility: {
      targetStates: ['All'],
      occupations: ['Farmer'],
      maxIncome: 200000,
    },
    applyLink: 'https://pmkisan.gov.in',
    level: 'Central',
    category: 'Agriculture',
    beneficiaries: '11.8 Cr',
  },
  {
    id: 'pmfby',
    name: 'Pradhan Mantri Fasal Bima Yojana',
    shortName: 'PMFBY',
    ministry: 'Ministry of Agriculture & Farmers Welfare',
    description:
      'Crop insurance scheme that provides financial support to farmers suffering crop loss/damage due to unforeseen events like natural calamities.',
    benefits: [
      'Insurance cover for crop failure due to natural calamities',
      'Low premium: 2% for Kharif, 1.5% for Rabi, 5% for commercial crops',
      'Use of technology for quick settlement of claims',
    ],
    eligibility: {
      targetStates: ['All'],
      occupations: ['Farmer'],
    },
    applyLink: 'https://pmfby.gov.in',
    level: 'Central',
    category: 'Agriculture',
    beneficiaries: '5.5 Cr',
  },
  {
    id: 'kcc',
    name: 'Kisan Credit Card',
    shortName: 'KCC',
    ministry: 'Ministry of Agriculture & Farmers Welfare',
    description:
      'Provides farmers with affordable credit for agricultural and non-farm activities through a revolving credit facility.',
    benefits: [
      'Short-term credit at 4% interest rate (with prompt repayment)',
      'Coverage for crop cultivation, post-harvest expenses, allied activities',
      'Personal accident insurance of ₹50,000',
    ],
    eligibility: {
      targetStates: ['All'],
      occupations: ['Farmer'],
    },
    applyLink: 'https://www.nabard.org/content.aspx?id=572',
    level: 'Central',
    category: 'Agriculture',
    beneficiaries: '7.35 Cr',
  },

  /* ── Healthcare ──────────────────────────────────────── */
  {
    id: 'pm-jay',
    name: 'Ayushman Bharat – PM Jan Arogya Yojana',
    shortName: 'PM-JAY',
    ministry: 'Ministry of Health & Family Welfare',
    description:
      "World's largest health assurance scheme providing a cover of ₹5 lakh per family per year for secondary and tertiary care hospitalisation.",
    benefits: [
      '₹5 lakh health cover per family per year',
      'Cashless treatment at 24,000+ empanelled hospitals',
      'Pre and post-hospitalisation expenses covered',
      'No cap on family size or age',
    ],
    eligibility: {
      targetStates: ['All'],
      maxIncome: 300000,
    },
    applyLink: 'https://pmjay.gov.in',
    level: 'Central',
    category: 'Healthcare',
    beneficiaries: '50 Cr',
  },
  {
    id: 'jssy',
    name: 'Janani Suraksha Yojana',
    shortName: 'JSY',
    ministry: 'Ministry of Health & Family Welfare',
    description:
      'Safe motherhood intervention to reduce maternal and neonatal mortality by promoting institutional delivery among poor pregnant women.',
    benefits: [
      '₹1,400 cash incentive for rural deliveries',
      '₹1,000 cash incentive for urban deliveries',
      'Free transport to health facility',
      'Post-delivery care support',
    ],
    eligibility: {
      targetStates: ['All'],
      genders: ['Female'],
      maxAge: 45,
      maxIncome: 200000,
    },
    applyLink: 'https://nhm.gov.in/index1.php?lang=1&level=3&sublinkid=841&lid=309',
    level: 'Central',
    category: 'Healthcare',
    beneficiaries: '1.02 Cr',
  },

  /* ── Insurance ───────────────────────────────────────── */
  {
    id: 'pmsby',
    name: 'Pradhan Mantri Suraksha Bima Yojana',
    shortName: 'PMSBY',
    ministry: 'Ministry of Finance',
    description:
      'Accidental death and disability insurance scheme offering coverage of ₹2 lakh at an annual premium of just ₹20.',
    benefits: [
      '₹2 lakh cover for accidental death or total disability',
      '₹1 lakh for partial disability',
      'Annual premium of ₹20 only',
      'Auto-debit from bank account',
    ],
    eligibility: {
      minAge: 18,
      maxAge: 70,
      targetStates: ['All'],
    },
    applyLink: 'https://jansuraksha.gov.in/Files/PMSBY/English/Rules.pdf',
    level: 'Central',
    category: 'Insurance',
    beneficiaries: '34.18 Cr',
  },
  {
    id: 'pmjjby',
    name: 'Pradhan Mantri Jeevan Jyoti Bima Yojana',
    shortName: 'PMJJBY',
    ministry: 'Ministry of Finance',
    description:
      'Life insurance scheme offering coverage of ₹2 lakh for death due to any reason at an annual premium of ₹436.',
    benefits: [
      '₹2 lakh life cover for death due to any reason',
      'Annual premium of ₹436',
      'Simple enrollment via bank account',
    ],
    eligibility: {
      minAge: 18,
      maxAge: 50,
      targetStates: ['All'],
    },
    applyLink: 'https://jansuraksha.gov.in',
    level: 'Central',
    category: 'Insurance',
    beneficiaries: '16.2 Cr',
  },
  {
    id: 'apy',
    name: 'Atal Pension Yojana',
    shortName: 'APY',
    ministry: 'Ministry of Finance (PFRDA)',
    description:
      'Pension scheme focused on the unorganised sector workers, guaranteeing minimum pension of ₹1,000–₹5,000 per month after age 60.',
    benefits: [
      'Guaranteed minimum pension of ₹1,000 to ₹5,000/month',
      "Government co-contributes 50% of subscriber's contribution for 5 years",
      'Tax benefits under Section 80CCD',
    ],
    eligibility: {
      minAge: 18,
      maxAge: 40,
      targetStates: ['All'],
      occupations: [
        'Farmer',
        'Daily Wage Worker',
        'Self-Employed / Business',
        'Homemaker',
        'Other',
        'Unemployed',
      ],
    },
    applyLink: 'https://npscra.nsdl.co.in/scheme-details.php',
    level: 'Central',
    category: 'Insurance',
    beneficiaries: '5.25 Cr',
  },

  /* ── Employment ──────────────────────────────────────── */
  {
    id: 'mgnrega',
    name: 'Mahatma Gandhi National Rural Employment Guarantee Act',
    shortName: 'MGNREGA',
    ministry: 'Ministry of Rural Development',
    description:
      'Provides legal guarantee of 100 days of wage employment in a financial year to every rural household whose adult members volunteer to do unskilled manual work.',
    benefits: [
      '100 days guaranteed employment per household per year',
      'Statutory minimum wage payment within 15 days',
      'Employment within 5 km radius of residence',
      'Compensation if employment not provided within 15 days',
    ],
    eligibility: {
      targetStates: ['All'],
      occupations: ['Farmer', 'Daily Wage Worker', 'Homemaker', 'Unemployed', 'Other'],
    },
    applyLink: 'https://nrega.nic.in',
    level: 'Central',
    category: 'Employment',
    beneficiaries: '15.4 Cr',
  },
  {
    id: 'pmegp',
    name: 'PM Employment Generation Programme',
    shortName: 'PMEGP',
    ministry: 'Ministry of MSME (KVIC)',
    description:
      'Credit-linked subsidy scheme to generate self-employment through establishment of micro-enterprises in non-farm sector.',
    benefits: [
      'Subsidy of 15–35% of project cost',
      'Maximum project cost: ₹50 lakh (manufacturing), ₹20 lakh (service)',
      'Margin money contribution as low as 5–10%',
    ],
    eligibility: {
      minAge: 18,
      targetStates: ['All'],
      occupations: ['Self-Employed / Business', 'Unemployed', 'Other'],
    },
    applyLink: 'https://www.kviconline.gov.in/pmegpeportal/pmegphome/index.jsp',
    level: 'Central',
    category: 'Employment',
    beneficiaries: '8.3 Lakh',
  },
  {
    id: 'pmkvy',
    name: 'PM Kaushal Vikas Yojana',
    shortName: 'PMKVY',
    ministry: 'Ministry of Skill Development & Entrepreneurship',
    description:
      'Flagship skill development scheme to enable Indian youth to take up industry-relevant skill training and earn a wage or become self-employed.',
    benefits: [
      'Free short-term skill training courses',
      'Recognition of Prior Learning (RPL) certification',
      'Reward of ₹8,000 upon certification',
      'Job placement assistance',
    ],
    eligibility: {
      minAge: 15,
      maxAge: 45,
      targetStates: ['All'],
      occupations: ['Student', 'Unemployed', 'Daily Wage Worker', 'Other'],
    },
    applyLink: 'https://www.pmkvyofficial.org',
    level: 'Central',
    category: 'Skill Development',
    beneficiaries: '1.37 Cr',
  },

  /* ── Women & Child ───────────────────────────────────── */
  {
    id: 'pmuy',
    name: 'Pradhan Mantri Ujjwala Yojana',
    shortName: 'PMUY',
    ministry: 'Ministry of Petroleum & Natural Gas',
    description:
      'Provides free LPG connections to women from Below Poverty Line (BPL) households to replace harmful cooking fuels with clean energy.',
    benefits: [
      'Free LPG connection (security deposit waived)',
      'EMI option for first refill and stove',
      'Protection from indoor air pollution',
    ],
    eligibility: {
      targetStates: ['All'],
      genders: ['Female'],
      maxIncome: 200000,
    },
    applyLink: 'https://www.pmuy.gov.in',
    level: 'Central',
    category: 'Women & Child',
    beneficiaries: '9.59 Cr',
  },
  {
    id: 'sse',
    name: 'Sukanya Samriddhi Yojana',
    shortName: 'SSY',
    ministry: 'Ministry of Finance',
    description:
      'Small deposit savings scheme for girl children to promote their welfare, education and marriage expenses with high interest rate.',
    benefits: [
      '8.2% interest rate (highest among small savings schemes)',
      'Tax deduction under Section 80C up to ₹1.5 lakh',
      'Maturity at 21 years or marriage after 18',
      'Partial withdrawal allowed at 18 for education',
    ],
    eligibility: {
      maxAge: 10,
      genders: ['Female'],
      targetStates: ['All'],
    },
    applyLink: 'https://www.indiapost.gov.in/Financial/Pages/Content/Sukanya-Samridhi.aspx',
    level: 'Central',
    category: 'Women & Child',
    beneficiaries: '3.2 Cr',
  },
  {
    id: 'bbbp',
    name: 'Beti Bachao Beti Padhao',
    shortName: 'BBBP',
    ministry: 'Ministry of Women & Child Development',
    description:
      'Initiative to address declining child sex ratio and promote welfare and education of the girl child across all districts of India.',
    benefits: [
      'Financial incentives for girl child education',
      'Awareness campaigns against gender discrimination',
      'Improved sex ratio at birth',
      'Scholarships for girl students',
    ],
    eligibility: {
      genders: ['Female'],
      maxAge: 18,
      targetStates: ['All'],
    },
    applyLink: 'https://wcd.nic.in/bbbp-schemes',
    level: 'Central',
    category: 'Women & Child',
    beneficiaries: 'Nationwide',
  },
  {
    id: 'pmmvy',
    name: 'Pradhan Mantri Matru Vandana Yojana',
    shortName: 'PMMVY',
    ministry: 'Ministry of Women & Child Development',
    description:
      'Maternity benefit programme providing cash incentive for wage compensation to pregnant and lactating women for first living child.',
    benefits: [
      '₹5,000 cash incentive in 3 instalments',
      'Additional ₹1,000 under JSY for institutional delivery',
      'Effective maternity benefit of ₹6,000 for first child',
    ],
    eligibility: {
      genders: ['Female'],
      minAge: 19,
      targetStates: ['All'],
      maxIncome: 200000,
    },
    applyLink: 'https://wcd.nic.in/schemes/pradhan-mantri-matru-vandana-yojana',
    level: 'Central',
    category: 'Women & Child',
    beneficiaries: '2.89 Cr',
  },

  /* ── Senior Citizen ──────────────────────────────────── */
  {
    id: 'ignoaps',
    name: 'Indira Gandhi National Old Age Pension Scheme',
    shortName: 'IGNOAPS',
    ministry: 'Ministry of Rural Development (NSAP)',
    description:
      'Provides monthly pension to destitute elderly persons aged 60 and above belonging to Below Poverty Line households.',
    benefits: [
      '₹200/month for age 60–79 (Central share)',
      '₹500/month for age 80+ (Central share)',
      'States add additional amounts (varies by state)',
      'Direct benefit transfer to bank account',
    ],
    eligibility: {
      minAge: 60,
      targetStates: ['All'],
      requiresSenior: true,
      maxIncome: 100000,
    },
    applyLink: 'https://nsap.nic.in',
    level: 'Central',
    category: 'Senior Citizen',
    beneficiaries: '2.34 Cr',
  },
  {
    id: 'scss',
    name: 'Senior Citizen Savings Scheme',
    shortName: 'SCSS',
    ministry: 'Ministry of Finance',
    description:
      'Government-backed savings scheme for senior citizens offering highest guaranteed returns with tax benefits and quarterly interest payouts.',
    benefits: [
      '8.2% interest per annum (quarterly payout)',
      'Maximum investment: ₹30 lakh',
      'Tax deduction up to ₹1.5 lakh under Section 80C',
      'Government-backed — zero risk',
    ],
    eligibility: {
      minAge: 60,
      targetStates: ['All'],
      requiresSenior: true,
    },
    applyLink: 'https://www.indiapost.gov.in/Financial/Pages/Content/SCSS.aspx',
    level: 'Central',
    category: 'Senior Citizen',
    beneficiaries: '44 Lakh',
  },
  {
    id: 'pmvvy',
    name: 'Pradhan Mantri Vaya Vandana Yojana',
    shortName: 'PMVVY',
    ministry: 'Ministry of Finance (LIC)',
    description:
      'Pension scheme for senior citizens providing assured returns and protection against reduction in interest income during old age.',
    benefits: [
      'Assured return of 7.4% per annum',
      'Pension options: monthly/quarterly/half-yearly/annually',
      'Maximum investment: ₹15 lakh',
      'Loan facility up to 75% after 3 years',
    ],
    eligibility: {
      minAge: 60,
      targetStates: ['All'],
      requiresSenior: true,
    },
    applyLink: 'https://licindia.in/Products/Pension-Plans/Pradhan-Mantri-Vaya-Vandana-Yojana',
    level: 'Central',
    category: 'Senior Citizen',
    beneficiaries: '6.72 Lakh',
  },

  /* ── Disability ──────────────────────────────────────── */
  {
    id: 'igndps',
    name: 'Indira Gandhi National Disability Pension Scheme',
    shortName: 'IGNDPS',
    ministry: 'Ministry of Rural Development (NSAP)',
    description:
      'Provides monthly pension to disabled persons aged 18–79 belonging to Below Poverty Line households with 80%+ disability.',
    benefits: [
      '₹300/month pension (Central share)',
      'States add additional amounts',
      'Direct bank transfer',
    ],
    eligibility: {
      minAge: 18,
      maxAge: 79,
      targetStates: ['All'],
      requiresDisability: true,
      maxIncome: 100000,
    },
    applyLink: 'https://nsap.nic.in',
    level: 'Central',
    category: 'Disability',
    beneficiaries: '9.11 Lakh',
  },
  {
    id: 'adip',
    name: 'Assistance to Disabled Persons for Aids & Appliances',
    shortName: 'ADIP',
    ministry: 'Ministry of Social Justice & Empowerment',
    description:
      'Provides assistive devices and aids free of cost or at subsidised rates to disabled persons to enhance their independent living capability.',
    benefits: [
      'Free assistive devices (wheelchairs, hearing aids, braille kits, etc.)',
      'For persons with income up to ₹2 lakh/month — free',
      'Subsidised for income ₹2–3.5 lakh/month',
    ],
    eligibility: {
      targetStates: ['All'],
      requiresDisability: true,
      maxIncome: 420000,
    },
    applyLink: 'https://disabilityaffairs.gov.in/content/page/adip-scheme.php',
    level: 'Central',
    category: 'Disability',
    beneficiaries: '6.5 Lakh',
  },
  {
    id: 'nfdb-disability',
    name: 'National Fellowship for Differently Abled Students',
    shortName: 'NFDS',
    ministry: 'Ministry of Social Justice & Empowerment',
    description:
      'Provides financial assistance to differently abled students pursuing higher education — M.Phil. and Ph.D. courses.',
    benefits: [
      '₹31,000/month fellowship for JRF level',
      '₹35,000/month for SRF level',
      'Annual contingency of ₹10,000',
      '200 fellowships per year',
    ],
    eligibility: {
      targetStates: ['All'],
      requiresDisability: true,
      occupations: ['Student'],
    },
    applyLink: 'https://scholarships.gov.in',
    level: 'Central',
    category: 'Disability',
    beneficiaries: '200/year',
  },

  /* ── Housing ─────────────────────────────────────────── */
  {
    id: 'pmay-g',
    name: 'Pradhan Mantri Awaas Yojana – Gramin',
    shortName: 'PMAY-G',
    ministry: 'Ministry of Rural Development',
    description:
      'Provides financial assistance to rural poor for construction of their own pucca house with basic amenities.',
    benefits: [
      '₹1.2 lakh financial assistance (plain areas)',
      '₹1.3 lakh for hilly/difficult areas',
      'House with basic amenities: toilet, electricity, water',
      'MGNREGA wages for 90/95 days labour',
    ],
    eligibility: {
      targetStates: ['All'],
      maxIncome: 200000,
      occupations: ['Farmer', 'Daily Wage Worker', 'Homemaker', 'Unemployed', 'Other'],
    },
    applyLink: 'https://pmayg.nic.in',
    level: 'Central',
    category: 'Housing',
    beneficiaries: '2.95 Cr',
  },
  {
    id: 'pmay-u',
    name: 'Pradhan Mantri Awaas Yojana – Urban',
    shortName: 'PMAY-U',
    ministry: 'Ministry of Housing & Urban Affairs',
    description:
      'Addresses urban housing shortage with focus on EWS/LIG/MIG categories through 4 components including Credit Linked Subsidy.',
    benefits: [
      'Interest subsidy of 3–6.5% on home loans',
      'Subsidy up to ₹2.67 lakh for EWS/LIG',
      'Subsidy up to ₹2.35 lakh for MIG-I',
      'Affordable houses from private sector',
    ],
    eligibility: {
      targetStates: ['All'],
      maxIncome: 1800000,
    },
    applyLink: 'https://pmaymis.gov.in',
    level: 'Central',
    category: 'Housing',
    beneficiaries: '1.18 Cr',
  },

  /* ── Education ───────────────────────────────────────── */
  {
    id: 'nsp-scholarship',
    name: 'National Scholarship Portal – Central Schemes',
    shortName: 'NSP',
    ministry: 'Ministry of Education',
    description:
      'One-stop platform for multiple central government scholarship schemes for students from minority, SC, ST, OBC and economically weaker sections.',
    benefits: [
      'Pre-matric scholarships: ₹500–₹1,250/month',
      'Post-matric scholarships: up to ₹10,000/year',
      'Merit-cum-means scholarship for professional courses',
      'Direct transfer to student bank accounts',
    ],
    eligibility: {
      maxAge: 35,
      targetStates: ['All'],
      occupations: ['Student'],
      maxIncome: 250000,
    },
    applyLink: 'https://scholarships.gov.in',
    level: 'Central',
    category: 'Education',
    beneficiaries: '1.25 Cr',
  },
  {
    id: 'pmrf',
    name: 'PM Research Fellowship',
    shortName: 'PMRF',
    ministry: 'Ministry of Education',
    description:
      'Attracts the best talent pursuing PhD programmes in IITs, IISc and NIT for conducting research in cutting-edge S&T domains.',
    benefits: [
      '₹70,000–₹80,000/month fellowship (5 years)',
      'Research grant of ₹2 lakh per year',
      'Overseas travel allowance',
    ],
    eligibility: {
      minAge: 18,
      maxAge: 35,
      targetStates: ['All'],
      occupations: ['Student'],
    },
    applyLink: 'https://www.pmrf.in',
    level: 'Central',
    category: 'Education',
    beneficiaries: '3,000/year',
  },

  /* ── Finance ─────────────────────────────────────────── */
  {
    id: 'pmjdy',
    name: 'Pradhan Mantri Jan Dhan Yojana',
    shortName: 'PMJDY',
    ministry: 'Ministry of Finance',
    description:
      'National mission for financial inclusion ensuring access to financial services — banking, remittance, credit, insurance and pension.',
    benefits: [
      'Zero balance bank account',
      'RuPay debit card with ₹2 lakh accident insurance',
      'Overdraft facility of ₹10,000 after 6 months',
      'Direct benefit transfer of all government subsidies',
    ],
    eligibility: {
      minAge: 10,
      targetStates: ['All'],
    },
    applyLink: 'https://www.pmjdy.gov.in',
    level: 'Central',
    category: 'Finance',
    beneficiaries: '50.09 Cr',
  },
  {
    id: 'mudra',
    name: 'PM Mudra Yojana',
    shortName: 'MUDRA',
    ministry: 'Ministry of Finance (MUDRA)',
    description:
      'Provides loans up to ₹10 lakh to non-corporate, non-farm small/micro enterprises for income generating activities.',
    benefits: [
      'Shishu: loans up to ₹50,000',
      'Kishore: loans from ₹50,001 to ₹5 lakh',
      'Tarun: loans from ₹5 lakh to ₹10 lakh',
      'No collateral required',
    ],
    eligibility: {
      minAge: 18,
      targetStates: ['All'],
      occupations: ['Self-Employed / Business', 'Daily Wage Worker', 'Farmer', 'Other'],
      maxIncome: 1000000,
    },
    applyLink: 'https://www.mudra.org.in',
    level: 'Central',
    category: 'Finance',
    beneficiaries: '34.42 Cr',
  },
  {
    id: 'standup-india',
    name: 'Stand-Up India',
    shortName: 'Stand-Up India',
    ministry: 'Ministry of Finance (SIDBI)',
    description:
      'Facilitates bank loans between ₹10 lakh and ₹1 crore to at least one SC/ST borrower and one woman borrower per bank branch.',
    benefits: [
      'Loans from ₹10 lakh to ₹1 crore',
      'For greenfield enterprises',
      'Composite loan (term loan + working capital)',
      'Repayment up to 7 years',
    ],
    eligibility: {
      minAge: 18,
      targetStates: ['All'],
      genders: ['Female'],
      occupations: ['Self-Employed / Business', 'Other'],
    },
    applyLink: 'https://www.standupmitra.in',
    level: 'Central',
    category: 'Startup',
    beneficiaries: '1.82 Lakh',
  },

  /* ── Startup ─────────────────────────────────────────── */
  {
    id: 'startup-india',
    name: 'Startup India Initiative',
    shortName: 'Startup India',
    ministry: 'Department for Promotion of Industry & Internal Trade',
    description:
      'Flagship initiative to build a strong startup ecosystem by providing tax benefits, funding, regulatory support and incubation.',
    benefits: [
      'Income tax exemption for 3 years',
      'Capital gains tax exemption',
      'Self-certification for 9 labour laws',
      'Fast-track patent examination',
      'Rs. 10,000 Cr Fund of Funds',
    ],
    eligibility: {
      minAge: 18,
      targetStates: ['All'],
      occupations: ['Self-Employed / Business', 'Other'],
    },
    applyLink: 'https://www.startupindia.gov.in',
    level: 'Central',
    category: 'Startup',
    beneficiaries: '99,000+ startups',
  },

  /* ── State-level schemes (major ones) ───────────────── */
  {
    id: 'kalia-odisha',
    name: 'KALIA – Krushak Assistance for Livelihood and Income Augmentation',
    shortName: 'KALIA',
    ministry: 'Government of Odisha (Agriculture)',
    description:
      "Odisha's flagship scheme providing financial assistance to small/marginal farmers and landless agricultural households.",
    benefits: [
      '₹10,000 per year financial assistance for crop cultivation',
      '₹12,500 for landless agricultural households',
      'Interest-free crop loans',
      'Life insurance of ₹2 lakh',
    ],
    eligibility: {
      targetStates: ['Odisha'],
      occupations: ['Farmer', 'Daily Wage Worker'],
      maxIncome: 200000,
    },
    applyLink: 'https://kalia.odisha.gov.in',
    level: 'State',
    category: 'Agriculture',
    beneficiaries: '43 Lakh',
  },
  {
    id: 'rythu-bandhu',
    name: 'Rythu Bandhu – Farmers Investment Support Scheme',
    shortName: 'Rythu Bandhu',
    ministry: 'Government of Telangana (Agriculture)',
    description:
      'Investment support scheme providing financial assistance to farmers every season to purchase inputs before cultivation.',
    benefits: [
      '₹5,000 per acre per season',
      '₹10,000 per acre per year',
      'Direct transfer without any agency',
    ],
    eligibility: {
      targetStates: ['Telangana'],
      occupations: ['Farmer'],
    },
    applyLink: 'https://rythubandhu.telangana.gov.in',
    level: 'State',
    category: 'Agriculture',
    beneficiaries: '58.33 Lakh',
  },
  {
    id: 'amma-vodi',
    name: 'Amma Vodi',
    shortName: 'Amma Vodi',
    ministry: 'Government of Andhra Pradesh (Education)',
    description:
      'Provides financial assistance to mothers who send their children to government schools to reduce dropout rates.',
    benefits: [
      '₹15,000 per year per child to mother',
      'Promotes female education',
      'Reduces school dropout',
    ],
    eligibility: {
      targetStates: ['Andhra Pradesh'],
      genders: ['Female'],
      maxIncome: 500000,
    },
    applyLink: 'https://ammavodi.ap.gov.in',
    level: 'State',
    category: 'Education',
    beneficiaries: '43 Lakh',
  },
  {
    id: 'ladli-laxmi',
    name: 'Ladli Laxmi Yojana',
    shortName: 'Ladli Laxmi',
    ministry: 'Government of Madhya Pradesh (WCD)',
    description:
      'Promotes girl child education and empowerment by providing financial assistance at key educational milestones.',
    benefits: [
      '₹1.43 lakh total assistance over education milestones',
      'Scholarships at Class 6, 9, 11 entry',
      '₹25,000 at Class 12 and enrollment in higher education',
      'Lump sum ₹1 lakh at age 21 (if unmarried after 18)',
    ],
    eligibility: {
      targetStates: ['Madhya Pradesh'],
      genders: ['Female'],
      maxAge: 18,
    },
    applyLink: 'https://ladlilaxmi.mp.gov.in',
    level: 'State',
    category: 'Women & Child',
    beneficiaries: '44.76 Lakh',
  },
  {
    id: 'mukhyamantri-kanyadan',
    name: 'Mukhyamantri Kanyadan Vivah Yojana',
    shortName: 'Kanyadan Yojana',
    ministry: 'Government of Madhya Pradesh (Social Justice)',
    description:
      'Financial assistance for marriage of girls from economically weaker sections, widows, and divorced women.',
    benefits: [
      '₹55,000 total assistance per marriage',
      '₹38,000 cash bank transfer',
      '₹11,000 household goods',
      '₹6,000 ceremony expenses',
    ],
    eligibility: {
      targetStates: ['Madhya Pradesh'],
      genders: ['Female'],
      minAge: 18,
      maxIncome: 200000,
    },
    applyLink: 'https://vivah.samagra.gov.in',
    level: 'State',
    category: 'Women & Child',
    beneficiaries: '2.5 Lakh/year',
  },
  {
    id: 'orunodoi-assam',
    name: 'Orunodoi',
    shortName: 'Orunodoi',
    ministry: 'Government of Assam',
    description:
      'Direct benefit transfer scheme providing monthly financial assistance to economically weaker families in Assam.',
    benefits: [
      '₹1,250/month direct benefit transfer',
      'Priority to female members of household',
      'Covers medical, food and educational needs',
    ],
    eligibility: {
      targetStates: ['Assam'],
      genders: ['Female'],
      maxIncome: 200000,
    },
    applyLink: 'https://orunodoi.assam.gov.in',
    level: 'State',
    category: 'Finance',
    beneficiaries: '25 Lakh',
  },
  {
    id: 'karnataka-gruha-jyothi',
    name: 'Gruha Jyothi',
    shortName: 'Gruha Jyothi',
    ministry: 'Government of Karnataka (Energy)',
    description:
      'Provides 200 units of free electricity per month to all domestic electricity consumers in Karnataka.',
    benefits: [
      '200 units of free electricity per month',
      'Reduces household expenditure significantly',
      'Applicable to all domestic consumers',
    ],
    eligibility: {
      targetStates: ['Karnataka'],
    },
    applyLink: 'https://gruha.karnataka.gov.in',
    level: 'State',
    category: 'Finance',
    beneficiaries: '1.39 Cr households',
  },
  {
    id: 'karnataka-anna-bhagya',
    name: 'Anna Bhagya',
    shortName: 'Anna Bhagya',
    ministry: 'Government of Karnataka (Food)',
    description:
      'Provides additional 5 kg of rice per member per month to BPL families (over and above NFSA quota).',
    benefits: [
      '10 kg free rice per person per month (5 kg NFSA + 5 kg state)',
      'Targets BPL, Antyodaya Anna Yojana beneficiaries',
    ],
    eligibility: {
      targetStates: ['Karnataka'],
      maxIncome: 150000,
    },
    applyLink: 'https://ahara.kar.nic.in',
    level: 'State',
    category: 'Finance',
    beneficiaries: '1.2 Cr families',
  },
  {
    id: 'tamilnadu-chief-minister-breakfast',
    name: "Chief Minister's Breakfast Scheme",
    shortName: 'CM Breakfast',
    ministry: 'Government of Tamil Nadu (School Education)',
    description:
      'Provides free nutritious breakfast to government school students from Classes 1–5 to combat hunger and improve attendance.',
    benefits: [
      'Free breakfast every school day',
      'Nutritious meal: 150g of rice-based items + 150ml milk',
      'Reduces dropout rate',
    ],
    eligibility: {
      targetStates: ['Tamil Nadu'],
      maxAge: 12,
      occupations: ['Student'],
    },
    applyLink: 'https://www.tn.gov.in/scheme/data_view/23869',
    level: 'State',
    category: 'Education',
    beneficiaries: '17.6 Lakh students',
  },
  {
    id: 'west-bengal-kanyashree',
    name: 'Kanyashree Prakalpa',
    shortName: 'Kanyashree',
    ministry: 'Government of West Bengal (WCD)',
    description:
      'Award-winning scheme to improve the status and wellbeing of girls by keeping them in education and preventing underage marriage.',
    benefits: [
      'Annual scholarship: ₹1,000/year for ages 13–18',
      'One-time grant: ₹25,000 at age 18',
      'Conditional on school enrollment and unmarried status',
    ],
    eligibility: {
      targetStates: ['West Bengal'],
      genders: ['Female'],
      minAge: 13,
      maxAge: 18,
      maxIncome: 120000,
    },
    applyLink: 'https://wbkanyashree.gov.in',
    level: 'State',
    category: 'Women & Child',
    beneficiaries: '75 Lakh',
  },
  {
    id: 'maharashtra-mahatma-jyotirao',
    name: 'Mahatma Jyotirao Phule Jan Arogya Yojana',
    shortName: 'MJPJAY',
    ministry: 'Government of Maharashtra (Health)',
    description:
      'State health insurance scheme providing cashless medical treatment for BPL and selected APL families in Maharashtra.',
    benefits: [
      '₹1.5 lakh per family per year (₹2.5 lakh for designated families)',
      'Cashless treatment at empanelled hospitals',
      '996 medical procedures covered',
    ],
    eligibility: {
      targetStates: ['Maharashtra'],
      maxIncome: 100000,
    },
    applyLink: 'https://www.jeevandayee.gov.in',
    level: 'State',
    category: 'Healthcare',
    beneficiaries: '2.23 Cr families',
  },
  {
    id: 'rajasthan-chiranjeevi',
    name: 'Mukhyamantri Chiranjeevi Swasthya Bima Yojana',
    shortName: 'Chiranjeevi Yojana',
    ministry: 'Government of Rajasthan (Health)',
    description:
      'Universal health insurance scheme by Rajasthan Government providing ₹25 lakh health cover to all families.',
    benefits: [
      '₹25 lakh insurance cover per family per year',
      'Cashless treatment at government and empanelled private hospitals',
      'Covers all major illnesses including cancer, heart disease',
    ],
    eligibility: {
      targetStates: ['Rajasthan'],
    },
    applyLink: 'https://chiranjeevi.rajasthan.gov.in',
    level: 'State',
    category: 'Healthcare',
    beneficiaries: '1.33 Cr families',
  },
  {
    id: 'ignwps',
    name: 'Indira Gandhi National Widow Pension Scheme',
    shortName: 'IGNWPS',
    ministry: 'Ministry of Rural Development (NSAP)',
    description:
      'Provides monthly pension to widows aged 40–79 from BPL households.',
    benefits: [
      '₹300/month pension (Central share)',
      'States top up additional amount',
      'Direct bank transfer',
    ],
    eligibility: {
      minAge: 40,
      maxAge: 79,
      genders: ['Female'],
      targetStates: ['All'],
      maxIncome: 100000,
    },
    applyLink: 'https://nsap.nic.in',
    level: 'Central',
    category: 'Women & Child',
    beneficiaries: '1.16 Cr',
  },
]
