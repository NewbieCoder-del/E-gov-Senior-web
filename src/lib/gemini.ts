import type { ExtractionResult, ExtractionError } from '../types/extraction'
import type { CitizenProfile } from '../types/profile'

const GEMINI_API_BASE = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent'

const EXTRACTION_PROMPT = `Extract structured data from the following OCR text. Return ONLY a valid JSON object with no markdown formatting or code blocks. Use null for missing fields.

OCR Text:
---
{OCR_TEXT}
---

Return this exact JSON structure with extracted values:
{
  "document_type": "string (Aadhaar Card/PAN Card/Voter ID/Driving License/Pension Card/Disability Certificate/Health Insurance Card/Unknown Document)",
  "name": "string or null",
  "dob": "string (YYYY-MM-DD format) or null",
  "gender": "string (Male/Female/Other) or null",
  "state": "string (matched exactly with one of standard Indian states/UTs or null)",
  "occupation": "string (matched with Farmer/Government Employee/Private Sector Employee/Self-Employed / Business/Daily Wage Worker/Homemaker/Student/Retired/Unemployed/Other or null)",
  "is_disabled": "boolean or null",
  "is_senior": "boolean or null",
  "id_number": "string or null",
  "gemini_confidence": "number (0-100, overall confidence in extraction)"
}

Rules:
- Extract only what's clearly visible in the OCR text.
- If the state in the address matches an Indian state (e.g. Karnataka, Uttar Pradesh, Rajasthan), extract the exact state name.
- If the document is a Disability Certificate or explicitly states a physical disability (e.g., locomotor, visual, 40%+ disability), set is_disabled to true.
- If the person's age calculates to 60+ (based on DOB or explicit age text), set is_senior to true.
- Return ONLY the JSON object, nothing else.`

function isValidExtractionJson(data: unknown): data is any {
  if (!data || typeof data !== 'object') return false
  const obj = data as Record<string, any>
  return (
    obj.document_type !== undefined &&
    obj.name !== undefined &&
    obj.dob !== undefined &&
    obj.gender !== undefined &&
    obj.id_number !== undefined
  )
}

function normalizeExtractionResponse(rawJson: Record<string, any>): ExtractionResult {
  const toField = (val: any, defaultConfidence: 'high' | 'medium' = 'medium') => ({
    value: typeof val === 'string' ? val.trim() || null : null,
    confidence: defaultConfidence,
    raw: typeof val === 'string' ? val.trim() : undefined,
  })

  const confidence = Math.min(100, Math.max(0, Number(rawJson.gemini_confidence) || 0))

  return {
    document_type: toField(rawJson.document_type),
    name: toField(rawJson.name),
    dob: toField(rawJson.dob),
    gender: toField(rawJson.gender),
    address: toField(rawJson.address || null),
    id_number: toField(rawJson.id_number),
    extraction_time_ms: 0,
    gemini_confidence: confidence,
    state: toField(rawJson.state),
    occupation: toField(rawJson.occupation),
    is_disabled: {
      value: typeof rawJson.is_disabled === 'boolean' ? rawJson.is_disabled : null,
      confidence: 'medium',
    },
    is_senior: {
      value: typeof rawJson.is_senior === 'boolean' ? rawJson.is_senior : null,
      confidence: 'medium',
    },
  }
}

/**
 * AI Service: Extract structured data from document OCR text.
 */
export async function extractWithGemini(
  ocrText: string,
  onProgress?: (step: string) => void,
): Promise<{ data: ExtractionResult | null; error: ExtractionError | null }> {
  const apiKey = import.meta.env.VITE_GEMINI_API_KEY
  if (!apiKey) {
    return {
      data: null,
      error: {
        code: 'api_error',
        message: 'Gemini API key not configured',
        details: 'VITE_GEMINI_API_KEY not found in environment',
      },
    }
  }

  const startTime = Date.now()
  try {
    onProgress?.('Extracting document type & details…')
    const prompt = EXTRACTION_PROMPT.replace('{OCR_TEXT}', ocrText)

    const response = await fetch(`${GEMINI_API_BASE}?key=${apiKey}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: {
          temperature: 0.1,
          maxOutputTokens: 1024,
        },
      }),
    })

    if (!response.ok) {
      const errorText = await response.text()
      return {
        data: null,
        error: {
          code: 'api_error',
          message: `Gemini API HTTP Error: ${response.status}`,
          details: errorText.slice(0, 150),
        },
      }
    }

    onProgress?.('Analyzing structure…')
    const apiResponse = await response.json() as Record<string, any>
    const content = apiResponse.candidates?.[0]?.content
    const textContent = content?.parts?.[0]?.text as string | undefined

    if (!textContent) {
      throw new Error('Empty response from Gemini API')
    }

    const jsonMatch = textContent.match(/\{[\s\S]*\}/)
    if (!jsonMatch) {
      throw new Error('Failed to find JSON block in Gemini output')
    }

    const parsed = JSON.parse(jsonMatch[0])
    if (!isValidExtractionJson(parsed)) {
      throw new Error('Extracted JSON violates expected schema')
    }

    const result = normalizeExtractionResponse(parsed)
    result.extraction_time_ms = Date.now() - startTime

    return { data: result, error: null }
  } catch (err) {
    return {
      data: null,
      error: {
        code: 'invalid_json',
        message: err instanceof Error ? err.message : 'JSON parsing error',
      },
    }
  }
}

/**
 * AI Service: Explain eligibility / non-eligibility for schemes/pensions/insurance to a senior citizen.
 */
export async function explainEligibility(
  profile: CitizenProfile | null,
  item: { name: string; description: string },
  itemType: 'Scheme' | 'Pension' | 'Insurance',
  score: number,
  reasons: string[],
  caveats: string[],
  language: 'en' | 'hi' | 'kn' = 'en',
): Promise<string> {
  const apiKey = import.meta.env.VITE_GEMINI_API_KEY
  if (!apiKey) {
    return 'Copilot explanation is currently offline. Please review the criteria reasons and caveats listed above.'
  }

  const profileJson = JSON.stringify(profile || { age: 'unknown', state: 'unknown' })
  const langName = language === 'hi' ? 'Hindi' : language === 'kn' ? 'Kannada' : 'English'
  const prompt = `Explain government service eligibility to a senior citizen in India in a simple, friendly, respectful, and direct manner.
Do not use bullet points, markdown syntax, or headers. Use 2-3 short, clear sentences.

CRITICAL: You MUST write the explanation strictly and natively in the ${langName} language. Do not use English words unless they are official scheme names (e.g. Ayushman Bharat, PM-KISAN, etc.).

Context:
- Citizen Profile: ${profileJson}
- Service Type: ${itemType}
- Name: ${item.name}
- Description: ${item.description}
- Match Score: ${score}%
- Mapped Qualify Reasons: ${reasons.join('; ')}
- Mapped Caveats/Warnings: ${caveats.join('; ')}

Task: Write a simple explanation paragraph summarizing why they qualify or what eligibility conditions are outstanding in ${langName}.`

  try {
    const response = await fetch(`${GEMINI_API_BASE}?key=${apiKey}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: {
          temperature: 0.2,
          maxOutputTokens: 300,
        },
      }),
    })

    if (!response.ok) throw new Error('API failure')
    const json = await response.json() as Record<string, any>
    const answer = json.candidates?.[0]?.content?.parts?.[0]?.text as string | undefined
    return answer ? answer.trim() : 'Review the detailed eligibility criteria matching your profile above.'
  } catch (err) {
    return 'Unable to load explanation at the moment. Please refer to the criteria bullets.'
  }
}

/**
 * AI Service: Answer citizen questions using local context.
 * Accepts pre-computed proactive context so Gemini responds
 * with full situational awareness — zero extra API calls.
 */
export async function askCopilot(
  userQuery: string,
  history: Array<{ role: 'user' | 'model'; content: string }>,
  context: {
    profile: CitizenProfile | null
    documents: Array<{ file_name: string; category: string }>
    matchedSchemes: Array<{ scheme: { name: string; shortName: string }; score: number }>
    matchedPensions: Array<{ pension: { name: string; shortName: string }; score: number; isEligible: boolean }>
    matchedInsurances: Array<{ insurance: { name: string; shortName: string }; score: number; isEligible: boolean }>
    language?: 'en' | 'hi' | 'kn'
    // Phase 14D: proactive context — injected from ProactiveContext, no extra Gemini calls
    proactiveSummary?: string | null
    nextActions?: string[]
    healthScore?: number
  },
): Promise<string> {
  const apiKey = import.meta.env.VITE_GEMINI_API_KEY
  if (!apiKey) {
    return 'Copilot assistance is offline. Please check your network or API keys.'
  }

  const langName = context.language === 'hi' ? 'Hindi' : context.language === 'kn' ? 'Kannada' : 'English'

  // Build proactive context block only when data is available (no extra Gemini call)
  const proactiveBlock = [
    context.healthScore !== undefined
      ? `- Profile Health Score: ${context.healthScore}/100`
      : null,
    context.nextActions && context.nextActions.length > 0
      ? `- Top Recommended Actions: ${context.nextActions.join('; ')}`
      : null,
    context.proactiveSummary
      ? `- AI Proactive Summary: ${context.proactiveSummary}`
      : null,
  ]
    .filter(Boolean)
    .join('\n')

  const systemInstructions = `You are the E-Gov Citizen Copilot, a helpful, respectful, and patient AI assistant designed for senior citizens in India.
Use the provided local context as your source of truth. Always respond in simple, direct language in a few short sentences.
Do not reference JSON structure or raw code. Address the user directly.

CRITICAL: You MUST converse with the user and respond strictly and natively in the ${langName} language. Do not mix other languages. Keep official scheme names (like Ayushman Bharat, PM-KISAN, PMJJBY, etc.) in English, but speak and write the surrounding context in ${langName}.

Citizen Context:
- Profile: ${JSON.stringify(context.profile || {})}
- Uploaded Documents: ${JSON.stringify(context.documents)}
- Matched Schemes: ${JSON.stringify(context.matchedSchemes.slice(0, 5))}
- Matched Pensions: ${JSON.stringify(context.matchedPensions.slice(0, 5))}
- Matched Insurances: ${JSON.stringify(context.matchedInsurances.slice(0, 5))}
${proactiveBlock ? `\nProactive Intelligence (pre-computed, use to guide answers):\n${proactiveBlock}` : ''}
`

  try {
    const formattedHistory = history.map(h => ({
      role: h.role,
      parts: [{ text: h.content }]
    }))

    const contents = [
      ...formattedHistory,
      { role: 'user', parts: [{ text: userQuery }] }
    ]

    const response = await fetch(`${GEMINI_API_BASE}?key=${apiKey}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        systemInstruction: {
          parts: [{ text: systemInstructions }]
        },
        contents,
        generationConfig: {
          temperature: 0.6,
          maxOutputTokens: 600,
        },
      }),
    })

    if (!response.ok) throw new Error('API failure')
    const json = await response.json() as Record<string, any>
    const answer = json.candidates?.[0]?.content?.parts?.[0]?.text as string | undefined
    return answer ? answer.trim() : 'I am sorry, I could not process that query. Please try again.'
  } catch (err) {
    return 'An error occurred while calling the copilot assistant. Please check your connection and try again.'
  }
}

