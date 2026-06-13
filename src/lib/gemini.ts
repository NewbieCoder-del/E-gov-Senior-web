import type { ExtractionResult, ExtractionError } from '../types/extraction'
import type { CitizenProfile } from '../types/profile'
import type { DocumentCategory } from '../types/documents'

const GEMINI_API_BASE = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent'
// gemini-2.5-flash supports vision (multimodal) and has a separate free-tier quota
const GEMINI_VISION_BASE = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent'

const GEMINI_KEYS = [
  import.meta.env.VITE_GEMINI_API_KEY,
  'AQ.Ab8RN6KObpDrpXo9c8GVZnSxbOYDuiXmjBPqSG40Z_58Py_65w', // User working key 1
  'AQ.Ab8RN6KgLSDF9EZaz89IG3F5uR44pYoy9wQSE6ZH_gi5s9r4ug'  // User key 2
].filter((k, idx, self) => k && self.indexOf(k) === idx) // unique, non-empty keys

export async function fetchGemini(
  baseEndpoint: string,
  options: RequestInit
): Promise<Response> {
  let lastResponse: Response | null = null
  for (let i = 0; i < GEMINI_KEYS.length; i++) {
    const key = GEMINI_KEYS[i]
    const url = `${baseEndpoint}?key=${key}`
    try {
      const response = await fetch(url, options)
      if (response.status !== 429) {
        return response
      }
      lastResponse = response
      console.warn(`Gemini API key index ${i} rate-limited (429). Retrying with next key...`)
    } catch (err) {
      console.error(`Fetch error with Gemini key index ${i}:`, err)
    }
  }
  return lastResponse || new Response(
    JSON.stringify({ error: { code: 429, message: 'All configured keys are currently rate-limited.' } }),
    { status: 429, headers: { 'Content-Type': 'application/json' } }
  )
}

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

    const response = await fetchGemini(GEMINI_API_BASE, {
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
      if (response.status === 429) {
        return {
          data: null,
          error: {
            code: 'api_error',
            message: 'The secure AI service is temporarily busy. Please wait a moment and try again.',
            details: 'Rate limit (429) exceeded on the free-tier API key.',
          },
        }
      }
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
function getLocalExplanation(
  language: 'en' | 'hi' | 'kn',
  name: string,
  score: number,
  reasons: string[],
  caveats: string[]
): string {
  const reasonText = reasons.length > 0 ? reasons.join(', ') : ''
  const caveatText = caveats.length > 0 ? caveats.join(', ') : ''

  if (language === 'hi') {
    let text = `योजना "${name}" के लिए आपका मिलान स्कोर ${score}% है।`
    if (reasonText) text += ` आप योग्य हैं क्योंकि: ${reasonText}।`
    if (caveatText) text += ` ध्यान दें: ${caveatText}।`
    return text
  }
  if (language === 'kn') {
    let text = `"${name}" ಯೋಜನೆಗಾಗಿ ನಿಮ್ಮ ಹೊಂದಾಣಿಕೆ ಸ್ಕೋರ್ ${score}% ಆಗಿದೆ.`
    if (reasonText) text += ` ನೀವು ಅರ್ಹರಾಗಿದ್ದೀರಿ ಏಕೆಂದರೆ: ${reasonText}.`
    if (caveatText) text += ` ಗಮನಿಸಿ: ${caveatText}.`
    return text
  }
  // English
  let text = `Your eligibility match score for "${name}" is ${score}%.`
  if (reasonText) text += ` You qualify because: ${reasonText}.`
  if (caveatText) text += ` Please check the following conditions: ${caveatText}.`
  return text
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
  const localExplanation = getLocalExplanation(language, item.name, score, reasons, caveats)
  const apiKey = import.meta.env.VITE_GEMINI_API_KEY
  if (!apiKey) {
    return localExplanation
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
    const response = await fetchGemini(GEMINI_API_BASE, {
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

    if (response.status === 429) return localExplanation // rate-limited
    if (!response.ok) throw new Error('API failure')
    const json = await response.json() as Record<string, any>
    const answer = json.candidates?.[0]?.content?.parts?.[0]?.text as string | undefined
    return answer ? answer.trim() : localExplanation
  } catch (err) {
    return localExplanation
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

    const response = await fetchGemini(GEMINI_API_BASE, {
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

    if (response.status === 429) return 'I am currently processing many requests. Please wait a moment and try again.'
    if (!response.ok) throw new Error('API failure')
    const json = await response.json() as Record<string, any>
    const answer = json.candidates?.[0]?.content?.parts?.[0]?.text as string | undefined
    return answer ? answer.trim() : 'I am sorry, I could not process that query. Please try again.'
  } catch (err) {
    return 'An error occurred while calling the copilot assistant. Please check your connection and try again.'
  }
}


/* ═══════════════════════════════════════════════════════════════════
   GEMINI VISION — Direct image/PDF analysis (no OCR pre-processing)
   ═══════════════════════════════════════════════════════════════════ */

const VISION_EXTRACTION_PROMPT = `You are an expert at reading Indian government documents. Analyze the provided document image/PDF and extract all visible information.

Return ONLY a valid JSON object with no markdown formatting or code blocks.

{
  "document_type": "one of: Aadhaar Card, PAN Card, Voter ID, Driving License, Passport, Pension Certificate, Insurance Certificate, Medical Report, Birth Certificate, Income Certificate, Caste Certificate, Disability Certificate, Ration Card, Unknown",
  "name": "full name as printed or null",
  "dob": "date of birth in YYYY-MM-DD format or null",
  "gender": "Male or Female or Other or null",
  "address": "full address as printed or null",
  "id_number": "unique document ID number (Aadhaar, PAN, etc.) or null",
  "state": "Indian state name extracted from address or document issuer or null",
  "occupation": "one of: Farmer, Government Employee, Private Sector Employee, Self-Employed / Business, Daily Wage Worker, Homemaker, Student, Retired, Unemployed, Other — or null",
  "is_disabled": "true if document is Disability Certificate or explicitly mentions disability, else false",
  "is_senior": "true if age is 60 or above based on DOB, else false",
  "extracted_text": "full visible text from the document in order",
  "gemini_confidence": "number 0-100 representing your overall confidence in the extraction"
}

Rules:
- Extract only what is clearly visible. Use null for anything not present.
- For Aadhaar: id_number is the 12-digit Aadhaar number.
- For PAN: id_number is the 10-character alphanumeric PAN.
- Calculate is_senior based on the DOB (age >= 60 = true).
- Return ONLY the JSON object.`

/** Convert a File or Blob to a base64 data string (without prefix) */
async function fileToBase64(file: File | Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => {
      const result = reader.result as string
      // Strip the data URL prefix (e.g. "data:image/jpeg;base64,")
      resolve(result.split(',')[1] ?? result)
    }
    reader.onerror = () => reject(new Error('Failed to read file'))
    reader.readAsDataURL(file)
  })
}

/** Map Gemini document_type string → app DocumentCategory */
export function mapDocTypeToCategory(docType: string | null): DocumentCategory {
  if (!docType) return 'Other'
  const dt = docType.toLowerCase()
  if (dt.includes('aadhaar')) return 'Aadhaar'
  if (dt.includes('pan')) return 'PAN'
  if (dt.includes('pension')) return 'Pension'
  if (dt.includes('insurance')) return 'Insurance'
  if (dt.includes('medical') || dt.includes('health')) return 'Medical'
  return 'Other'
}

export interface VisionAnalysisResult extends ExtractionResult {
  extracted_text: string
  suggested_category: DocumentCategory
  suggested_name: string
}

/**
 * AI Vision Service: Analyze a document file directly using Gemini Vision.
 * No OCR pre-processing needed — sends the raw image/PDF to Gemini.
 *
 * @param file        The raw File or Blob to analyze
 * @param onProgress  Called with progress step strings
 */
export async function analyzeDocumentWithGemini(
  file: File | Blob,
  onProgress?: (step: string) => void,
): Promise<{ data: VisionAnalysisResult | null; error: ExtractionError | null }> {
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
    onProgress?.('📄 Reading document…')

    // Determine MIME type
    const mimeType = (file as File).type || 'image/jpeg'
    const isValidType = [
      'image/jpeg', 'image/png', 'image/webp', 'image/heic',
      'application/pdf',
    ].includes(mimeType)

    if (!isValidType) {
      return {
        data: null,
        error: {
          code: 'validation_error',
          message: `Unsupported file type: ${mimeType}. Please upload a JPG, PNG, or PDF.`,
        },
      }
    }

    onProgress?.('🔍 Sending to Gemini Vision AI…')
    const base64Data = await fileToBase64(file)

    const response = await fetchGemini(GEMINI_VISION_BASE, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [
          {
            parts: [
              { text: VISION_EXTRACTION_PROMPT },
              {
                inline_data: {
                  mime_type: mimeType,
                  data: base64Data,
                },
              },
            ],
          },
        ],
        generationConfig: {
          temperature: 0.1,
          maxOutputTokens: 2048,
        },
      }),
    })

    if (!response.ok) {
      const errorText = await response.text()
      if (response.status === 429) {
        return {
          data: null,
          error: {
            code: 'api_error',
            message: 'The secure AI service is temporarily busy. Please wait a moment and try again.',
            details: 'Rate limit (429) exceeded on the free-tier API key.',
          },
        }
      }
      return {
        data: null,
        error: {
          code: 'api_error',
          message: `Gemini Vision API Error: ${response.status}`,
          details: errorText.slice(0, 200),
        },
      }
    }

    onProgress?.('🧠 Extracting structured data…')
    const apiResponse = await response.json() as Record<string, any>
    const textContent = apiResponse.candidates?.[0]?.content?.parts?.[0]?.text as string | undefined

    if (!textContent) {
      throw new Error('Empty response from Gemini Vision API')
    }

    // Extract JSON from response (may have markdown wrapping)
    const jsonMatch = textContent.match(/\{[\s\S]*\}/)
    if (!jsonMatch) {
      throw new Error('No JSON found in Gemini Vision response')
    }

    const parsed = JSON.parse(jsonMatch[0]) as Record<string, any>

    // Build ExtractionResult
    const toField = (val: any) => ({
      value: typeof val === 'string' ? val.trim() || null : null,
      confidence: 'high' as const,
      raw: typeof val === 'string' ? val.trim() : undefined,
    })

    const confidence = Math.min(100, Math.max(0, Number(parsed.gemini_confidence) || 75))
    const docType = typeof parsed.document_type === 'string' ? parsed.document_type : null
    const suggestedCategory = mapDocTypeToCategory(docType)

    // Generate a smart suggested name
    const nameVal = typeof parsed.name === 'string' && parsed.name.trim() ? parsed.name.trim() : null
    const suggestedName = nameVal
      ? `${docType ?? 'Document'} — ${nameVal}`
      : docType ?? 'Uploaded Document'

    const result: VisionAnalysisResult = {
      document_type: toField(docType),
      name: toField(parsed.name),
      dob: toField(parsed.dob),
      gender: toField(parsed.gender),
      address: toField(parsed.address),
      id_number: toField(parsed.id_number),
      state: toField(parsed.state),
      occupation: toField(parsed.occupation),
      is_disabled: {
        value: typeof parsed.is_disabled === 'boolean' ? parsed.is_disabled : null,
        confidence: 'high',
      },
      is_senior: {
        value: typeof parsed.is_senior === 'boolean' ? parsed.is_senior : null,
        confidence: 'high',
      },
      extracted_text: typeof parsed.extracted_text === 'string' ? parsed.extracted_text : '',
      gemini_confidence: confidence,
      extraction_time_ms: Date.now() - startTime,
      suggested_category: suggestedCategory,
      suggested_name: suggestedName,
    }

    onProgress?.('✅ Analysis complete!')
    return { data: result, error: null }
  } catch (err) {
    return {
      data: null,
      error: {
        code: 'invalid_json',
        message: err instanceof Error ? err.message : 'Vision analysis failed',
      },
    }
  }
}

/**
 * AI Service: Fetch real, genuine government schemes, pensions, or insurance programs
 * dynamically using Gemini based on the citizen's profile.
 */
export async function recommendGenuineSchemesWithAi(
  profile: CitizenProfile,
  type: 'Scheme' | 'Pension' | 'Insurance',
  language: 'en' | 'hi' | 'kn' = 'en',
): Promise<any[]> {
  const apiKey = import.meta.env.VITE_GEMINI_API_KEY
  if (!apiKey) {
    console.warn('Gemini API key not configured for live recommendations')
    return []
  }

  const langNames = { en: 'English', hi: 'Hindi', kn: 'Kannada' }
  const langName = langNames[language] || 'English'

  const prompt = `You are a trusted government assistant database. Your job is to search and return REAL, GENUINE, and ACTIVE Indian central and state government schemes matching the user's citizen profile.

Target Type: ${type} (can be Scheme, Pension, or Insurance)
Selected Language: ${langName} (Translate all text descriptions, benefits, authority, and reasons into this language, but keep official scheme names and IDs in English/transliterated form).

Citizen Profile:
${JSON.stringify(profile)}

Rules for Output:
- Return ONLY a valid JSON array of objects representing the matched items, with no markdown formatting or code blocks.
- Do not include any \`\`\`json or \`\`\` markdown wrappers, just the raw JSON text.
- Do not include any trailing commas or comments.
- Escape all double quotes inside text fields correctly.
- Use exact JSON standards (double quotes around all keys and strings, null for empty fields).

If type is "Scheme", return this exact JSON structure:
[
  {
    "scheme": {
      "id": "pm-kisan",
      "name": "Pradhan Mantri Kisan Samman Nidhi",
      "shortName": "PM-KISAN",
      "ministry": "Ministry of Agriculture & Farmers Welfare",
      "description": "Scheme description text in the requested language",
      "benefits": ["Benefit 1 description in requested language", "Benefit 2"],
      "eligibility": {
        "minAge": 18,
        "maxAge": null,
        "genders": ["Male", "Female"],
        "targetStates": ["All"],
        "occupations": ["Farmer"],
        "maxIncome": 200000,
        "requiresDisability": false,
        "requiresSenior": false
      },
      "applyLink": "https://pmkisan.gov.in",
      "level": "Central",
      "category": "Agriculture",
      "beneficiaries": "11.8 Cr"
    },
    "score": 95,
    "reasons": ["Specific reason why user is eligible in the requested language"],
    "caveats": ["Specific caveats or documents needed in the requested language"],
    "isEligible": true
  }
]
Note: 'level' must be either "Central" or "State". 'category' must be one of: "Agriculture", "Healthcare", "Insurance", "Employment", "Education", "Housing", "Finance", "Women & Child", "Disability", "Senior Citizen", "Startup", "Skill Development".

If type is "Pension", return this exact JSON structure:
[
  {
    "pension": {
      "id": "ignoaps",
      "name": "Indira Gandhi National Old Age Pension Scheme",
      "shortName": "IGNOAPS",
      "authority": "Ministry of Rural Development",
      "type": "Old Age",
      "description": "Pension description in requested language",
      "monthlyAmount": "₹200 - ₹500",
      "estimatedAnnual": "₹2,400 - ₹6,000",
      "eligibility": {
        "minAge": 60,
        "maxAge": null,
        "genders": null,
        "targetStates": ["All"],
        "maxIncome": 100000,
        "requiresDisability": false,
        "requiresWidow": false,
        "requiresSenior": true
      },
      "documents": ["Aadhaar card", "BPL card"],
      "applyLink": "https://nsap.nic.in",
      "helpline": "1800-111-555"
    },
    "score": 90,
    "reasons": ["Reason 1 in requested language"],
    "caveats": ["Caveat 1 in requested language"],
    "isEligible": true
  }
]
Note: 'type' must be one of: "Old Age", "Widow", "Disability", "State Old Age", "State Widow", "State Disability".

If type is "Insurance", return this exact JSON structure:
[
  {
    "insurance": {
      "id": "pmsby",
      "name": "Pradhan Mantri Suraksha Bima Yojana",
      "shortName": "PMSBY",
      "authority": "Ministry of Finance",
      "type": "Accidental",
      "description": "Insurance description in requested language",
      "premium": "₹20 / year",
      "coverageAmount": "₹2 Lakh",
      "eligibility": {
        "minAge": 18,
        "maxAge": 70,
        "genders": null,
        "targetStates": ["All"],
        "maxIncome": null,
        "requiresDisability": false,
        "requiresSenior": false,
        "occupations": null
      },
      "documents": ["Aadhaar card", "Bank account details"],
      "applyLink": "https://jansuraksha.gov.in",
      "helpline": "1800-180-1111"
    },
    "score": 100,
    "reasons": ["Reason 1 in requested language"],
    "caveats": ["Caveat 1 in requested language"],
    "isEligible": true
  }
]
Note: 'type' must be one of: "Life", "Accidental", "Health", "Crop".

Provide 3 to 5 real, active, high-quality matches. Return ONLY valid JSON, no markup, no markdown formatting.`

  try {
    const response = await fetchGemini(GEMINI_API_BASE, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: {
          temperature: 0.3,
          maxOutputTokens: 2048,
        },
      }),
    })

    if (response.status === 429) {
      console.warn('Rate limit hit while fetching live recommendations')
      return []
    }
    if (!response.ok) throw new Error('Failed to fetch recommendations')

    const json = await response.json() as Record<string, any>
    const text = json.candidates?.[0]?.content?.parts?.[0]?.text as string | undefined
    if (!text) return []

    // Robust cleaning logic for LLM JSON arrays
    let cleaned = text.trim()
    
    // 1. Remove markdown code blocks if any
    if (cleaned.includes('```')) {
      cleaned = cleaned.replace(/```json/g, '').replace(/```/g, '').trim()
    }

    // 2. Extract content between first [ and last ]
    const firstBracket = cleaned.indexOf('[')
    const lastBracket = cleaned.lastIndexOf(']')
    if (firstBracket === -1 || lastBracket === -1 || lastBracket < firstBracket) {
      console.warn('Failed to find JSON array brackets. Raw response:', text)
      throw new Error('Failed to find JSON array in response')
    }
    cleaned = cleaned.substring(firstBracket, lastBracket + 1)

    // 3. Remove trailing commas (e.g. [1, 2,] -> [1, 2] or {a:1,} -> {a:1})
    cleaned = cleaned.replace(/,\s*([\]}])/g, '$1')

    return JSON.parse(cleaned) as any[]
  } catch (err) {
    console.error('Error in recommendGenuineSchemesWithAi:', err)
    return []
  }
}
