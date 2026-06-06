import type { ExtractionResult, ExtractionError } from '../types/extraction'

const GEMINI_API_BASE = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent'

const EXTRACTION_PROMPT = `Extract structured data from the following OCR text. Return ONLY a valid JSON object with no markdown formatting or code blocks. Use null for missing fields.

OCR Text:
---
{OCR_TEXT}
---

Return this exact JSON structure with extracted values:
{
  "document_type": "string (Aadhaar/PAN/Driving License/Passport/Voter ID/Medical Report/Insurance Certificate/Pension Certificate/Other/Unknown)",
  "name": "string or null",
  "dob": "string (YYYY-MM-DD format) or null",
  "gender": "string (M/F/Other) or null",
  "address": "string or null",
  "id_number": "string or null",
  "gemini_confidence": "number (0-100, overall confidence in extraction)"
}

Rules:
- Extract only what's clearly visible in the OCR text
- Use null for fields that cannot be determined
- For DOB, use YYYY-MM-DD format if possible
- For addresses, keep them concise
- gemini_confidence should reflect overall quality of extraction
- Return ONLY the JSON object, nothing else`

function isValidExtractionJson(data: unknown): data is Omit<ExtractionResult, 'extraction_time_ms'> & { gemini_confidence: number } {
  if (!data || typeof data !== 'object') return false

  const obj = data as Record<string, unknown>

  return (
    obj.document_type !== undefined &&
    obj.name !== undefined &&
    obj.dob !== undefined &&
    obj.gender !== undefined &&
    obj.address !== undefined &&
    obj.id_number !== undefined &&
    typeof obj.gemini_confidence === 'number' &&
    obj.gemini_confidence >= 0 &&
    obj.gemini_confidence <= 100
  )
}

function normalizeGeminiResponse(rawJson: Record<string, unknown>): ExtractionResult {
  const toField = (val: unknown, defaultConfidence: 'low' | 'medium' = 'medium') => ({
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
    address: toField(rawJson.address),
    id_number: toField(rawJson.id_number),
    extraction_time_ms: 0,
    gemini_confidence: confidence,
  }
}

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
    onProgress?.('Sending text to Gemini…')

    const prompt = EXTRACTION_PROMPT.replace('{OCR_TEXT}', ocrText)

    console.log('=== GEMINI API REQUEST ===')
    console.log('Endpoint:', GEMINI_API_BASE)
    console.log('OCR Text Length:', ocrText.length)
    console.log('Prompt Length:', prompt.length)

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

    console.log('Response Status:', response.status, response.statusText)
    console.log('=========================')

    if (!response.ok) {
      const errorText = await response.text()
      console.error('=== GEMINI API ERROR ===')
      console.error('Status Code:', response.status)
      console.error('Status Text:', response.statusText)
      console.error('Response Body:', errorText)
      try {
        const errorJson = JSON.parse(errorText)
        console.error('Parsed JSON:', JSON.stringify(errorJson, null, 2))
      } catch (e) {
        console.error('Could not parse as JSON')
      }
      console.error('========================')
      return {
        data: null,
        error: {
          code: 'api_error',
          message: `Gemini API error: HTTP ${response.status}`,
          details: errorText.slice(0, 200),
        },
      }
    }

    onProgress?.('Parsing Gemini response…')
    const apiResponse = await response.json() as Record<string, unknown>

    const content = (apiResponse.candidates as Array<Record<string, unknown>>)?.[0]?.content as Record<string, unknown> | undefined
    const textContent = (content?.parts as Array<Record<string, string>>)?.[0]?.text as string | undefined

    if (!textContent) {
      return {
        data: null,
        error: {
          code: 'invalid_json',
          message: 'No text content in Gemini response',
        },
      }
    }

    onProgress?.('Validating extracted data…')

    let jsonMatch = textContent.match(/\{[\s\S]*\}/)
    if (!jsonMatch) {
      return {
        data: null,
        error: {
          code: 'invalid_json',
          message: 'Could not find JSON in response',
          details: textContent.slice(0, 100),
        },
      }
    }

    let extractedJson: unknown
    try {
      extractedJson = JSON.parse(jsonMatch[0])
    } catch (e) {
      return {
        data: null,
        error: {
          code: 'invalid_json',
          message: 'Invalid JSON from Gemini',
          details: (e as Error).message,
        },
      }
    }

    if (!isValidExtractionJson(extractedJson)) {
      return {
        data: null,
        error: {
          code: 'validation_error',
          message: 'Response missing required fields or invalid format',
        },
      }
    }

    const result = normalizeGeminiResponse(extractedJson)
    result.extraction_time_ms = Date.now() - startTime

    return { data: result, error: null }
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown error during extraction'
    return {
      data: null,
      error: {
        code: 'unknown',
        message: `Extraction failed: ${message}`,
      },
    }
  }
}
