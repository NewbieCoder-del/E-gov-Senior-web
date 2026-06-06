export type DocumentCategory =
  | 'Aadhaar'
  | 'PAN'
  | 'Pension'
  | 'Insurance'
  | 'Medical'
  | 'Other'

export const DOCUMENT_CATEGORIES: DocumentCategory[] = [
  'Aadhaar',
  'PAN',
  'Pension',
  'Insurance',
  'Medical',
  'Other',
]

export const ACCEPTED_MIME_TYPES = [
  'application/pdf',
  'image/jpeg',
  'image/jpg',
  'image/png',
]

export const ACCEPTED_EXTENSIONS = '.pdf,.jpg,.jpeg,.png'

export const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024 // 10 MB

export interface DocumentRecord {
  id: string
  user_id: string
  file_name: string
  category: DocumentCategory
  file_path: string
  file_size: number
  created_at: string
}

export interface UploadDocumentPayload {
  file: File
  fileName: string
  category: DocumentCategory
}

export interface DocumentOperationResult {
  success: boolean
  error?: string
  data?: DocumentRecord
}
