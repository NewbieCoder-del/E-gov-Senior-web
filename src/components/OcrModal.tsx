import { useState, useEffect, useRef } from 'react'
import {
  X,
  Sparkles,
  CheckCircle,
  AlertCircle,
  Loader2,
  Copy,
  FileText,
  User,
  Calendar,
  MapPin,
  Hash,
  Briefcase,
  RefreshCw,
  ChevronDown,
  ChevronUp,
} from 'lucide-react'
import { analyzeDocumentWithGemini, type VisionAnalysisResult } from '../lib/gemini'
import { getDocumentUrl } from '../lib/documents'
import type { DocumentRecord } from '../types/documents'
import { useProfile } from '../contexts/ProfileContext'

interface OcrModalProps {
  document: DocumentRecord
  onClose: () => void
}

type Phase = 'loading' | 'analyzing' | 'done' | 'error' | 'applying' | 'applied'

export function OcrModal({ document, onClose }: OcrModalProps) {
  const [phase, setPhase] = useState<Phase>('loading')
  const [aiStep, setAiStep] = useState('Initializing…')
  const [result, setResult] = useState<VisionAnalysisResult | null>(null)
  const [error, setError] = useState('')
  const [copied, setCopied] = useState(false)
  const [textExpanded, setTextExpanded] = useState(false)
  const [applyError, setApplyError] = useState('')
  const abortRef = useRef(false)
  const hasStarted = useRef(false)
  const { profile, saveProfile, setSuggestions } = useProfile()

  /* Auto-start analysis when modal opens */
  useEffect(() => {
    abortRef.current = false
    if (!hasStarted.current) {
      hasStarted.current = true
      runAnalysis()
    }
    return () => { abortRef.current = true }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  async function runAnalysis() {
    setPhase('loading')
    setError('')
    setResult(null)
    setAiStep('Getting document URL…')

    try {
      // Step 1 – Get signed URL
      const url = await getDocumentUrl(document.file_path)
      if (!url) throw new Error('Could not generate a download link.')
      if (abortRef.current) return

      setAiStep('Downloading document…')
      setPhase('analyzing')

      // Step 2 – Fetch the file blob
      const response = await fetch(url)
      if (!response.ok) throw new Error(`Failed to fetch document (HTTP ${response.status})`)
      const blob = await response.blob()
      if (abortRef.current) return

      // Step 3 – Run Gemini Vision analysis
      const { data, error: visionError } = await analyzeDocumentWithGemini(
        blob,
        (step) => { if (!abortRef.current) setAiStep(step) },
      )

      if (abortRef.current) return

      if (visionError || !data) {
        setError(visionError?.message ?? 'AI analysis failed. Please try again.')
        setPhase('error')
        return
      }

      setResult(data)
      setPhase('done')

      // Auto-populate profile suggestions
      const suggestedFields: Record<string, any> = {}
      if (data.name?.value) suggestedFields.full_name = data.name.value
      if (data.dob?.value) {
        const bd = new Date(data.dob.value)
        if (!isNaN(bd.getTime())) {
          const today = new Date()
          let age = today.getFullYear() - bd.getFullYear()
          const m = today.getMonth() - bd.getMonth()
          if (m < 0 || (m === 0 && today.getDate() < bd.getDate())) age--
          suggestedFields.age = age
          suggestedFields.is_senior = age >= 60
        }
      }
      if (data.gender?.value) {
        const g = data.gender.value.toLowerCase()
        suggestedFields.gender = g.startsWith('m') ? 'Male' : g.startsWith('f') ? 'Female' : 'Other'
      }
      if (data.state?.value) suggestedFields.state = data.state.value
      if (data.occupation?.value) suggestedFields.occupation = data.occupation.value
      if (data.is_disabled?.value !== null && data.is_disabled?.value !== undefined) {
        suggestedFields.is_disabled = data.is_disabled.value
      }
      if (data.is_senior?.value !== null && data.is_senior?.value !== undefined) {
        suggestedFields.is_senior = data.is_senior.value
      }

      if (Object.keys(suggestedFields).length > 0) {
        setSuggestions({
          sourceDocId: document.id,
          sourceDocName: document.file_name,
          docType: data.document_type.value ?? 'Unknown Document',
          extractedFields: suggestedFields,
          timestamp: new Date().toISOString(),
        })
      }

    } catch (err) {
      if (abortRef.current) return
      setError(err instanceof Error ? err.message : 'Analysis failed. Please try again.')
      setPhase('error')
    }
  }

  async function handleApplyToProfile() {
    if (!result) return
    setPhase('applying')
    setApplyError('')

    try {
      const base = profile ?? {
        full_name: null, age: null, gender: null, state: null,
        occupation: null, annual_income: null, is_disabled: false, is_senior: false,
      }
      const updated = { ...base }
      if (result.name?.value) updated.full_name = result.name.value
      if (result.dob?.value) {
        const bd = new Date(result.dob.value)
        if (!isNaN(bd.getTime())) {
          const today = new Date()
          let age = today.getFullYear() - bd.getFullYear()
          const m = today.getMonth() - bd.getMonth()
          if (m < 0 || (m === 0 && today.getDate() < bd.getDate())) age--
          updated.age = age
          updated.is_senior = age >= 60
        }
      }
      if (result.gender?.value) {
        const g = result.gender.value.toLowerCase()
        updated.gender = g.startsWith('m') ? 'Male' : g.startsWith('f') ? 'Female' : 'Other'
      }
      if (result.state?.value) updated.state = result.state.value
      if (result.occupation?.value) updated.occupation = result.occupation.value
      if (result.is_disabled?.value !== null && result.is_disabled?.value !== undefined) {
        updated.is_disabled = result.is_disabled.value ?? false
      }
      if (result.is_senior?.value !== null && result.is_senior?.value !== undefined) {
        updated.is_senior = result.is_senior.value ?? false
      }

      const res = await saveProfile(updated)
      if (res.success) {
        setPhase('applied')
      } else {
        setApplyError(res.error ?? 'Could not save profile.')
        setPhase('done')
      }
    } catch {
      setApplyError('An error occurred while applying to profile.')
      setPhase('done')
    }
  }

  async function handleCopy() {
    if (!result?.extracted_text) return
    await navigator.clipboard.writeText(result.extracted_text)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  function handleClose() {
    abortRef.current = true
    onClose()
  }

  return (
    <div
      className="modal-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="ocr-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && phase !== 'loading' && phase !== 'analyzing' && phase !== 'applying') handleClose()
      }}
    >
      <div className="modal modal--ocr" style={{ maxWidth: phase === 'done' || phase === 'applied' ? '580px' : '460px' }}>

        {/* Header */}
        <div className="modal__header">
          <div className="modal__title-group">
            <div className="modal__icon modal__icon--ocr" aria-hidden="true" style={{ background: 'linear-gradient(135deg, #7C3AED, #4F46E5)' }}>
              <Sparkles size={20} style={{ color: '#fff' }} />
            </div>
            <div>
              <h2 id="ocr-modal-title" className="modal__title">AI Document Analysis</h2>
              <p className="modal__subtitle">{document.file_name}</p>
            </div>
          </div>
          <button
            type="button"
            className="modal__close"
            onClick={handleClose}
            aria-label="Close AI analysis dialog"
            disabled={phase === 'loading' || phase === 'analyzing' || phase === 'applying'}
          >
            <X size={20} />
          </button>
        </div>

        <div className="modal__body ocr-modal__body">

          {/* ── Loading / Analyzing state ── */}
          {(phase === 'loading' || phase === 'analyzing') && (
            <div className="ocr-running" role="status" aria-live="polite">
              <div style={{
                width: '90px', height: '90px', margin: '0 auto 1.2rem',
                borderRadius: '50%',
                background: 'linear-gradient(135deg, #EDE9FE, #DDD6FE)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                animation: 'pulse 2s ease-in-out infinite',
              }}>
                <Sparkles size={40} style={{ color: '#7C3AED' }} />
              </div>

              <p className="ocr-running__step" style={{ fontWeight: 700, fontSize: '1rem', color: '#1E293B' }}>
                Gemini Vision is analyzing…
              </p>
              <p style={{ color: '#64748B', fontSize: '0.85rem', margin: '0.3rem 0 1rem', textAlign: 'center' }}>{aiStep}</p>

              {/* Bouncing dots */}
              <div style={{ display: 'flex', justifyContent: 'center', gap: '0.4rem', marginBottom: '1.5rem' }}>
                {[0, 1, 2].map(i => (
                  <div key={i} style={{
                    width: '8px', height: '8px', borderRadius: '50%',
                    background: '#7C3AED',
                    animation: `bounce 1.2s ease-in-out ${i * 0.2}s infinite`,
                  }} />
                ))}
              </div>

              <div style={{ padding: '0.7rem 1rem', background: '#F8FAFC', borderRadius: '0.5rem', fontSize: '0.78rem', color: '#64748B', textAlign: 'center' }}>
                🤖 No manual steps needed — AI reads your document directly
              </div>
            </div>
          )}

          {/* ── Error state ── */}
          {phase === 'error' && (
            <div className="ocr-error" role="alert">
              <AlertCircle size={32} aria-hidden="true" className="ocr-error__icon" />
              <p className="ocr-error__title">Analysis Failed</p>
              <p className="ocr-error__msg">{error}</p>
              <button type="button" className="btn btn--outline" onClick={runAnalysis} id="ocr-retry-btn">
                <RefreshCw size={16} /> Try Again
              </button>
            </div>
          )}

          {/* ── Done state — results ── */}
          {(phase === 'done' || phase === 'applying') && result && (
            <div className="extraction-result" aria-label="AI extracted data">

              {/* Confidence bar */}
              <div style={{ marginBottom: '1.2rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.3rem', fontSize: '0.8rem', color: '#64748B' }}>
                  <span style={{ display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                    <Sparkles size={13} style={{ color: '#7C3AED' }} /> AI Confidence
                  </span>
                  <strong style={{ color: result.gemini_confidence >= 70 ? '#059669' : '#D97706' }}>
                    {result.gemini_confidence}%
                  </strong>
                </div>
                <div style={{ height: '6px', borderRadius: '3px', background: '#E2E8F0', overflow: 'hidden' }}>
                  <div style={{
                    height: '100%',
                    width: `${result.gemini_confidence}%`,
                    background: result.gemini_confidence >= 70
                      ? 'linear-gradient(90deg, #10B981, #059669)'
                      : 'linear-gradient(90deg, #F59E0B, #D97706)',
                    transition: 'width 0.8s ease',
                  }} />
                </div>
              </div>

              {/* Extracted fields grid */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.65rem', marginBottom: '1rem' }}>
                {result.document_type.value && (
                  <AiField icon={<FileText size={13} />} label="Document Type" value={result.document_type.value} accent="#7C3AED" />
                )}
                {result.name.value && (
                  <AiField icon={<User size={13} />} label="Name" value={result.name.value} accent="#2563EB" />
                )}
                {result.dob.value && (
                  <AiField icon={<Calendar size={13} />} label="Date of Birth" value={result.dob.value} accent="#059669" />
                )}
                {result.gender.value && (
                  <AiField icon={<User size={13} />} label="Gender" value={result.gender.value} accent="#DB2777" />
                )}
                {result.state?.value && (
                  <AiField icon={<MapPin size={13} />} label="State" value={result.state.value} accent="#D97706" />
                )}
                {result.id_number.value && (
                  <AiField icon={<Hash size={13} />} label="ID Number" value={result.id_number.value} accent="#0891B2" />
                )}
                {result.occupation?.value && (
                  <AiField icon={<Briefcase size={13} />} label="Occupation" value={result.occupation.value} accent="#7C3AED" />
                )}
                {result.address.value && (
                  <div style={{ gridColumn: '1 / -1' }}>
                    <AiField icon={<MapPin size={13} />} label="Address" value={result.address.value} accent="#64748B" />
                  </div>
                )}
              </div>

              {!result.name.value && !result.dob.value && !result.id_number.value && (
                <div className="extraction-notice" role="status">
                  <AlertCircle size={16} aria-hidden="true" />
                  <p>No structured data could be extracted. The document may be low quality or unclear.</p>
                </div>
              )}

              {/* Extracted text toggle */}
              {result.extracted_text && (
                <div className="ocr-text-section" style={{ marginBottom: '0.5rem' }}>
                  <div className="ocr-text-header">
                    <h3 className="ocr-text-label">Full Extracted Text</h3>
                    <div className="ocr-text-actions">
                      <button type="button" className="btn btn--sm btn--outline" onClick={handleCopy} id="ocr-copy-btn">
                        <Copy size={13} /> {copied ? 'Copied!' : 'Copy'}
                      </button>
                      <button type="button" className="btn btn--sm btn--ghost" onClick={() => setTextExpanded(v => !v)}>
                        {textExpanded ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
                      </button>
                    </div>
                  </div>
                  {textExpanded && (
                    <pre className="ocr-text-output" role="region" aria-label="Extracted text" tabIndex={0}>
                      {result.extracted_text}
                    </pre>
                  )}
                </div>
              )}

              {applyError && (
                <p style={{ color: '#EF4444', fontSize: '0.8rem', marginBottom: '0.5rem' }}>{applyError}</p>
              )}
            </div>
          )}

          {/* ── Applied state ── */}
          {phase === 'applied' && (
            <div style={{ padding: '1.5rem', textAlign: 'center' }}>
              <div style={{
                width: '72px', height: '72px', margin: '0 auto 1rem',
                borderRadius: '50%', background: '#D1FAE5',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
              }}>
                <CheckCircle size={36} style={{ color: '#059669' }} />
              </div>
              <p style={{ fontWeight: 700, fontSize: '1rem', color: '#065F46', marginBottom: '0.4rem' }}>
                Profile Updated!
              </p>
              <p style={{ color: '#6B7280', fontSize: '0.85rem' }}>
                AI-extracted details have been applied to your profile. Your benefit recommendations are now updated.
              </p>
            </div>
          )}

          {/* Footer */}
          <div className="modal__footer">
            {(phase === 'done' || phase === 'error' || phase === 'applied') && (
              <button type="button" className="btn btn--outline" onClick={handleClose} id="ocr-close-btn">
                Close
              </button>
            )}

            {phase === 'done' && result && (
              <>
                <button type="button" className="btn btn--secondary" onClick={runAnalysis} id="ocr-reanalyze-btn">
                  <RefreshCw size={16} /> Re-analyze
                </button>
                <button
                  type="button"
                  className="btn btn--primary"
                  onClick={handleApplyToProfile}
                  id="ocr-apply-btn"
                  style={{ background: 'linear-gradient(135deg, #7C3AED, #4F46E5)' }}
                >
                  <Sparkles size={16} /> Apply to Profile
                </button>
              </>
            )}

            {phase === 'applying' && (
              <button type="button" className="btn btn--primary" disabled style={{ background: 'linear-gradient(135deg, #7C3AED, #4F46E5)' }}>
                <Loader2 size={16} className="spin" /> Applying…
              </button>
            )}
          </div>

        </div>
      </div>
    </div>
  )
}

/* Field card for extracted data */
function AiField({ icon, label, value, accent }: { icon: React.ReactNode; label: string; value: string; accent: string }) {
  return (
    <div style={{
      padding: '0.6rem 0.75rem',
      background: '#FAFAFA',
      border: '1px solid #E2E8F0',
      borderLeft: `3px solid ${accent}`,
      borderRadius: '0.5rem',
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.25rem', color: '#64748B', fontSize: '0.7rem', marginBottom: '0.15rem' }}>
        <span style={{ color: accent }}>{icon}</span>
        {label}
      </div>
      <p style={{ margin: 0, fontSize: '0.82rem', fontWeight: 600, color: '#1E293B', wordBreak: 'break-word' }}>
        {value}
      </p>
    </div>
  )
}
