import type { CitizenProfile } from './profile'

export interface ProfileSuggestion {
  sourceDocId: string
  sourceDocName: string
  docType: string
  extractedFields: Partial<CitizenProfile>
  timestamp: string
}

export interface SuggestionComparisonRow {
  field: keyof CitizenProfile
  label: string
  currentValue: string
  suggestedValue: string
  rawSuggestedValue: string | number | boolean | null
  status: 'new' | 'changed' | 'identical'
  accepted: boolean
}
