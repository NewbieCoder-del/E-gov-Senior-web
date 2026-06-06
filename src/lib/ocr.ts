/**
 * OCR Service
 *
 * Supports JPG / JPEG / PNG → direct Tesseract.js
 * Supports PDF → PDF.js renders page to canvas → Tesseract.js
 *
 * No Gemini, no structured extraction, no DB writes.
 */

import { createWorker } from 'tesseract.js'
import type { OcrProgress, OcrResult } from '../types/ocr'

/* ── PDF.js lazy import ─────────────────────────────────── */
async function getPdfJs() {
  const pdfjsLib = await import('pdfjs-dist')
  // Use the bundled legacy worker (avoids separate worker file issues in Vite)
  pdfjsLib.GlobalWorkerOptions.workerSrc = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjsLib.version}/pdf.worker.min.mjs`
  return pdfjsLib
}

/* ── Helpers ────────────────────────────────────────────── */

function getExtension(filePath: string): string {
  return (filePath.split('.').pop() ?? '').toLowerCase()
}

/** Render a single PDF page to an HTMLCanvasElement */
async function renderPdfPageToCanvas(
  pdfBlob: Blob,
  pageNum = 1,
  onStep?: (s: string) => void,
): Promise<HTMLCanvasElement> {
  onStep?.('Loading PDF renderer…')
  const pdfjsLib = await getPdfJs()

  const arrayBuffer = await pdfBlob.arrayBuffer()
  const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise
  const totalPages = pdf.numPages

  onStep?.(`Rendering page ${pageNum} of ${totalPages}…`)
  const page = await pdf.getPage(pageNum)

  // Scale to ~200 DPI equivalent for good OCR accuracy
  const scale = 2.0
  const viewport = page.getViewport({ scale })
  const canvas = document.createElement('canvas')
  canvas.width = viewport.width
  canvas.height = viewport.height

  const ctx = canvas.getContext('2d')!
  await page.render({ canvas, canvasContext: ctx, viewport }).promise

  return canvas
}

/* ── Main OCR function ──────────────────────────────────── */

/**
 * Run OCR on a document fetched from a signed URL.
 *
 * @param signedUrl   Temporary URL from Supabase Storage
 * @param filePath    Original storage path (used to detect file type)
 * @param onProgress  Called repeatedly with progress updates 0–100
 */
export async function runOcr(
  signedUrl: string,
  filePath: string,
  onProgress: (p: OcrProgress) => void,
): Promise<OcrResult> {
  const startTime = Date.now()
  const ext = getExtension(filePath)
  const isPdf = ext === 'pdf'

  // Step 1 – Fetch file
  onProgress({ status: 'fetching', percent: 5, step: 'Downloading document…' })
  const response = await fetch(signedUrl)
  if (!response.ok) throw new Error(`Failed to fetch document (HTTP ${response.status})`)
  const blob = await response.blob()

  let ocrSource: HTMLCanvasElement | string      // canvas or object URL
  let pagesProcessed = 1

  if (isPdf) {
    // Step 2 – Render PDF page to canvas
    onProgress({ status: 'rendering', percent: 20, step: 'Rendering PDF page…' })
    const canvas = await renderPdfPageToCanvas(blob, 1, (step) => {
      onProgress({ status: 'rendering', percent: 30, step })
    })
    ocrSource = canvas
  } else {
    // Step 2 – Create an object URL for the image blob
    onProgress({ status: 'rendering', percent: 20, step: 'Preparing image…' })
    ocrSource = URL.createObjectURL(blob)
  }

  // Step 3 – Run Tesseract
  onProgress({ status: 'processing', percent: 40, step: 'Starting OCR engine…' })

  const worker = await createWorker('eng', 1, {
    logger: (m) => {
      if (m.status === 'recognizing text') {
        const pct = 40 + Math.round((m.progress ?? 0) * 55) // 40–95%
        onProgress({
          status: 'processing',
          percent: pct,
          step: `Recognising text… ${Math.round((m.progress ?? 0) * 100)}%`,
        })
      }
    },
  })

  const { data } = await worker.recognize(ocrSource)
  await worker.terminate()

  // Cleanup object URL if we created one
  if (typeof ocrSource === 'string') URL.revokeObjectURL(ocrSource)

  const durationMs = Date.now() - startTime

  onProgress({ status: 'done', percent: 100, step: 'Complete' })

  return {
    text: data.text.trim(),
    durationMs,
    confidence: Math.round(data.confidence),
    pagesProcessed,
  }
}

/** Format milliseconds into a human-readable duration string */
export function formatDuration(ms: number): string {
  if (ms < 1000) return `${ms}ms`
  return `${(ms / 1000).toFixed(1)}s`
}
