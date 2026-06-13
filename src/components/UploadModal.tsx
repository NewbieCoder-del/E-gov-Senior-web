import { useState, useRef, useEffect, type DragEvent, type ChangeEvent } from 'react'
import {
  X,
  Upload,
  FileText,
  AlertCircle,
  Loader2,
  CloudUpload,
  Sparkles,
  CheckCircle,
  User,
  Calendar,
  MapPin,
  Hash,
  Briefcase,
  RefreshCw,
} from 'lucide-react'
import { DOCUMENT_CATEGORIES, ACCEPTED_EXTENSIONS, MAX_FILE_SIZE_BYTES } from '../types/documents'
import type { DocumentCategory } from '../types/documents'
import { validateFile, formatFileSize, uploadDocument } from '../lib/documents'
import { analyzeDocumentWithGemini, type VisionAnalysisResult } from '../lib/gemini'
import { useAuth } from '../contexts/AuthContext'
import { useProfile } from '../contexts/ProfileContext'

interface UploadModalProps {
  onClose: () => void
  onSuccess: (docType?: string) => void
}

type Phase =
  | 'select'        // waiting for file
  | 'detecting'     // quick AI pre-scan to detect category
  | 'ready'         // file selected, ready to upload
  | 'uploading'     // uploading to storage
  | 'analyzing'     // Gemini Vision analyzing the doc
  | 'done'          // analysis complete, showing results
  | 'applied'       // profile fields applied

export function UploadModal({ onClose, onSuccess }: UploadModalProps) {
  const { user } = useAuth()
  const { profile, saveProfile, setSuggestions } = useProfile()

  const [file, setFile] = useState<File | null>(null)
  const [fileName, setFileName] = useState('')
  const [category, setCategory] = useState<DocumentCategory>('Other')
  const [dragging, setDragging] = useState(false)
  const [fileError, setFileError] = useState('')
  const [uploadProgress, setUploadProgress] = useState(0)
  const [generalError, setGeneralError] = useState('')
  const [phase, setPhase] = useState<Phase>('select')
  const [aiStep, setAiStep] = useState('')
  const [analysisResult, setAnalysisResult] = useState<VisionAnalysisResult | null>(null)
  const [analysisError, setAnalysisError] = useState('')
  const [applyError, setApplyError] = useState('')
  const [applyLoading, setApplyLoading] = useState(false)
  const abortRef = useRef(false)

  useEffect(() => {
    abortRef.current = false
    return () => { abortRef.current = true }
  }, [])

  /** Quick detection when file is selected — updates category + name without blocking */
  async function quickDetect(selectedFile: File) {
    // Only run for files under 5MB for quick detection
    if (selectedFile.size > 5 * 1024 * 1024) return
    setPhase('detecting')
    setAiStep('🔍 AI is identifying document type…')

    try {
      const { data } = await analyzeDocumentWithGemini(selectedFile, () => {})
      if (abortRef.current) return
      if (data) {
        setCategory(data.suggested_category)
        setFileName(data.suggested_name)
      }
    } catch {
      // Silent failure — user can manually set category
    } finally {
      if (!abortRef.current) {
        setPhase('ready')
        setAiStep('')
      }
    }
  }

  function handleFileSelect(selected: File | null) {
    if (!selected) return
    const err = validateFile(selected)
    if (err) { setFileError(err); setFile(null); return }
    setFileError('')
    setGeneralError('')
    setFile(selected)
    // Pre-fill with basic name while AI detects
    const baseName = selected.name.replace(/\.[^/.]+$/, '')
    setFileName(baseName)
    setPhase('ready')
    // Kick off background quick detection
    quickDetect(selected)
  }

  function onInputChange(ev: ChangeEvent<HTMLInputElement>) {
    handleFileSelect(ev.target.files?.[0] ?? null)
  }

  function onDrop(ev: DragEvent) {
    ev.preventDefault()
    setDragging(false)
    handleFileSelect(ev.dataTransfer.files?.[0] ?? null)
  }

  async function handleSubmit(ev: React.FormEvent) {
    ev.preventDefault()
    if (!file || !user) return

    // Step 1: Upload
    setPhase('uploading')
    setGeneralError('')
    setUploadProgress(0)

    const result = await uploadDocument(
      user.id,
      { file, fileName: fileName.trim() || file.name, category },
      (pct) => setUploadProgress(pct),
    )

    if (!result.success) {
      setGeneralError(result.error ?? 'Upload failed. Please try again.')
      setPhase('ready')
      return
    }

    // Step 2: Auto-analyze with Gemini Vision
    setPhase('analyzing')
    setAiStep('📄 Reading document…')

    const { data, error } = await analyzeDocumentWithGemini(file, (step) => {
      if (!abortRef.current) setAiStep(step)
    })

    if (abortRef.current) return

    if (error || !data) {
      setAnalysisError(error?.message ?? 'AI analysis could not complete.')
      setPhase('done')
      // Still call onSuccess since upload worked
      onSuccess(undefined)
      return
    }

    setAnalysisResult(data)
    setPhase('done')

    // Store in session for Assistant to pick up
    sessionStorage.setItem('egov_last_ai_analysis', JSON.stringify({
      docType: data.document_type.value,
      category: data.suggested_category,
      name: data.name.value,
      timestamp: Date.now(),
    }))

    // Prepare profile suggestions
    const suggestedFields: Record<string, any> = {}
    if (data.name?.value) suggestedFields.full_name = data.name.value
    if (data.dob?.value) {
      const birthDate = new Date(data.dob.value)
      if (!isNaN(birthDate.getTime())) {
        const today = new Date()
        let age = today.getFullYear() - birthDate.getFullYear()
        const m = today.getMonth() - birthDate.getMonth()
        if (m < 0 || (m === 0 && today.getDate() < birthDate.getDate())) age--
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
        sourceDocId: 'upload-' + Date.now(),
        sourceDocName: fileName,
        docType: data.document_type.value ?? 'Unknown Document',
        extractedFields: suggestedFields,
        timestamp: new Date().toISOString(),
      })
    }
  }

  async function handleApplyToProfile() {
    if (!analysisResult || !profile) return
    setApplyLoading(true)
    setApplyError('')

    try {
      const updated = { ...profile }
      if (analysisResult.name?.value && !updated.full_name) {
        updated.full_name = analysisResult.name.value
      }
      if (analysisResult.dob?.value) {
        const bd = new Date(analysisResult.dob.value)
        if (!isNaN(bd.getTime())) {
          const today = new Date()
          let age = today.getFullYear() - bd.getFullYear()
          const m = today.getMonth() - bd.getMonth()
          if (m < 0 || (m === 0 && today.getDate() < bd.getDate())) age--
          updated.age = age
          updated.is_senior = age >= 60
        }
      }
      if (analysisResult.gender?.value) {
        const g = analysisResult.gender.value.toLowerCase()
        updated.gender = g.startsWith('m') ? 'Male' : g.startsWith('f') ? 'Female' : 'Other'
      }
      if (analysisResult.state?.value) updated.state = analysisResult.state.value
      if (analysisResult.occupation?.value) updated.occupation = analysisResult.occupation.value
      if (analysisResult.is_disabled?.value !== null && analysisResult.is_disabled?.value !== undefined) {
        updated.is_disabled = analysisResult.is_disabled.value ?? false
      }
      if (analysisResult.is_senior?.value !== null && analysisResult.is_senior?.value !== undefined) {
        updated.is_senior = analysisResult.is_senior.value ?? false
      }

      const res = await saveProfile(updated)
      if (res.success) {
        setPhase('applied')
        onSuccess(analysisResult.document_type.value ?? undefined)
      } else {
        setApplyError(res.error ?? 'Could not save profile.')
      }
    } catch (err) {
      setApplyError('An error occurred while applying to profile.')
    } finally {
      setApplyLoading(false)
    }
  }

  const fileInputRef = useRef<HTMLInputElement>(null)
  const isProcessing = phase === 'uploading' || phase === 'analyzing' || phase === 'detecting'

  return (
    <div
      className="modal-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="upload-modal-title"
      onClick={(e) => { if (e.target === e.currentTarget && !isProcessing) onClose() }}
    >
      <div className="modal" style={{ maxWidth: phase === 'done' || phase === 'applied' ? '560px' : '480px', width: '95%' }}>

        {/* Header */}
        <div className="modal__header">
          <div className="modal__title-group">
            <div className="modal__icon" aria-hidden="true" style={{ background: 'linear-gradient(135deg, #7C3AED, #4F46E5)' }}>
              {phase === 'done' || phase === 'applied'
                ? <Sparkles size={20} style={{ color: '#fff' }} />
                : <CloudUpload size={20} style={{ color: '#fff' }} />
              }
            </div>
            <div>
              <h2 id="upload-modal-title" className="modal__title">
                {phase === 'done' ? 'AI Analysis Complete' : phase === 'applied' ? 'Profile Updated!' : 'Upload Document'}
              </h2>
              {phase === 'done' && analysisResult && (
                <p className="modal__subtitle" style={{ color: '#7C3AED' }}>
                  {analysisResult.document_type.value ?? 'Document'} · {analysisResult.gemini_confidence}% confidence
                </p>
              )}
            </div>
          </div>
          <button
            type="button"
            className="modal__close"
            onClick={onClose}
            aria-label="Close upload dialog"
            disabled={isProcessing}
          >
            <X size={20} />
          </button>
        </div>

        {/* ── Phase: select / detecting / ready ── */}
        {(phase === 'select' || phase === 'detecting' || phase === 'ready') && (
          <form onSubmit={handleSubmit} className="modal__body" noValidate>
            {generalError && (
              <div className="auth-alert auth-alert--error" role="alert">
                <AlertCircle size={18} aria-hidden="true" />
                <span>{generalError}</span>
              </div>
            )}

            {/* Drop zone */}
            <div
              className={`drop-zone ${dragging ? 'drop-zone--active' : ''} ${file ? 'drop-zone--has-file' : ''}`}
              onDragOver={(e) => { e.preventDefault(); setDragging(true) }}
              onDragLeave={() => setDragging(false)}
              onDrop={onDrop}
              onClick={() => !file && fileInputRef.current?.click()}
              role="button"
              tabIndex={0}
              aria-label="Drag and drop a file, or click to browse"
              onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') fileInputRef.current?.click() }}
            >
              <input
                ref={fileInputRef}
                id="file-input"
                type="file"
                accept={ACCEPTED_EXTENSIONS}
                className="sr-only"
                onChange={onInputChange}
                aria-label="Choose file to upload"
              />

              {file ? (
                <div className="drop-zone__file">
                  <div className="drop-zone__file-icon" aria-hidden="true">
                    <FileText size={28} strokeWidth={1.5} />
                  </div>
                  <div className="drop-zone__file-info">
                    <p className="drop-zone__file-name">{file.name}</p>
                    <p className="drop-zone__file-size">{formatFileSize(file.size)}</p>
                  </div>
                  <button
                    type="button"
                    className="drop-zone__file-remove"
                    onClick={(e) => { e.stopPropagation(); setFile(null); setFileName(''); setCategory('Other'); setPhase('select') }}
                    aria-label="Remove selected file"
                  >
                    <X size={16} />
                  </button>
                </div>
              ) : (
                <div className="drop-zone__placeholder">
                  <div className="drop-zone__icon" aria-hidden="true">
                    <Upload size={32} strokeWidth={1.4} />
                  </div>
                  <p className="drop-zone__text">
                    <strong>Drag &amp; drop</strong> a file here, or{' '}
                    <span className="auth-link">browse</span>
                  </p>
                  <p className="drop-zone__hint">
                    PDF, JPG, PNG · Max {formatFileSize(MAX_FILE_SIZE_BYTES)}
                  </p>
                </div>
              )}
            </div>

            {fileError && <p className="form-error" role="alert">{fileError}</p>}

            {/* AI Detection banner */}
            {phase === 'detecting' && (
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', padding: '0.65rem 0.9rem', background: 'linear-gradient(135deg, #EFF6FF, #EDE9FE)', borderRadius: '0.5rem', border: '1px solid #C4B5FD', fontSize: '0.83rem', color: '#5B21B6' }}>
                <Loader2 size={14} className="spin" />
                <span><strong>AI</strong> is reading your document…</span>
              </div>
            )}

            {/* Document name */}
            <div className="form-field">
              <label htmlFor="doc-name" className="form-label">
                Document Name <span aria-hidden="true">*</span>
              </label>
              <input
                id="doc-name"
                type="text"
                className="form-input form-input--plain"
                placeholder="e.g. Aadhaar Card 2024"
                value={fileName}
                onChange={(e) => setFileName(e.target.value)}
                required
                aria-required="true"
              />
            </div>

            {/* Category — AI auto-set, user can override */}
            <div className="form-field">
              <label htmlFor="doc-category" className="form-label" style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                Category
                {phase === 'detecting'
                  ? <span style={{ fontSize: '0.72rem', color: '#7C3AED', fontWeight: 600 }}>· AI detecting…</span>
                  : file && <span style={{ fontSize: '0.72rem', color: '#10B981', fontWeight: 600 }}>· AI detected</span>
                }
              </label>
              <select
                id="doc-category"
                className="form-select"
                value={category}
                onChange={(e) => setCategory(e.target.value as DocumentCategory)}
                aria-required="true"
              >
                {DOCUMENT_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>
            </div>

            <div className="modal__footer">
              <button type="button" className="btn btn--outline" onClick={onClose} id="cancel-upload-btn">
                Cancel
              </button>
              <button
                type="submit"
                className="btn btn--primary"
                disabled={!file || !fileName.trim() || phase === 'detecting'}
                id="confirm-upload-btn"
                style={{ background: 'linear-gradient(135deg, #7C3AED, #4F46E5)' }}
              >
                <Upload size={18} aria-hidden="true" /> Upload &amp; Analyze with AI
              </button>
            </div>
          </form>
        )}

        {/* ── Phase: uploading ── */}
        {phase === 'uploading' && (
          <div className="modal__body" style={{ padding: '2rem', textAlign: 'center' }}>
            <div style={{ marginBottom: '1.5rem' }}>
              <CloudUpload size={48} style={{ color: '#7C3AED', opacity: 0.8 }} />
            </div>
            <p style={{ fontWeight: 700, fontSize: '1rem', marginBottom: '0.5rem' }}>Uploading document…</p>
            <div className="upload-progress" role="progressbar" aria-valuenow={uploadProgress} aria-valuemin={0} aria-valuemax={100} aria-label={`Uploading: ${uploadProgress}%`} style={{ margin: '1rem 0' }}>
              <div className="upload-progress__bar" style={{ width: `${uploadProgress}%`, background: 'linear-gradient(90deg, #7C3AED, #4F46E5)' }} />
              <span className="upload-progress__label">{uploadProgress}%</span>
            </div>
          </div>
        )}

        {/* ── Phase: analyzing ── */}
        {phase === 'analyzing' && (
          <div className="modal__body" style={{ padding: '2.5rem 2rem', textAlign: 'center' }}>
            <div style={{
              width: '80px', height: '80px', margin: '0 auto 1.5rem',
              borderRadius: '50%',
              background: 'linear-gradient(135deg, #EDE9FE, #DDD6FE)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              animation: 'pulse 2s ease-in-out infinite',
            }}>
              <Sparkles size={36} style={{ color: '#7C3AED' }} />
            </div>
            <p style={{ fontWeight: 700, fontSize: '1.1rem', color: '#1E293B', marginBottom: '0.4rem' }}>
              AI is analyzing your document
            </p>
            <p style={{ color: '#64748B', fontSize: '0.88rem', marginBottom: '1.5rem' }}>{aiStep}</p>

            {/* Animated progress dots */}
            <div style={{ display: 'flex', justifyContent: 'center', gap: '0.4rem' }}>
              {[0, 1, 2].map(i => (
                <div key={i} style={{
                  width: '8px', height: '8px', borderRadius: '50%',
                  background: '#7C3AED',
                  animation: `bounce 1.2s ease-in-out ${i * 0.2}s infinite`,
                }} />
              ))}
            </div>

            <div style={{ marginTop: '1.5rem', padding: '0.75rem', background: '#F8FAFC', borderRadius: '0.5rem', fontSize: '0.8rem', color: '#64748B' }}>
              ✨ Gemini Vision reads your document directly — no manual steps needed
            </div>
          </div>
        )}

        {/* ── Phase: done (analysis result) ── */}
        {phase === 'done' && (
          <div className="modal__body" style={{ padding: '1.5rem' }}>
            {analysisError && (
              <div className="auth-alert auth-alert--error" style={{ marginBottom: '1rem' }} role="alert">
                <AlertCircle size={16} />
                <span>AI analysis failed: {analysisError}. Your document was uploaded successfully.</span>
              </div>
            )}

            {analysisResult && (
              <>
                {/* Confidence bar */}
                <div style={{ marginBottom: '1.2rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.3rem', fontSize: '0.8rem', color: '#64748B' }}>
                    <span>AI Confidence</span>
                    <strong style={{ color: analysisResult.gemini_confidence >= 70 ? '#059669' : '#D97706' }}>
                      {analysisResult.gemini_confidence}%
                    </strong>
                  </div>
                  <div style={{ height: '6px', borderRadius: '3px', background: '#E2E8F0', overflow: 'hidden' }}>
                    <div style={{
                      height: '100%',
                      width: `${analysisResult.gemini_confidence}%`,
                      background: analysisResult.gemini_confidence >= 70 ? '#10B981' : '#F59E0B',
                      transition: 'width 0.8s ease',
                    }} />
                  </div>
                </div>

                {/* Extracted fields */}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', marginBottom: '1.2rem' }}>
                  {analysisResult.document_type.value && (
                    <FieldCard icon={<FileText size={14} />} label="Document Type" value={analysisResult.document_type.value} accent="#7C3AED" />
                  )}
                  {analysisResult.name.value && (
                    <FieldCard icon={<User size={14} />} label="Name" value={analysisResult.name.value} accent="#2563EB" />
                  )}
                  {analysisResult.dob.value && (
                    <FieldCard icon={<Calendar size={14} />} label="Date of Birth" value={analysisResult.dob.value} accent="#059669" />
                  )}
                  {analysisResult.gender.value && (
                    <FieldCard icon={<User size={14} />} label="Gender" value={analysisResult.gender.value} accent="#DB2777" />
                  )}
                  {analysisResult.state.value && (
                    <FieldCard icon={<MapPin size={14} />} label="State" value={analysisResult.state.value} accent="#D97706" />
                  )}
                  {analysisResult.id_number.value && (
                    <FieldCard icon={<Hash size={14} />} label="ID Number" value={analysisResult.id_number.value} accent="#0891B2" />
                  )}
                  {analysisResult.occupation?.value && (
                    <FieldCard icon={<Briefcase size={14} />} label="Occupation" value={analysisResult.occupation.value} accent="#7C3AED" />
                  )}
                </div>

                {applyError && (
                  <p style={{ color: '#EF4444', fontSize: '0.8rem', marginBottom: '0.5rem' }}>{applyError}</p>
                )}
              </>
            )}

            <div className="modal__footer" style={{ flexWrap: 'wrap', gap: '0.5rem' }}>
              <button type="button" className="btn btn--outline" onClick={onClose} id="upload-done-close-btn">
                Done
              </button>
              {analysisResult && (
                <button
                  type="button"
                  className="btn btn--primary"
                  onClick={handleApplyToProfile}
                  disabled={applyLoading}
                  id="apply-to-profile-btn"
                  style={{ background: 'linear-gradient(135deg, #7C3AED, #4F46E5)' }}
                >
                  {applyLoading
                    ? <><Loader2 size={16} className="spin" /> Applying…</>
                    : <><Sparkles size={16} /> Apply to Profile</>
                  }
                </button>
              )}
            </div>
          </div>
        )}

        {/* ── Phase: applied ── */}
        {phase === 'applied' && (
          <div className="modal__body" style={{ padding: '2.5rem 2rem', textAlign: 'center' }}>
            <div style={{
              width: '72px', height: '72px', margin: '0 auto 1.2rem',
              borderRadius: '50%', background: '#D1FAE5',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}>
              <CheckCircle size={36} style={{ color: '#059669' }} />
            </div>
            <p style={{ fontWeight: 700, fontSize: '1.1rem', color: '#065F46', marginBottom: '0.4rem' }}>
              Profile Updated!
            </p>
            <p style={{ color: '#6B7280', fontSize: '0.88rem', marginBottom: '1.5rem' }}>
              AI extracted and applied your details automatically. Your benefit recommendations have been refreshed.
            </p>
            <button type="button" className="btn btn--primary" onClick={onClose} id="upload-applied-close-btn" style={{ background: 'linear-gradient(135deg, #059669, #047857)' }}>
              <CheckCircle size={16} /> Great, Close
            </button>
          </div>
        )}
      </div>
    </div>
  )
}

/* Small helper field card component */
function FieldCard({ icon, label, value, accent }: { icon: React.ReactNode; label: string; value: string; accent: string }) {
  return (
    <div style={{
      padding: '0.65rem 0.8rem',
      background: '#FAFAFA',
      border: '1px solid #E2E8F0',
      borderLeft: `3px solid ${accent}`,
      borderRadius: '0.5rem',
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', color: '#64748B', fontSize: '0.72rem', marginBottom: '0.2rem' }}>
        <span style={{ color: accent }}>{icon}</span>
        {label}
      </div>
      <p style={{ margin: 0, fontSize: '0.85rem', fontWeight: 600, color: '#1E293B', wordBreak: 'break-word' }}>
        {value}
      </p>
    </div>
  )
}
