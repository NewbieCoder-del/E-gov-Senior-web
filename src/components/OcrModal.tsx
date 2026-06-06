import { useState, useEffect, useRef } from 'react'
import {
  X,
  ScanText,
  CheckCircle,
  AlertCircle,
  Loader2,
  Copy,
  Clock,
  FileText,
  Gauge,
  ChevronDown,
  ChevronUp,
  Sparkles,
} from 'lucide-react'
import { runOcr, formatDuration } from '../lib/ocr'
import { extractWithGemini } from '../lib/gemini'
import { getDocumentUrl } from '../lib/documents'
import type { DocumentRecord } from '../types/documents'
import type { OcrProgress, OcrResult } from '../types/ocr'
import type { ExtractionResult } from '../types/extraction'
import { useProfile } from '../contexts/ProfileContext'

interface OcrModalProps {
  document: DocumentRecord
  onClose: () => void
}

type Phase = 'ready' | 'running' | 'done' | 'error' | 'extracting' | 'extracted'

export function OcrModal({ document, onClose }: OcrModalProps) {
  const [phase, setPhase] = useState<Phase>('ready')
  const [progress, setProgress] = useState<OcrProgress>({
    status: 'idle',
    percent: 0,
    step: 'Ready to process',
  })
  const [result, setResult] = useState<OcrResult | null>(null)
  const [error, setError] = useState('')
  const [copied, setCopied] = useState(false)
  const [textExpanded, setTextExpanded] = useState(true)
  const [extractionResult, setExtractionResult] = useState<ExtractionResult | null>(null)
  const [extractionError, setExtractionError] = useState('')
  const [extractionProgress, setExtractionProgress] = useState('')
  const abortRef = useRef(false)
  const { setSuggestions } = useProfile()

  /* Reset abort flag on mount */
  useEffect(() => {
    abortRef.current = false
    return () => { abortRef.current = true }
  }, [])

  async function handleRun() {
    setPhase('running')
    setError('')
    setResult(null)
    setProgress({ status: 'fetching', percent: 5, step: 'Getting document URL…' })

    try {
      /* 1. Get a fresh signed URL */
      const url = await getDocumentUrl(document.file_path)
      if (!url) throw new Error('Could not generate a download link. Please try again.')
      if (abortRef.current) return

      /* 2. Run OCR with live progress */
      const ocr = await runOcr(url, document.file_path, (p) => {
        if (!abortRef.current) setProgress(p)
      })

      if (abortRef.current) return
      if (ocr.text) sessionStorage.setItem('egov_last_ocr_text', ocr.text)
      setResult(ocr)
      setPhase('done')
    } catch (err) {
      if (abortRef.current) return
      setError(err instanceof Error ? err.message : 'OCR failed. Please try again.')
      setPhase('error')
    }
  }

  async function handleAnalyze() {
    if (!result?.text) return
    setPhase('extracting')
    setExtractionError('')
    setExtractionProgress('Initializing extraction…')

    try {
      const { data, error } = await extractWithGemini(result.text, (step) => {
        if (!abortRef.current) setExtractionProgress(step)
      })

      if (abortRef.current) return

      if (error) {
        setExtractionError(error.message)
        setPhase('done')
        return
      }

      if (data) {
        setExtractionResult(data)
        setPhase('extracted')

        // Map fields to profile suggestions
        const suggestedFields: any = {}
        if (data.name?.value) suggestedFields.full_name = data.name.value
        if (data.dob?.value) {
          const birthDate = new Date(data.dob.value)
          if (!isNaN(birthDate.getTime())) {
            const today = new Date()
            let calculatedAge = today.getFullYear() - birthDate.getFullYear()
            const m = today.getMonth() - birthDate.getMonth()
            if (m < 0 || (m === 0 && today.getDate() < birthDate.getDate())) {
              calculatedAge--
            }
            suggestedFields.age = calculatedAge
            suggestedFields.is_senior = calculatedAge >= 60
          }
        }
        if (data.gender?.value) {
          const g = data.gender.value.toLowerCase()
          if (g.startsWith('m')) suggestedFields.gender = 'Male'
          else if (g.startsWith('f')) suggestedFields.gender = 'Female'
          else suggestedFields.gender = 'Other'
        }
        if (data.state?.value) suggestedFields.state = data.state.value
        if (data.occupation?.value) suggestedFields.occupation = data.occupation.value
        if (data.is_disabled?.value !== null && data.is_disabled?.value !== undefined) {
          suggestedFields.is_disabled = data.is_disabled.value
        }
        if (data.is_senior?.value !== null && data.is_senior?.value !== undefined) {
          suggestedFields.is_senior = data.is_senior.value
        }

        setSuggestions({
          sourceDocId: document.id,
          sourceDocName: document.file_name,
          docType: data.document_type.value || 'Unknown Document',
          extractedFields: suggestedFields,
          timestamp: new Date().toISOString(),
        })
      }
    } catch (err) {
      if (abortRef.current) return
      setExtractionError(err instanceof Error ? err.message : 'Extraction failed.')
      setPhase('done')
    }
  }

  async function handleCopy() {
    if (!result?.text) return
    await navigator.clipboard.writeText(result.text)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  function handleClose() {
    abortRef.current = true
    onClose()
  }

  const ext = document.file_path.split('.').pop()?.toLowerCase() ?? ''
  const isPdf = ext === 'pdf'

  return (
    <div
      className="modal-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="ocr-modal-title"
      onClick={(e) => { if (e.target === e.currentTarget && phase !== 'running') handleClose() }}
    >
      <div className="modal modal--ocr">

        {/* ── Header ───────────────────────────────────────── */}
        <div className="modal__header">
          <div className="modal__title-group">
            <div className="modal__icon modal__icon--ocr" aria-hidden="true">
              <ScanText size={20} />
            </div>
            <div>
              <h2 id="ocr-modal-title" className="modal__title">OCR — Extract Text</h2>
              <p className="modal__subtitle">{document.file_name}</p>
            </div>
          </div>
          <button
            type="button"
            className="modal__close"
            onClick={handleClose}
            aria-label="Close OCR dialog"
            disabled={phase === 'running'}
          >
            <X size={20} />
          </button>
        </div>

        <div className="modal__body ocr-modal__body">

          {/* ── Document info strip ───────────────────────── */}
          <div className="ocr-doc-info">
            <div className="ocr-doc-info__icon" aria-hidden="true">
              <FileText size={18} strokeWidth={1.6} />
            </div>
            <div className="ocr-doc-info__text">
              <span className="ocr-doc-info__name">{document.file_name}</span>
              <span className="ocr-doc-info__meta">
                {document.category} · {isPdf ? 'PDF' : ext.toUpperCase()}
              </span>
            </div>
          </div>

          {/* ── Ready state ───────────────────────────────── */}
          {phase === 'ready' && (
            <div className="ocr-ready">
              <div className="ocr-ready__icon" aria-hidden="true">
                <ScanText size={44} strokeWidth={1.3} />
              </div>
              <p className="ocr-ready__title">Ready to extract text</p>
              <p className="ocr-ready__sub">
                Tesseract.js will scan the{' '}
                {isPdf ? 'first page of this PDF' : 'image'} and extract
                all readable text. Processing may take 15–60 seconds.
              </p>
            </div>
          )}

          {/* ── Running state ─────────────────────────────── */}
          {phase === 'running' && (
            <div className="ocr-running" role="status" aria-live="polite" aria-label={`OCR progress: ${progress.percent}%`}>
              {/* Circular progress ring */}
              <div className="ocr-ring" aria-hidden="true">
                <svg viewBox="0 0 80 80" className="ocr-ring__svg">
                  <circle cx="40" cy="40" r="34" className="ocr-ring__track" />
                  <circle
                    cx="40" cy="40" r="34"
                    className="ocr-ring__fill"
                    strokeDasharray={`${2 * Math.PI * 34}`}
                    strokeDashoffset={`${2 * Math.PI * 34 * (1 - progress.percent / 100)}`}
                  />
                </svg>
                <span className="ocr-ring__pct">{progress.percent}%</span>
              </div>

              <p className="ocr-running__step">{progress.step}</p>

              {/* Linear bar */}
              <div className="ocr-progress-bar" role="progressbar" aria-valuenow={progress.percent} aria-valuemin={0} aria-valuemax={100}>
                <div className="ocr-progress-bar__fill" style={{ width: `${progress.percent}%` }} />
              </div>

              <p className="ocr-running__hint">
                <Loader2 size={13} className="spin" aria-hidden="true" />
                Please wait — do not close this window
              </p>
            </div>
          )}

          {/* ── Error state ───────────────────────────────── */}
          {phase === 'error' && (
            <div className="ocr-error" role="alert">
              <AlertCircle size={32} aria-hidden="true" className="ocr-error__icon" />
              <p className="ocr-error__title">OCR Failed</p>
              <p className="ocr-error__msg">{error}</p>
              <button
                type="button"
                className="btn btn--outline"
                onClick={handleRun}
                id="ocr-retry-btn"
              >
                Try Again
              </button>
            </div>
          )}

          {/* ── Done state ────────────────────────────────── */}
          {phase === 'done' && result && (
            <div className="ocr-result" aria-label="OCR results">
              {/* Stats row */}
              <div className="ocr-stats">
                <div className="ocr-stat">
                  <CheckCircle size={16} className="ocr-stat__icon ocr-stat__icon--green" aria-hidden="true" />
                  <div>
                    <p className="ocr-stat__label">Status</p>
                    <p className="ocr-stat__value">Complete</p>
                  </div>
                </div>
                <div className="ocr-stat">
                  <Clock size={16} className="ocr-stat__icon" aria-hidden="true" />
                  <div>
                    <p className="ocr-stat__label">Processing time</p>
                    <p className="ocr-stat__value">{formatDuration(result.durationMs)}</p>
                  </div>
                </div>
                <div className="ocr-stat">
                  <Gauge size={16} className="ocr-stat__icon" aria-hidden="true" />
                  <div>
                    <p className="ocr-stat__label">Confidence</p>
                    <p className={`ocr-stat__value ${result.confidence >= 70 ? 'ocr-stat__value--good' : result.confidence >= 40 ? 'ocr-stat__value--fair' : 'ocr-stat__value--poor'}`}>
                      {result.confidence}%
                    </p>
                  </div>
                </div>
                <div className="ocr-stat">
                  <FileText size={16} className="ocr-stat__icon" aria-hidden="true" />
                  <div>
                    <p className="ocr-stat__label">Pages</p>
                    <p className="ocr-stat__value">{result.pagesProcessed}</p>
                  </div>
                </div>
              </div>

              {/* Extracted text */}
              <div className="ocr-text-section">
                <div className="ocr-text-header">
                  <h3 className="ocr-text-label">Extracted Text</h3>
                  <div className="ocr-text-actions">
                    <button
                      type="button"
                      className="btn btn--sm btn--outline"
                      onClick={handleCopy}
                      id="ocr-copy-btn"
                      aria-label={copied ? 'Copied!' : 'Copy extracted text to clipboard'}
                      disabled={!result.text}
                    >
                      <Copy size={14} aria-hidden="true" />
                      {copied ? 'Copied!' : 'Copy'}
                    </button>
                    <button
                      type="button"
                      className="btn btn--sm btn--ghost"
                      onClick={() => setTextExpanded(v => !v)}
                      aria-expanded={textExpanded}
                      aria-label={textExpanded ? 'Collapse text' : 'Expand text'}
                    >
                      {textExpanded
                        ? <ChevronUp size={14} aria-hidden="true" />
                        : <ChevronDown size={14} aria-hidden="true" />
                      }
                    </button>
                  </div>
                </div>

                {textExpanded && (
                  result.text ? (
                    <pre
                      className="ocr-text-output"
                      role="region"
                      aria-label="Extracted text content"
                      tabIndex={0}
                    >
                      {result.text}
                    </pre>
                  ) : (
                    <div className="ocr-no-text" role="status">
                      <p>No readable text was found in this document.</p>
                      <p className="ocr-no-text__sub">
                        This may be a scanned image with low resolution or handwriting.
                        Try scanning at a higher quality.
                      </p>
                    </div>
                  )
                )}
              </div>
            </div>
          )}

          {/* ── Extracting state ──────────────────────────── */}
          {phase === 'extracting' && (
            <div className="ocr-running" role="status" aria-live="polite">
              <div className="ocr-ring" aria-hidden="true">
                <svg viewBox="0 0 80 80" className="ocr-ring__svg">
                  <circle cx="40" cy="40" r="34" className="ocr-ring__track" />
                  <circle
                    cx="40" cy="40" r="34"
                    className="ocr-ring__fill"
                    strokeDasharray={`${2 * Math.PI * 34}`}
                    strokeDashoffset={`${2 * Math.PI * 34 * 0.3}`}
                  />
                </svg>
                <span className="ocr-ring__pct">…</span>
              </div>
              <p className="ocr-running__step">{extractionProgress}</p>
              <p className="ocr-running__hint">
                <Loader2 size={13} className="spin" aria-hidden="true" />
                AI is analyzing the text
              </p>
            </div>
          )}

          {/* ── Extraction results state ──────────────────── */}
          {phase === 'extracted' && extractionResult && (
            <div className="extraction-result" aria-label="Extracted structured data">
              <div className="extraction-header">
                <h3 className="extraction-title">
                  <Sparkles size={16} className="extraction-title__icon" aria-hidden="true" />
                  Extracted Information
                </h3>
                <p className="extraction-confidence">
                  Confidence: <strong>{extractionResult.gemini_confidence}%</strong>
                </p>
              </div>

              <div className="extraction-fields">
                {extractionResult.document_type.value && (
                  <div className="extraction-field">
                    <label className="extraction-field__label">Document Type</label>
                    <p className="extraction-field__value">{extractionResult.document_type.value}</p>
                  </div>
                )}
                {extractionResult.name.value && (
                  <div className="extraction-field">
                    <label className="extraction-field__label">Name</label>
                    <p className="extraction-field__value">{extractionResult.name.value}</p>
                  </div>
                )}
                {extractionResult.dob.value && (
                  <div className="extraction-field">
                    <label className="extraction-field__label">Date of Birth</label>
                    <p className="extraction-field__value">{extractionResult.dob.value}</p>
                  </div>
                )}
                {extractionResult.gender.value && (
                  <div className="extraction-field">
                    <label className="extraction-field__label">Gender</label>
                    <p className="extraction-field__value">{extractionResult.gender.value}</p>
                  </div>
                )}
                {extractionResult.address.value && (
                  <div className="extraction-field">
                    <label className="extraction-field__label">Address</label>
                    <p className="extraction-field__value">{extractionResult.address.value}</p>
                  </div>
                )}
                {extractionResult.id_number.value && (
                  <div className="extraction-field">
                    <label className="extraction-field__label">ID Number</label>
                    <p className="extraction-field__value">{extractionResult.id_number.value}</p>
                  </div>
                )}
              </div>

              {!extractionResult.name.value &&
                !extractionResult.dob.value &&
                !extractionResult.id_number.value && (
                  <div className="extraction-notice" role="status">
                    <AlertCircle size={16} aria-hidden="true" />
                    <p>No structured data could be extracted from this document.</p>
                  </div>
                )}

              <div className="extraction-notice extraction-notice--success" role="status" style={{ marginTop: '1rem', border: '1px solid #BBF7D0', background: '#F0FDF4', color: '#15803D', display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '0.75rem', borderRadius: '0.5rem' }}>
                <CheckCircle size={16} aria-hidden="true" style={{ flexShrink: 0 }} />
                <p style={{ margin: 0, fontSize: '0.8rem', lineHeight: '1.4' }}>
                  AI has extracted profile details! Go to the <strong>Profile</strong> tab to review and apply them with one click.
                </p>
              </div>

              <p className="extraction-time">
                <Clock size={13} aria-hidden="true" />
                Extraction took {Math.round(extractionResult.extraction_time_ms / 100) / 10}s
              </p>
            </div>
          )}

          {/* ── Extraction error state ────────────────────── */}
          {extractionError && (
            <div className="extraction-error" role="alert">
              <AlertCircle size={20} aria-hidden="true" />
              <p className="extraction-error__title">Extraction Failed</p>
              <p className="extraction-error__msg">{extractionError}</p>
            </div>
          )}

          {/* ── Footer actions ───────────────────────────── */}
          <div className="modal__footer">
            {phase !== 'running' && phase !== 'extracting' && (
              <button
                type="button"
                className="btn btn--outline"
                onClick={handleClose}
                id="ocr-close-btn"
              >
                Close
              </button>
            )}
            {(phase === 'ready' || phase === 'error') && (
              <button
                type="button"
                className="btn btn--primary"
                onClick={handleRun}
                id="ocr-run-btn"
              >
                <ScanText size={18} aria-hidden="true" />
                {phase === 'error' ? 'Retry OCR' : 'Process OCR'}
              </button>
            )}
            {phase === 'done' && !extractionResult && (
              <>
                <button
                  type="button"
                  className="btn btn--secondary"
                  onClick={handleRun}
                  id="ocr-rerun-btn"
                >
                  <ScanText size={18} aria-hidden="true" />
                  Run Again
                </button>
                <button
                  type="button"
                  className="btn btn--primary"
                  onClick={handleAnalyze}
                  id="ocr-analyze-btn"
                  disabled={!result?.text}
                >
                  <Sparkles size={18} aria-hidden="true" />
                  Analyze with AI
                </button>
              </>
            )}
            {phase === 'extracted' && (
              <>
                <button
                  type="button"
                  className="btn btn--secondary"
                  onClick={handleAnalyze}
                  id="ocr-reanalyze-btn"
                >
                  <Sparkles size={18} aria-hidden="true" />
                  Analyze Again
                </button>
              </>
            )}
          </div>

        </div>
      </div>
    </div>
  )
}
