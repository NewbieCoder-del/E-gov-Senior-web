import { useState, useRef, type DragEvent, type ChangeEvent } from 'react'
import {
  X,
  Upload,
  FileText,
  AlertCircle,
  Loader2,
  CloudUpload,
} from 'lucide-react'
import { DOCUMENT_CATEGORIES, ACCEPTED_EXTENSIONS, MAX_FILE_SIZE_BYTES } from '../types/documents'
import type { DocumentCategory } from '../types/documents'
import { validateFile, formatFileSize, uploadDocument } from '../lib/documents'
import { useAuth } from '../contexts/AuthContext'

interface UploadModalProps {
  onClose: () => void
  onSuccess: () => void
}

export function UploadModal({ onClose, onSuccess }: UploadModalProps) {
  const { user } = useAuth()

  const [file, setFile] = useState<File | null>(null)
  const [fileName, setFileName] = useState('')
  const [category, setCategory] = useState<DocumentCategory>('Other')
  const [dragging, setDragging] = useState(false)
  const [fileError, setFileError] = useState('')
  const [uploading, setUploading] = useState(false)
  const [progress, setProgress] = useState(0)
  const [generalError, setGeneralError] = useState('')

  const fileInputRef = useRef<HTMLInputElement>(null)

  function handleFileSelect(selected: File | null) {
    if (!selected) return
    const err = validateFile(selected)
    if (err) { setFileError(err); setFile(null); return }
    setFileError('')
    setFile(selected)
    // Pre-fill document name from filename (without extension)
    const baseName = selected.name.replace(/\.[^/.]+$/, '')
    setFileName(baseName)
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

    setUploading(true)
    setGeneralError('')
    setProgress(0)

    const result = await uploadDocument(
      user.id,
      { file, fileName: fileName.trim() || file.name, category },
      (pct) => setProgress(pct),
    )

    if (!result.success) {
      setGeneralError(result.error ?? 'Upload failed. Please try again.')
      setUploading(false)
      setProgress(0)
      return
    }

    onSuccess()
  }

  return (
    <div
      className="modal-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="upload-modal-title"
      onClick={(e) => { if (e.target === e.currentTarget) onClose() }}
    >
      <div className="modal">
        {/* Header */}
        <div className="modal__header">
          <div className="modal__title-group">
            <div className="modal__icon" aria-hidden="true">
              <CloudUpload size={20} />
            </div>
            <h2 id="upload-modal-title" className="modal__title">Upload Document</h2>
          </div>
          <button
            type="button"
            className="modal__close"
            onClick={onClose}
            aria-label="Close upload dialog"
            disabled={uploading}
          >
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="modal__body" noValidate>
          {/* General error */}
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
                  onClick={(e) => { e.stopPropagation(); setFile(null); setFileName('') }}
                  aria-label="Remove selected file"
                  disabled={uploading}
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

          {fileError && (
            <p className="form-error" role="alert">{fileError}</p>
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
              disabled={uploading}
              aria-required="true"
            />
          </div>

          {/* Category */}
          <div className="form-field">
            <label htmlFor="doc-category" className="form-label">
              Category <span aria-hidden="true">*</span>
            </label>
            <select
              id="doc-category"
              className="form-select"
              value={category}
              onChange={(e) => setCategory(e.target.value as DocumentCategory)}
              disabled={uploading}
              aria-required="true"
            >
              {DOCUMENT_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </select>
          </div>

          {/* Progress bar */}
          {uploading && (
            <div className="upload-progress" role="progressbar" aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100} aria-label={`Uploading: ${progress}%`}>
              <div className="upload-progress__bar" style={{ width: `${progress}%` }} />
              <span className="upload-progress__label">{progress}%</span>
            </div>
          )}

          {/* Actions */}
          <div className="modal__footer">
            <button
              type="button"
              className="btn btn--outline"
              onClick={onClose}
              disabled={uploading}
              id="cancel-upload-btn"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="btn btn--primary"
              disabled={!file || !fileName.trim() || uploading}
              aria-busy={uploading}
              id="confirm-upload-btn"
            >
              {uploading ? (
                <><Loader2 size={18} className="spin" aria-hidden="true" /> Uploading…</>
              ) : (
                <><Upload size={18} aria-hidden="true" /> Upload</>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
