import type { CitizenProfile, ProfileCompletion } from '../types/profile'
import type { DocumentRecord } from '../types/documents'
import type { MatchedScheme } from './schemesMatcher'
import type { MatchedPension } from './pensionMatcher'
import type { MatchedInsurance } from './insuranceMatcher'
import { fetchGemini } from './gemini'

export interface NextBestAction {
  id: string
  action: string
  reason: string
  priority: 'HIGH' | 'MEDIUM' | 'LOW'
  targetPath: string
}

export interface SmartTask {
  id: string
  label: string
  isCompleted: boolean
  priority: 'HIGH' | 'MEDIUM' | 'LOW'
  targetPath: string
}

export interface ProfileHealthInfo {
  score: number
  reasons: string[]
  missing: string[]
}

export interface DocumentHealthInfo {
  hasAadhaar: boolean
  hasPan: boolean
  hasPensionDoc: boolean
  hasMedicalDoc: boolean
  hasInsuranceDoc: boolean
  recommendations: string[]
}

const GEMINI_API_BASE = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent'

/* ── 1. Document Health Engine ──────────────────────────── */
export function getDocumentHealth(documents: DocumentRecord[]): DocumentHealthInfo {
  const hasAadhaar = documents.some((d) => d.category === 'Aadhaar')
  const hasPan = documents.some((d) => d.category === 'PAN')
  const hasPensionDoc = documents.some((d) => d.category === 'Pension')
  const hasMedicalDoc = documents.some((d) => d.category === 'Medical')
  const hasInsuranceDoc = documents.some((d) => d.category === 'Insurance')

  const recommendations: string[] = []
  if (!hasAadhaar) recommendations.push('Upload Aadhaar Card to verify identity for government benefits.')
  if (!hasPan) recommendations.push('Upload PAN Card for financial and pension scheme matching.')
  if (!hasPensionDoc) recommendations.push('Upload Pension documents to trace and verify monthly disbursements.')
  if (!hasMedicalDoc) recommendations.push('Upload Medical / Disability certificate to check specialized health coverage.')

  return {
    hasAadhaar,
    hasPan,
    hasPensionDoc,
    hasMedicalDoc,
    hasInsuranceDoc,
    recommendations,
  }
}

/* ── 2. Profile Health Score ────────────────────────────── */
export function calculateProfileHealth(
  profile: CitizenProfile | null,
  documents: DocumentRecord[],
  completion: ProfileCompletion,
  matchedSchemes: MatchedScheme[],
  matchedPensions: MatchedPension[],
  matchedInsurances: MatchedInsurance[],
): ProfileHealthInfo {
  const completionPercent = completion.percent
  const docHealth = getDocumentHealth(documents)

  // Document Coverage (30% weight)
  let docPoints = 0
  if (docHealth.hasAadhaar) docPoints += 40
  if (docHealth.hasPan) docPoints += 30
  if (docHealth.hasPensionDoc || docHealth.hasMedicalDoc || docHealth.hasInsuranceDoc) docPoints += 30
  const docCoverage = docPoints

  // Match Quality (20% weight)
  let matchPoints = 0
  if (matchedSchemes.some((s) => s.score >= 80)) matchPoints += 40
  if (matchedPensions.some((p) => p.isEligible)) matchPoints += 30
  if (matchedInsurances.some((i) => i.isEligible)) matchPoints += 30
  const matchQuality = matchPoints

  let score = Math.round(
    completionPercent * 0.5 + docCoverage * 0.3 + matchQuality * 0.2
  )

  // Penalties
  const missing: string[] = []
  if (!profile) {
    score = 0
    missing.push('No profile setup')
  } else {
    if (profile.age === null) {
      score -= 15
      missing.push('Age missing')
    }
    if (!profile.state) {
      score -= 15
      missing.push('State missing')
    }
    if (profile.annual_income === null) {
      score -= 10
      missing.push('Income missing')
    }
  }

  score = Math.max(0, Math.min(100, score))

  // Positive Reasons
  const reasons: string[] = []
  if (completionPercent === 100) reasons.push('Profile fully complete')
  else if (completionPercent >= 60) reasons.push('Profile details verified')

  if (docHealth.hasAadhaar) reasons.push('Aadhaar verified')
  if (docHealth.hasPan) reasons.push('PAN card verified')
  if (matchedPensions.some((p) => p.isEligible)) reasons.push('Pension eligibility identified')

  return {
    score,
    reasons,
    missing,
  }
}

/* ── 3. Next Best Action Engine ─────────────────────────── */
export function getNextBestActions(
  profile: CitizenProfile | null,
  documents: DocumentRecord[],
  completion: ProfileCompletion,
  matchedSchemes: MatchedScheme[],
  matchedPensions: MatchedPension[],
  matchedInsurances: MatchedInsurance[],
): NextBestAction[] {
  const actions: NextBestAction[] = []
  const docHealth = getDocumentHealth(documents)
  const completionPercent = completion.percent

  // 1. High Priority
  if (!docHealth.hasAadhaar) {
    actions.push({
      id: 'nba-aadhaar',
      action: 'Upload Aadhaar Card',
      reason: 'Aadhaar is required to verify identity for almost all government schemes.',
      priority: 'HIGH',
      targetPath: '/documents',
    })
  }

  if (!profile || completionPercent < 60) {
    actions.push({
      id: 'nba-profile-complete',
      action: 'Complete your Citizen Profile',
      reason: `Your profile is only ${completionPercent}% complete. Missing basic information hinders match accuracy.`,
      priority: 'HIGH',
      targetPath: '/profile',
    })
  }

  const eligibleP = matchedPensions.filter((p) => p.isEligible)
  if (eligibleP.length > 0 && !docHealth.hasPensionDoc) {
    actions.push({
      id: 'nba-apply-pension',
      action: `Apply for ${eligibleP[0].pension.shortName}`,
      reason: 'You qualify for monthly benefits under this program. Review eligibility details.',
      priority: 'HIGH',
      targetPath: '/pension',
    })
  }

  // 2. Medium Priority
  if (!docHealth.hasPan) {
    actions.push({
      id: 'nba-pan',
      action: 'Upload PAN Card',
      reason: 'Financial and tax schemes require a verified PAN card to validate income.',
      priority: 'MEDIUM',
      targetPath: '/documents',
    })
  }

  const eligibleIns = matchedInsurances.filter((i) => i.isEligible)
  if (eligibleIns.length > 0 && !docHealth.hasInsuranceDoc) {
    actions.push({
      id: 'nba-apply-insurance',
      action: `Apply for ${eligibleIns[0].insurance.shortName}`,
      reason: 'Low-cost healthcare/life insurance cover is available to you based on your profile.',
      priority: 'MEDIUM',
      targetPath: '/insurance',
    })
  }

  if (profile && (profile.is_disabled === null || profile.is_disabled === false)) {
    actions.push({
      id: 'nba-profile-disability',
      action: 'Update disability details',
      reason: 'If applicable, provide disability status to match specialized assistive schemes.',
      priority: 'MEDIUM',
      targetPath: '/profile',
    })
  }

  // 3. Low Priority
  const highMatchS = matchedSchemes.filter((s) => s.score >= 80)
  if (highMatchS.length > 0) {
    actions.push({
      id: 'nba-review-schemes',
      action: `Review matched scheme: ${highMatchS[0].scheme.shortName}`,
      reason: `You have an eligibility match score of ${highMatchS[0].score}% for this program.`,
      priority: 'LOW',
      targetPath: '/schemes',
    })
  }

  if (profile && completionPercent >= 60 && completionPercent < 100) {
    actions.push({
      id: 'nba-complete-remaining',
      action: 'Fill remaining profile details',
      reason: `Provide missing details: ${completion.missingLabels.slice(0, 2).join(', ')}.`,
      priority: 'LOW',
      targetPath: '/profile',
    })
  }

  // Sort: HIGH > MEDIUM > LOW
  const priorityMap = { HIGH: 0, MEDIUM: 1, LOW: 2 }
  return actions
    .sort((a, b) => priorityMap[a.priority] - priorityMap[b.priority])
    .slice(0, 3)
}

/* ── 4. Smart Task List ─────────────────────────────────── */
export function getSmartTaskList(
  documents: DocumentRecord[],
  completion: ProfileCompletion,
  matchedPensions: MatchedPension[],
  matchedInsurances: MatchedInsurance[],
): SmartTask[] {
  const docHealth = getDocumentHealth(documents)
  const completionPercent = completion.percent
  const tasks: SmartTask[] = []

  tasks.push({
    id: 't-profile',
    label: 'Complete Citizen Profile details',
    isCompleted: completionPercent === 100,
    priority: completionPercent < 60 ? 'HIGH' : 'LOW',
    targetPath: '/profile',
  })

  tasks.push({
    id: 't-aadhaar',
    label: 'Upload Aadhaar Card to Vault',
    isCompleted: docHealth.hasAadhaar,
    priority: 'HIGH',
    targetPath: '/documents',
  })

  tasks.push({
    id: 't-pan',
    label: 'Upload PAN Card to Vault',
    isCompleted: docHealth.hasPan,
    priority: 'MEDIUM',
    targetPath: '/documents',
  })

  const hasEligiblePension = matchedPensions.some((p) => p.isEligible)
  tasks.push({
    id: 't-pension',
    label: 'Review Pension programs',
    isCompleted: docHealth.hasPensionDoc || (matchedPensions.length > 0 && !hasEligiblePension),
    priority: hasEligiblePension ? 'HIGH' : 'LOW',
    targetPath: '/pension',
  })

  const hasEligibleInsurance = matchedInsurances.some((i) => i.isEligible)
  tasks.push({
    id: 't-insurance',
    label: 'Review Insurance options',
    isCompleted: docHealth.hasInsuranceDoc || (matchedInsurances.length > 0 && !hasEligibleInsurance),
    priority: hasEligibleInsurance ? 'MEDIUM' : 'LOW',
    targetPath: '/insurance',
  })

  return tasks
}

/* ── 5. Dynamic Gemini Proactive Summary ────────────────── */

// In-flight guard: prevents multiple simultaneous Gemini calls
let _proactiveSummaryInFlight = false

export async function explainInsightsWithAi(
  stats: {
    completionPercent: number
    docCount: number
    missingDocs: string[]
    schemeCount: number
    topActions: string[]
  },
  apiKey: string | undefined,
  language: 'en' | 'hi' | 'kn' = 'en',
): Promise<string> {
  const langName = language === 'hi' ? 'Hindi' : language === 'kn' ? 'Kannada' : 'English'

  // Deterministic fallbacks if key is missing or rate-limited
  const getFallback = () => {
    if (language === 'hi') {
      return `नमस्ते। आपकी प्रोफ़ाइल ${stats.completionPercent}% पूरी है। आपके पास ${stats.schemeCount} मेल खाती सरकारी योजनाएं हैं। हम आपके डैशबोर्ड में सूचीबद्ध शीर्ष ${stats.topActions.length} कार्यों को पूरा करने की सलाह देते हैं।`
    }
    if (language === 'kn') {
      return `ನಮಸ್ತೆ. ನಿಮ್ಮ ಪ್ರೊಫೈಲ್ ${stats.completionPercent}% ಪೂರ್ಣಗೊಂಡಿದೆ. ನೀವು ${stats.schemeCount} ಹೊಂದಾಣಿಕೆಯ ಸರ್ಕಾರಿ ಯೋಜನೆಗಳನ್ನು ಹೊಂದಿದ್ದೀರಿ. ನಿಮ್ಮ ಡ್ಯಾಶ್‌ಬೋರ್ಡ್‌ನಲ್ಲಿ ಪಟ್ಟಿ ಮಾಡಲಾದ ಪ್ರಮುಖ ${stats.topActions.length} ಕಾರ್ಯಗಳನ್ನು ಪೂರ್ಣಗೊಳಿಸಲು ನಾವು ಶಿಫಾರಸು ಮಾಡುತ್ತೇವೆ.`
    }
    return `Namaste! Your profile is ${stats.completionPercent}% complete and you qualify for ${stats.schemeCount} matched government benefits. Complete the recommended actions on your dashboard to unlock more opportunities.`
  }

  if (!apiKey) return getFallback()

  // Deduplicate: if a call is already in-flight, return fallback
  if (_proactiveSummaryInFlight) return getFallback()
  _proactiveSummaryInFlight = true

  const systemInstructions = `You are the E-Gov Proactive Assistant. Speak to a senior citizen in India.
Summarize their current status and recommended next steps in a single, friendly, respectful paragraph.
Do not use bullet points, markdown list syntax, or bold header titles. Use exactly 2-3 short, clear sentences.

CRITICAL: You MUST write the summary strictly and natively in the ${langName} language. Do not mix languages.`

  const prompt = `Context:
- Profile Completion: ${stats.completionPercent}%
- Uploaded Documents Count: ${stats.docCount}
- Missing Documents: ${stats.missingDocs.join(', ')}
- Matched Schemes Count: ${stats.schemeCount}
- Top Recommended Next Actions: ${stats.topActions.join('; ')}

Task: Write the respectful greeting and guidance paragraph in ${langName}.`

  try {
    const response = await fetchGemini(GEMINI_API_BASE, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        systemInstruction: {
          parts: [{ text: systemInstructions }],
        },
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: {
          temperature: 0.3,
          maxOutputTokens: 300,
        },
      }),
    })

    if (response.status === 429) {
      // Rate limited — return deterministic fallback silently
      return getFallback()
    }

    if (!response.ok) throw new Error(`API failure: ${response.status}`)
    const json = (await response.json()) as Record<string, any>
    const answer = json.candidates?.[0]?.content?.parts?.[0]?.text as string | undefined
    return answer ? answer.trim() : getFallback()
  } catch (err) {
    console.warn('Failed to call Gemini proactive summary', err)
    return getFallback()
  } finally {
    // Release in-flight lock after a 5-second cooldown
    setTimeout(() => { _proactiveSummaryInFlight = false }, 5000)
  }
}
