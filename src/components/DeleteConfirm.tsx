import { useState } from 'react'
import { Trash2, AlertTriangle, Loader2, X } from 'lucide-react'
import type { DocumentRecord } from '../types/documents'
import { deleteDocument } from '../lib/documents'

interface DeleteConfirmProps {
  document: DocumentRecord
  onClose: () => void
  onSuccess: () => void
}

export function DeleteConfirm({ document, onClose, onSuccess }: DeleteConfirmProps) {
  const [deleting, setDeleting] = useState(false)
  const [error, setError] = useState('')

  async function handleDelete() {
    setDeleting(true)
    setError('')

    const result = await deleteDocument(document)

    if (!result.success) {
      setError(result.error ?? 'Delete failed. Please try again.')
      setDeleting(false)
      return
    }

    onSuccess()
  }

  return (
    <div
      className="modal-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="delete-modal-title"
      onClick={(e) => { if (e.target === e.currentTarget && !deleting) onClose() }}
    >
      <div className="modal modal--sm">
        {/* Header */}
        <div className="modal__header">
          <div className="modal__title-group">
            <div className="modal__icon modal__icon--danger" aria-hidden="true">
              <Trash2 size={20} />
            </div>
            <h2 id="delete-modal-title" className="modal__title">Delete Document</h2>
          </div>
          <button
            type="button"
            className="modal__close"
            onClick={onClose}
            aria-label="Close"
            disabled={deleting}
          >
            <X size={20} />
          </button>
        </div>

        <div className="modal__body">
          <div className="delete-confirm__warning" role="alert">
            <AlertTriangle size={20} aria-hidden="true" />
            <p>
              Are you sure you want to delete{' '}
              <strong>"{document.file_name}"</strong>?
              <br />
              This action cannot be undone.
            </p>
          </div>

          {error && (
            <p className="form-error" role="alert" style={{ marginTop: '0.75rem' }}>
              {error}
            </p>
          )}

          <div className="modal__footer">
            <button
              type="button"
              className="btn btn--outline"
              onClick={onClose}
              disabled={deleting}
              id="cancel-delete-btn"
            >
              Cancel
            </button>
            <button
              type="button"
              className="btn btn--danger-solid"
              onClick={handleDelete}
              disabled={deleting}
              aria-busy={deleting}
              id="confirm-delete-btn"
            >
              {deleting ? (
                <><Loader2 size={18} className="spin" aria-hidden="true" /> Deleting…</>
              ) : (
                <><Trash2 size={18} aria-hidden="true" /> Delete</>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
