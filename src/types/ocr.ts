export type OcrStatus = 'idle' | 'fetching' | 'rendering' | 'processing' | 'done' | 'error'

export interface OcrProgress {
  status: OcrStatus
  /** 0–100 overall progress */
  percent: number
  /** Human-readable current step */
  step: string
}

export interface OcrResult {
  text: string
  /** Processing time in milliseconds */
  durationMs: number
  /** Tesseract confidence 0–100 */
  confidence: number
  /** Number of pages processed (1 for images, n for PDF) */
  pagesProcessed: number
}
