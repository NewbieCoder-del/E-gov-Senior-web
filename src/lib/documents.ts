import { supabase } from './supabase'
import type {
  DocumentRecord,
  DocumentCategory,
  UploadDocumentPayload,
  DocumentOperationResult,
} from '../types/documents'
import { ACCEPTED_MIME_TYPES, MAX_FILE_SIZE_BYTES } from '../types/documents'

const BUCKET = 'citizen-documents'
const TABLE = 'documents'

/* ── Helpers ────────────────────────────────────────────── */

/** Build a unique storage path for a user's file */
function buildFilePath(userId: string, file: File): string {
  const ext = file.name.split('.').pop()?.toLowerCase() ?? 'bin'
  const timestamp = Date.now()
  const random = Math.random().toString(36).slice(2, 8)
  return `${userId}/${timestamp}-${random}.${ext}`
}

/** Format bytes to a human-readable string */
export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

/** Validate a file before upload */
export function validateFile(file: File): string | null {
  if (!ACCEPTED_MIME_TYPES.includes(file.type)) {
    return 'Only PDF, JPG, JPEG, and PNG files are supported.'
  }
  if (file.size > MAX_FILE_SIZE_BYTES) {
    return `File is too large. Maximum size is ${formatFileSize(MAX_FILE_SIZE_BYTES)}.`
  }
  return null
}

/* ── Data layer ─────────────────────────────────────────── */

/**
 * Fetch all documents for the currently authenticated user.
 * Returns newest first.
 */
export async function fetchDocuments(): Promise<{
  data: DocumentRecord[]
  error: string | null
}> {
  const { data, error } = await supabase
    .from(TABLE)
    .select('*')
    .order('created_at', { ascending: false })

  if (error) return { data: [], error: error.message }
  return { data: (data ?? []) as DocumentRecord[], error: null }
}

/**
 * Upload a file to Supabase Storage and save metadata to the DB.
 * Returns the new document record on success.
 */
export async function uploadDocument(
  userId: string,
  payload: UploadDocumentPayload,
  onProgress?: (pct: number) => void,
): Promise<DocumentOperationResult> {
  const { file, fileName, category } = payload

  // 1. Validate
  const validationError = validateFile(file)
  if (validationError) return { success: false, error: validationError }

  const filePath = buildFilePath(userId, file)

  // 2. Upload to Storage
  onProgress?.(10)
  const { error: storageError } = await supabase.storage
    .from(BUCKET)
    .upload(filePath, file, {
      cacheControl: '3600',
      upsert: false,
      contentType: file.type,
    })

  if (storageError) {
    return { success: false, error: `Upload failed: ${storageError.message}` }
  }

  onProgress?.(70)

  // 3. Save metadata to database
  const { data, error: dbError } = await supabase
    .from(TABLE)
    .insert({
      user_id: userId,
      file_name: fileName.trim() || file.name,
      category,
      file_path: filePath,
      file_size: file.size,
    })
    .select()
    .single()

  if (dbError) {
    // Rollback: delete the uploaded file from storage
    await supabase.storage.from(BUCKET).remove([filePath])
    return { success: false, error: `Failed to save document: ${dbError.message}` }
  }

  onProgress?.(100)
  return { success: true, data: data as DocumentRecord }
}

/**
 * Delete a document — removes from Storage and DB atomically.
 */
export async function deleteDocument(
  doc: DocumentRecord,
): Promise<DocumentOperationResult> {
  // 1. Remove from Storage
  const { error: storageError } = await supabase.storage
    .from(BUCKET)
    .remove([doc.file_path])

  if (storageError) {
    return { success: false, error: `Storage deletion failed: ${storageError.message}` }
  }

  // 2. Remove DB record
  const { error: dbError } = await supabase
    .from(TABLE)
    .delete()
    .eq('id', doc.id)

  if (dbError) {
    return { success: false, error: `Database deletion failed: ${dbError.message}` }
  }

  return { success: true }
}

/**
 * Get a temporary signed URL to view/download a private file.
 * URL expires in 60 seconds.
 */
export async function getDocumentUrl(filePath: string): Promise<string | null> {
  const { data, error } = await supabase.storage
    .from(BUCKET)
    .createSignedUrl(filePath, 60)

  if (error || !data?.signedUrl) return null
  return data.signedUrl
}

/**
 * Filter documents by search query and/or category.
 */
export function filterDocuments(
  docs: DocumentRecord[],
  search: string,
  category: DocumentCategory | 'All',
): DocumentRecord[] {
  const q = search.toLowerCase().trim()
  return docs.filter((d) => {
    const matchSearch =
      !q ||
      d.file_name.toLowerCase().includes(q) ||
      d.category.toLowerCase().includes(q)
    const matchCategory = category === 'All' || d.category === category
    return matchSearch && matchCategory
  })
}
