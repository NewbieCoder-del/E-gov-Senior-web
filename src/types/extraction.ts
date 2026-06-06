export type DocumentTypeValue =
  | 'Aadhaar'
  | 'PAN'
  | 'Driving License'
  | 'Passport'
  | 'Voter ID'
  | 'Medical Report'
  | 'Insurance Certificate'
  | 'Pension Certificate'
  | 'Other'
  | 'Unknown'

export interface ExtractedField {
  value: string | null
  confidence: 'high' | 'medium' | 'low' | 'unknown'
  raw?: string
}

export interface ExtractionResult {
  document_type: ExtractedField
  name: ExtractedField
  dob: ExtractedField
  gender: ExtractedField
  address: ExtractedField
  id_number: ExtractedField
  extraction_time_ms: number
  gemini_confidence: number
  state?: ExtractedField
  occupation?: ExtractedField
  is_disabled?: { value: boolean | null; confidence: 'high' | 'medium' | 'low' | 'unknown' }
  is_senior?: { value: boolean | null; confidence: 'high' | 'medium' | 'low' | 'unknown' }
}

export interface ExtractionError {
  code: 'api_error' | 'invalid_json' | 'validation_error' | 'unknown'
  message: string
  details?: string
}
