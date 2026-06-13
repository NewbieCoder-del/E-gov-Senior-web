import { useState, useEffect, useCallback } from 'react'
import {
  FileText,
  Upload,
  Search,
  Filter,
  ExternalLink,
  Trash2,
  Loader2,
  AlertCircle,
  RefreshCw,
  FolderOpen,
  ScanText,
} from 'lucide-react'
import { fetchDocuments, filterDocuments, getDocumentUrl, formatFileSize } from '../lib/documents'
import type { DocumentRecord } from '../types/documents'
import { DOCUMENT_CATEGORIES } from '../types/documents'
import type { DocumentCategory } from '../types/documents'
import { UploadModal } from '../components/UploadModal'
import { DeleteConfirm } from '../components/DeleteConfirm'
import { OcrModal } from '../components/OcrModal'
import { useLanguage } from '../contexts/LanguageContext'

/* Category colour map */
const CATEGORY_COLORS: Record<DocumentCategory | string, string> = {
  Aadhaar:   'cat--blue',
  PAN:       'cat--amber',
  Pension:   'cat--teal',
  Insurance: 'cat--purple',
  Medical:   'cat--red',
  Other:     'cat--slate',
}

/* Format date */
function fmtDate(iso: string) {
  return new Date(iso).toLocaleDateString('en-IN', {
    day: '2-digit', month: 'short', year: 'numeric',
  })
}

export default function DocumentsPage() {
  const { t } = useLanguage()
  const [documents, setDocuments] = useState<DocumentRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')

  const [search, setSearch] = useState('')
  const [activeCategory, setActiveCategory] = useState<DocumentCategory | 'All'>('All')

  const [showUpload, setShowUpload] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState<DocumentRecord | null>(null)
  const [ocrDocument, setOcrDocument] = useState<DocumentRecord | null>(null)

  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null)
  const [viewingId, setViewingId] = useState<string | null>(null)

  /* Load documents */
  const loadDocuments = useCallback(async () => {
    setLoading(true)
    setLoadError('')
    const { data, error } = await fetchDocuments()
    if (error) setLoadError(error)
    setDocuments(data)
    setLoading(false)
  }, [])

  useEffect(() => { loadDocuments() }, [loadDocuments])

  /* Toast auto-dismiss */
  useEffect(() => {
    if (!toast) return
    const tOut = setTimeout(() => setToast(null), 4000)
    return () => clearTimeout(tOut)
  }, [toast])

  /* Filtered view */
  const filtered = filterDocuments(documents, search, activeCategory)

  /* View/download a document */
  async function handleView(doc: DocumentRecord) {
    setViewingId(doc.id)
    const url = await getDocumentUrl(doc.file_path)
    setViewingId(null)
    if (!url) {
      setToast({ message: 'Could not generate download link. Please try again.', type: 'error' })
      return
    }
    window.open(url, '_blank', 'noopener,noreferrer')
  }

  /* Upload success — called by UploadModal after upload + optional AI analysis */
  function onUploadSuccess(docType?: string) {
    setShowUpload(false)
    const message = docType
      ? `✨ ${docType} uploaded and analyzed by AI!`
      : t('documents.uploadSuccess')
    setToast({ message, type: 'success' })
    loadDocuments()
  }

  /* Delete success */
  function onDeleteSuccess() {
    setDeleteTarget(null)
    setToast({ message: t('documents.deleteSuccess'), type: 'success' })
    loadDocuments()
  }

  return (
    <div className="page documents-page">
      {/* Toast notification */}
      {toast && (
        <div
          className={`vault-toast vault-toast--${toast.type}`}
          role="alert"
          aria-live="assertive"
        >
          {toast.type === 'success'
            ? <span className="vault-toast__icon">✓</span>
            : <AlertCircle size={16} aria-hidden="true" />
          }
          {toast.message}
        </div>
      )}

      {/* Page header */}
      <div className="page-header">
        <div>
          <h2 className="page-header__title">{t('documents.title')}</h2>
          <p className="page-header__sub">
            {loading ? t('assistant.typing') : t('dashboard.vaultSub', { count: documents.length })}
          </p>
        </div>
        <button
          id="upload-doc-btn"
          type="button"
          className="btn btn--primary"
          onClick={() => setShowUpload(true)}
        >
          <Upload size={18} aria-hidden="true" />
          {t('documents.uploadBtn')}
        </button>
      </div>

      {/* Search & filter toolbar */}
      <div className="toolbar" role="search" aria-label="Search and filter documents">
        <div className="search-field">
          <Search size={18} className="search-field__icon" aria-hidden="true" />
          <input
            id="doc-search"
            type="search"
            placeholder={t('documents.searchPlaceholder')}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="search-field__input"
            aria-label="Search documents"
          />
        </div>

        <div className="filter-tabs" role="group" aria-label="Filter by category">
          <button
            id="filter-all"
            type="button"
            className={`filter-tab ${activeCategory === 'All' ? 'filter-tab--active' : ''}`}
            onClick={() => setActiveCategory('All')}
            aria-pressed={activeCategory === 'All'}
          >
            <Filter size={14} aria-hidden="true" />
            {t('common.all', { defaultValue: 'All' })}
          </button>
          {DOCUMENT_CATEGORIES.map((cat) => (
            <button
              key={cat}
              id={`filter-${cat.toLowerCase()}`}
              type="button"
              className={`filter-tab ${activeCategory === cat ? 'filter-tab--active' : ''}`}
              onClick={() => setActiveCategory(cat)}
              aria-pressed={activeCategory === cat}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Load error */}
      {loadError && (
        <div className="vault-error" role="alert">
          <AlertCircle size={20} aria-hidden="true" />
          <div>
            <p><strong>{t('documents.loadError', { defaultValue: 'Could not load documents.' })}</strong></p>
            <p className="vault-error__sub">{loadError}</p>
          </div>
          <button type="button" className="btn btn--outline" onClick={loadDocuments}>
            <RefreshCw size={16} aria-hidden="true" /> {t('common.retry')}
          </button>
        </div>
      )}

      {/* Loading skeleton */}
      {loading && !loadError && (
        <div className="doc-skeleton-list" aria-label="Loading documents" role="status">
          {[1, 2, 3].map((i) => (
            <div key={i} className="doc-skeleton" aria-hidden="true">
              <div className="doc-skeleton__icon" />
              <div className="doc-skeleton__lines">
                <div className="doc-skeleton__line doc-skeleton__line--wide" />
                <div className="doc-skeleton__line doc-skeleton__line--narrow" />
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Empty state */}
      {!loading && !loadError && filtered.length === 0 && (
        <div className="vault-empty" role="status">
          <div className="vault-empty__icon" aria-hidden="true">
            <FolderOpen size={52} strokeWidth={1.3} />
          </div>
          {documents.length === 0 ? (
            <>
              <h3 className="vault-empty__title">{t('documents.noDocs')}</h3>
              <p className="vault-empty__sub">
                {t('documents.noDocsSub', { defaultValue: 'Upload your first document to keep all your important papers in one secure place.' })}
              </p>
              <button
                type="button"
                className="btn btn--primary"
                onClick={() => setShowUpload(true)}
                id="empty-upload-btn"
              >
                <Upload size={18} aria-hidden="true" />
                {t('documents.uploadFirst', { defaultValue: 'Upload Your First Document' })}
              </button>
            </>
          ) : (
            <>
              <h3 className="vault-empty__title">{t('documents.noResults', { defaultValue: 'No results' })}</h3>
              <p className="vault-empty__sub">{t('documents.noMatchSub', { defaultValue: 'No documents match your search or filter.' })}</p>
              <button
                type="button"
                className="btn btn--outline"
                onClick={() => { setSearch(''); setActiveCategory('All') }}
              >
                {t('documents.clearFilters', { defaultValue: 'Clear Filters' })}
              </button>
            </>
          )}
        </div>
      )}

      {/* Document list */}
      {!loading && filtered.length > 0 && (
        <ul role="list" className="doc-list animate-children" aria-label="Your documents">
          {filtered.map((doc) => (
            <li key={doc.id} className="doc-card doc-card--vault">
              {/* File icon */}
              <div className={`doc-card__cat-badge ${CATEGORY_COLORS[doc.category] ?? 'cat--slate'}`} aria-hidden="true">
                <FileText size={22} strokeWidth={1.5} />
              </div>

              {/* Info */}
              <div className="doc-card__body">
                <p className="doc-card__name">{doc.file_name}</p>
                <p className="doc-card__meta">
                  <span className={`cat-chip ${CATEGORY_COLORS[doc.category] ?? 'cat--slate'}`}>
                    {doc.category}
                  </span>
                  <span>·</span>
                  <span>{formatFileSize(doc.file_size)}</span>
                  <span>·</span>
                  <span>{fmtDate(doc.created_at)}</span>
                </p>
              </div>

              {/* Actions */}
              <div className="doc-card__actions">
                <button
                  type="button"
                  className="icon-btn"
                  id={`ocr-${doc.id}`}
                  aria-label={`Extract text from ${doc.file_name}`}
                  onClick={() => setOcrDocument(doc)}
                  title={t('documents.ocrBtn')}
                >
                  <ScanText size={18} />
                </button>
                <button
                  type="button"
                  className="icon-btn"
                  id={`view-${doc.id}`}
                  aria-label={`View or download ${doc.file_name}`}
                  onClick={() => handleView(doc)}
                  disabled={viewingId === doc.id}
                  title={t('documents.viewDownload', { defaultValue: 'View / Download' })}
                >
                  {viewingId === doc.id
                    ? <Loader2 size={18} className="spin" aria-hidden="true" />
                    : <ExternalLink size={18} />
                  }
                </button>
                <button
                  type="button"
                  className="icon-btn icon-btn--danger"
                  id={`delete-${doc.id}`}
                  aria-label={`Delete ${doc.file_name}`}
                  onClick={() => setDeleteTarget(doc)}
                  title={t('documents.delete', { defaultValue: 'Delete' })}
                >
                  <Trash2 size={18} />
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      {/* Upload Modal */}
      {showUpload && (
        <UploadModal
          onClose={() => setShowUpload(false)}
          onSuccess={onUploadSuccess}
        />
      )}

      {/* Delete Confirm */}
      {deleteTarget && (
        <DeleteConfirm
          document={deleteTarget}
          onClose={() => setDeleteTarget(null)}
          onSuccess={onDeleteSuccess}
        />
      )}

      {/* OCR Modal */}
      {ocrDocument && (
        <OcrModal
          document={ocrDocument}
          onClose={() => setOcrDocument(null)}
        />
      )}
    </div>
  )
}
