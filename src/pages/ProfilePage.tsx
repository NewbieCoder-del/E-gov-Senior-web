import {
  User,
  MapPin,
  Edit3,
  LogOut,
  Loader2,
  Save,
  X,
  CheckCircle,
  AlertCircle,
  ChevronDown,
  ChevronUp,
  ScanText,
  RefreshCw,
  Sparkles,
} from 'lucide-react'
import { useState, useEffect, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { useProfile } from '../contexts/ProfileContext'
import { INDIAN_STATES, GENDER_OPTIONS, OCCUPATION_OPTIONS, EMPTY_PROFILE } from '../types/profile'
import type { CitizenProfile } from '../types/profile'
import type { SuggestionComparisonRow } from '../types/suggestions'

/* ── Validation ─────────────────────────────────────────── */
interface FormErrors {
  full_name?: string
  age?: string
  state?: string
}

function validate(form: CitizenProfile): FormErrors {
  const errors: FormErrors = {}
  if (!form.full_name?.trim() || form.full_name.trim().length < 2) {
    errors.full_name = 'Full name is required (at least 2 characters).'
  }
  if (form.age === null || form.age < 1 || form.age > 120) {
    errors.age = 'Age must be between 1 and 120.'
  }
  if (!form.state) {
    errors.state = 'State is required.'
  }
  return errors
}

/* ── OCR Paste Panel ────────────────────────────────────── */
function OcrPastePanel() {
  const [open, setOpen] = useState(false)
  const [copied, setCopied] = useState(false)
  const ocrText = sessionStorage.getItem('egov_last_ocr_text')

  if (!ocrText) return null

  async function handleCopy() {
    await navigator.clipboard.writeText(ocrText!)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <div className="ocr-paste-panel">
      <button
        type="button"
        className="ocr-paste-panel__toggle"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        id="ocr-paste-toggle"
      >
        <span className="ocr-paste-panel__toggle-left">
          <ScanText size={16} aria-hidden="true" />
          OCR text available — paste values manually
        </span>
        {open ? <ChevronUp size={16} aria-hidden="true" /> : <ChevronDown size={16} aria-hidden="true" />}
      </button>

      {open && (
        <div className="ocr-paste-panel__body">
          <div className="ocr-paste-panel__header">
            <p className="ocr-paste-panel__hint">
              Read the text below and type the values into the form fields above.
            </p>
            <button
              type="button"
              className="btn btn--sm btn--outline"
              onClick={handleCopy}
              id="ocr-paste-copy"
              aria-label={copied ? 'Copied!' : 'Copy OCR text'}
            >
              {copied ? 'Copied!' : 'Copy all'}
            </button>
          </div>
          <pre className="ocr-paste-panel__text" role="region" aria-label="OCR extracted text" tabIndex={0}>
            {ocrText}
          </pre>
        </div>
      )}
    </div>
  )
}

/* ── Main Page ──────────────────────────────────────────── */
export default function ProfilePage() {
  const { user, signOut } = useAuth()
  const { profile, loading, error: profileError, completion, saveProfile, refresh, suggestions, setSuggestions } = useProfile()
  const navigate = useNavigate()

  const [editMode, setEditMode] = useState(false)
  const [form, setForm] = useState<CitizenProfile>(EMPTY_PROFILE)
  const [errors, setErrors] = useState<FormErrors>({})
  const [saving, setSaving] = useState(false)
  const [signingOut, setSigningOut] = useState(false)
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null)

  const [acceptedFields, setAcceptedFields] = useState<Record<string, boolean>>({})
  const [auditLogs, setAuditLogs] = useState<string[]>(() => {
    const stored = sessionStorage.getItem('egov_profile_audit_logs')
    return stored ? JSON.parse(stored) : []
  })

  const comparisonRows = useMemo<SuggestionComparisonRow[]>(() => {
    if (!suggestions || !profile) return []

    const fields: Array<{ key: keyof CitizenProfile; label: string }> = [
      { key: 'full_name', label: 'Full Name' },
      { key: 'age', label: 'Age' },
      { key: 'gender', label: 'Gender' },
      { key: 'state', label: 'State' },
      { key: 'occupation', label: 'Occupation' },
      { key: 'is_disabled', label: 'Disability Status' },
      { key: 'is_senior', label: 'Senior Citizen' },
    ]

    return fields
      .map(({ key, label }) => {
        const currentVal = profile[key]
        const suggestedVal = suggestions.extractedFields[key]

        let currentStr = '—'
        if (currentVal === true) currentStr = 'Yes'
        else if (currentVal === false) currentStr = 'No'
        else if (currentVal !== null && currentVal !== undefined) currentStr = String(currentVal)

        let suggestedStr = '—'
        if (suggestedVal === true) suggestedStr = 'Yes'
        else if (suggestedVal === false) suggestedStr = 'No'
        else if (suggestedVal !== null && suggestedVal !== undefined) suggestedStr = String(suggestedVal)

        let status: 'new' | 'changed' | 'identical' = 'identical'
        if (suggestedVal !== undefined && suggestedVal !== null) {
          if (currentVal === null || currentVal === undefined || currentVal === '') {
            status = 'new'
          } else if (String(currentVal).toLowerCase().trim() !== String(suggestedVal).toLowerCase().trim()) {
            status = 'changed'
          }
        }

        return {
          field: key,
          label,
          currentValue: currentStr,
          suggestedValue: suggestedStr,
          rawSuggestedValue: suggestedVal ?? null,
          status,
          accepted: status !== 'identical',
        }
      })
      .filter((r) => r.status !== 'identical')
  }, [suggestions, profile])

  // Reset accepted checkbox maps whenever suggestions load
  useEffect(() => {
    if (suggestions && profile) {
      const initial: Record<string, boolean> = {}
      comparisonRows.forEach((row) => {
        initial[row.field] = true
      })
      setAcceptedFields(initial)
    }
  }, [suggestions, profile])

  const handleApplySuggestions = async () => {
    if (!suggestions || !profile) return
    setSaving(true)

    const updatedProfile = { ...profile }
    const changes: string[] = []

    comparisonRows.forEach((row) => {
      if (acceptedFields[row.field]) {
        (updatedProfile as any)[row.field] = row.rawSuggestedValue
        changes.push(`${row.label} updated to "${row.suggestedValue}"`)
      }
    })

    if (changes.length === 0) {
      setToast({ message: 'No suggestions selected to apply.', type: 'error' })
      setSaving(false)
      return
    }

    const result = await saveProfile(updatedProfile)
    setSaving(false)

    if (result.success) {
      const auditMsg = `[${new Date().toLocaleTimeString()}] Applied updates from ${suggestions.sourceDocName} (${suggestions.docType}): ${changes.join(', ')}`
      const newLogs = [auditMsg, ...auditLogs]
      setAuditLogs(newLogs)
      sessionStorage.setItem('egov_profile_audit_logs', JSON.stringify(newLogs))

      setToast({ message: `Applied ${changes.length} suggestions successfully!`, type: 'success' })
      setSuggestions(null)
    } else {
      setToast({ message: result.error ?? 'Failed to apply suggestions.', type: 'error' })
    }
  }

  const handleRejectAllSuggestions = () => {
    setSuggestions(null)
    setToast({ message: 'Suggestions dismissed.', type: 'success' })
  }

  /* Sync form from latest profile */
  useEffect(() => {
    if (profile) {
      setForm({ ...profile })
    } else {
      setForm({ ...EMPTY_PROFILE })
    }
  }, [profile])

  /* Auto-dismiss toast */
  useEffect(() => {
    if (!toast) return
    const t = setTimeout(() => setToast(null), 4000)
    return () => clearTimeout(t)
  }, [toast])

  function handleEdit() {
    setForm(profile ? { ...profile } : { ...EMPTY_PROFILE })
    setErrors({})
    setEditMode(true)
  }

  function handleCancel() {
    setEditMode(false)
    setErrors({})
  }

  function setField<K extends keyof CitizenProfile>(key: K, value: CitizenProfile[K]) {
    setForm((prev) => ({ ...prev, [key]: value }))
    if (errors[key as keyof FormErrors]) {
      setErrors((prev) => ({ ...prev, [key]: undefined }))
    }
  }

  async function handleSave() {
    const errs = validate(form)
    if (Object.keys(errs).length > 0) {
      setErrors(errs)
      return
    }
    setSaving(true)
    const result = await saveProfile(form)
    setSaving(false)
    if (result.success) {
      setEditMode(false)
      setToast({ message: 'Profile saved successfully!', type: 'success' })
    } else {
      setToast({ message: result.error ?? 'Failed to save profile. Please try again.', type: 'error' })
    }
  }

  async function handleSignOut() {
    setSigningOut(true)
    await signOut()
    navigate('/login', { replace: true })
  }

  /* ── Completion ring SVG (small, inline) ──────────────── */
  const r = 20
  const circ = 2 * Math.PI * r
  const dashOffset = circ * (1 - completion.percent / 100)

  return (
    <div className="page profile-page">
      {/* Toast */}
      {toast && (
        <div
          className={`vault-toast vault-toast--${toast.type}`}
          role="alert"
          aria-live="assertive"
        >
          {toast.type === 'success'
            ? <span className="vault-toast__icon">✓</span>
            : <AlertCircle size={16} aria-hidden="true" />}
          {toast.message}
        </div>
      )}

      {/* ── Profile Header Card ────────────────────────────── */}
      <div className="profile-card animate-fade-in-up">
        <div className="profile-card__avatar" aria-label={`Profile: ${user?.fullName ?? 'User'}`}>
          <span aria-hidden="true">{user?.initials ?? 'U'}</span>
        </div>

        <div className="profile-card__info">
          <h2 className="profile-card__name">{user?.fullName ?? '—'}</h2>
          <p className="profile-card__email">{user?.email ?? '—'}</p>
          <div className="profile-card__badges">
            {profile?.state && (
              <span className="badge badge--blue">
                <MapPin size={12} aria-hidden="true" />
                {profile.state}
              </span>
            )}
            {profile?.is_senior && (
              <span className="badge badge--blue">Senior Citizen</span>
            )}
          </div>
        </div>

        {/* Completion mini-ring */}
        <div className="profile-completion-mini" aria-label={`Profile ${completion.percent}% complete`}>
          <svg viewBox="0 0 50 50" className="profile-completion-mini__svg" aria-hidden="true">
            <circle cx="25" cy="25" r={r} className="completion-ring__track" />
            <circle
              cx="25" cy="25" r={r}
              className="completion-ring__fill"
              strokeDasharray={`${circ}`}
              strokeDashoffset={`${dashOffset}`}
            />
          </svg>
          <span className="profile-completion-mini__pct">{completion.percent}%</span>
        </div>

        {!editMode && (
          <button
            type="button"
            className="btn btn--outline profile-edit-btn"
            id="edit-profile-btn"
            onClick={handleEdit}
            aria-label="Edit profile"
          >
            <Edit3 size={16} aria-hidden="true" />
            Edit Profile
          </button>
        )}
      </div>

      {/* ── Loading state ──────────────────────────────────── */}
      {loading && (
        <div className="profile-loading" role="status" aria-live="polite">
          <Loader2 size={22} className="spin" aria-hidden="true" />
          Loading profile…
        </div>
      )}

      {/* ── Error state ────────────────────────────────────── */}
      {profileError && !loading && (
        <div className="vault-error animate-fade-in-up" role="alert" style={{ marginBottom: '1.5rem' }}>
          <AlertCircle size={20} aria-hidden="true" />
          <div>
            <p><strong>Could not load profile.</strong></p>
            <p className="vault-error__sub">{profileError}</p>
          </div>
          <button type="button" className="btn btn--outline" onClick={refresh} id="profile-retry-btn">
            <RefreshCw size={16} aria-hidden="true" /> Retry
          </button>
        </div>
      )}

      {/* ── Profile Suggestions Widget ────────────────────── */}
      {suggestions && !editMode && !loading && comparisonRows.length > 0 && (
        <div className="profile-suggestions-panel animate-fade-in-up" role="region" aria-label="AI Profile Suggestions" style={{ marginBottom: '1.5rem' }}>
          <div className="profile-suggestions-panel__header">
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Sparkles className="icon--purple animate-pulse" size={20} aria-hidden="true" style={{ color: '#7C3AED' }} />
              <div>
                <h3 className="panel-title" style={{ margin: 0 }}>AI Profile Suggestions</h3>
                <p className="panel-subtitle" style={{ fontSize: '0.78rem', color: '#64748B', margin: '0.15rem 0 0' }}>
                  Extracted from: <strong>{suggestions.sourceDocName} ({suggestions.docType})</strong>
                </p>
              </div>
            </div>
            <button
              type="button"
              className="btn btn--sm btn--ghost"
              onClick={handleRejectAllSuggestions}
              id="dismiss-suggestions-btn"
              style={{ color: '#64748B' }}
            >
              <X size={14} aria-hidden="true" /> Ignore All
            </button>
          </div>

          <div className="profile-suggestions-table-wrap">
            <table className="profile-suggestions-table" style={{ width: '100%', borderCollapse: 'collapse', marginTop: '1rem' }}>
              <thead>
                <tr style={{ textAlign: 'left', borderBottom: '2px solid var(--color-border)' }}>
                  <th scope="col" style={{ padding: '0.5rem', width: '40px' }}>Apply</th>
                  <th scope="col" style={{ padding: '0.5rem' }}>Detail Field</th>
                  <th scope="col" style={{ padding: '0.5rem' }}>Your Current Value</th>
                  <th scope="col" style={{ padding: '0.5rem' }}>AI Suggested Value</th>
                  <th scope="col" style={{ padding: '0.5rem' }}>Type</th>
                </tr>
              </thead>
              <tbody>
                {comparisonRows.map((row) => (
                  <tr key={row.field} className={`suggestion-row suggestion-row--${row.status}`} style={{ borderBottom: '1px solid var(--color-border)' }}>
                    <td style={{ padding: '0.6rem 0.5rem' }}>
                      <input
                        type="checkbox"
                        id={`check-${row.field}`}
                        checked={!!acceptedFields[row.field]}
                        onChange={(e) => setAcceptedFields(prev => ({ ...prev, [row.field]: e.target.checked }))}
                        aria-label={`Apply suggested ${row.label}`}
                        style={{ cursor: 'pointer', width: '16px', height: '16px' }}
                      />
                    </td>
                    <td style={{ padding: '0.6rem 0.5rem' }}>
                      <label htmlFor={`check-${row.field}`} style={{ fontWeight: 600, cursor: 'pointer', fontSize: '0.88rem' }}>
                        {row.label}
                      </label>
                    </td>
                    <td style={{ padding: '0.6rem 0.5rem', fontSize: '0.88rem', color: '#475569' }}>{row.currentValue}</td>
                    <td style={{ padding: '0.6rem 0.5rem', fontSize: '0.88rem', fontWeight: 700, color: row.status === 'new' ? '#15803D' : '#1E4E8C' }}>
                      {row.suggestedValue}
                    </td>
                    <td style={{ padding: '0.6rem 0.5rem' }}>
                      <span className={`badge ${row.status === 'new' ? 'badge--success' : 'badge--blue'}`} style={{ fontSize: '0.6rem', padding: '0.15rem 0.4rem' }}>
                        {row.status === 'new' ? 'New Detail' : 'Correction'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="profile-suggestions-actions" style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem', marginTop: '1rem', borderTop: '1px solid var(--color-border)', paddingTop: '0.75rem' }}>
            <button
              type="button"
              className="btn btn--outline"
              onClick={handleRejectAllSuggestions}
              id="profile-reject-suggs"
            >
              Discard suggestions
            </button>
            <button
              type="button"
              className="btn btn--primary"
              onClick={handleApplySuggestions}
              id="profile-apply-suggs"
              disabled={saving}
            >
              {saving ? 'Applying updates…' : 'Apply Selected Suggestions'}
            </button>
          </div>
        </div>
      )}

      {/* ── View Mode ──────────────────────────────────────── */}
      {!editMode && !loading && !profileError && (
        <section className="info-panel animate-fade-in-up" aria-labelledby="profile-details-heading">
          <h3 id="profile-details-heading" className="panel-title">Citizen Profile</h3>

          {!profile ? (
            <div className="profile-empty-notice" role="status">
              <User size={32} aria-hidden="true" className="profile-empty-notice__icon" />
              <p>Your profile is not set up yet.</p>
              <button
                type="button"
                className="btn btn--primary"
                onClick={handleEdit}
                id="setup-profile-btn"
              >
                Set Up Profile
              </button>
            </div>
          ) : (
            <dl className="detail-list">
              <div className="detail-row">
                <dt>Full Name</dt>
                <dd>{profile.full_name ?? '—'}</dd>
              </div>
              <div className="detail-row">
                <dt>Age</dt>
                <dd>{profile.age ?? '—'}</dd>
              </div>
              <div className="detail-row">
                <dt>Gender</dt>
                <dd>{profile.gender ?? '—'}</dd>
              </div>
              <div className="detail-row">
                <dt>State</dt>
                <dd>{profile.state ?? '—'}</dd>
              </div>
              <div className="detail-row">
                <dt>Occupation</dt>
                <dd>{profile.occupation ?? '—'}</dd>
              </div>
              <div className="detail-row">
                <dt>Annual Income</dt>
                <dd>
                  {profile.annual_income !== null
                    ? `₹${profile.annual_income.toLocaleString('en-IN')}`
                    : '—'}
                </dd>
              </div>
              <div className="detail-row">
                <dt>Disability Status</dt>
                <dd>
                  {profile.is_disabled ? (
                    <span className="badge badge--blue">Yes</span>
                  ) : (
                    'No'
                  )}
                </dd>
              </div>
              <div className="detail-row">
                <dt>Senior Citizen</dt>
                <dd>
                  {profile.is_senior ? (
                    <span className="badge badge--blue">Yes</span>
                  ) : (
                    'No'
                  )}
                </dd>
              </div>
            </dl>
          )}
        </section>
      )}

      {/* ── Edit Mode ──────────────────────────────────────── */}
      {editMode && !loading && (
        <section className="info-panel animate-fade-in-up" aria-labelledby="edit-profile-heading">
          <h3 id="edit-profile-heading" className="panel-title">Edit Profile</h3>

          <div className="profile-form">
            {/* Full Name */}
            <div className="form-field">
              <label htmlFor="pf-name" className="form-label">
                Full Name <span className="form-required" aria-hidden="true">*</span>
              </label>
              <input
                id="pf-name"
                type="text"
                className={`form-input form-input--plain ${errors.full_name ? 'form-input--error' : ''}`}
                value={form.full_name ?? ''}
                onChange={(e) => setField('full_name', e.target.value)}
                placeholder="e.g. Rajesh Kumar"
                autoComplete="name"
                aria-required="true"
                aria-describedby={errors.full_name ? 'pf-name-err' : undefined}
              />
              {errors.full_name && (
                <p id="pf-name-err" className="form-error" role="alert">{errors.full_name}</p>
              )}
            </div>

            {/* Age */}
            <div className="form-field">
              <label htmlFor="pf-age" className="form-label">
                Age <span className="form-required" aria-hidden="true">*</span>
              </label>
              <input
                id="pf-age"
                type="number"
                className={`form-input form-input--plain ${errors.age ? 'form-input--error' : ''}`}
                value={form.age ?? ''}
                onChange={(e) => setField('age', e.target.value === '' ? null : Number(e.target.value))}
                placeholder="e.g. 45"
                min={1}
                max={120}
                aria-required="true"
                aria-describedby={errors.age ? 'pf-age-err' : undefined}
              />
              {errors.age && (
                <p id="pf-age-err" className="form-error" role="alert">{errors.age}</p>
              )}
            </div>

            {/* Gender */}
            <div className="form-field">
              <label htmlFor="pf-gender" className="form-label">Gender</label>
              <select
                id="pf-gender"
                className="form-select"
                value={form.gender ?? ''}
                onChange={(e) => setField('gender', e.target.value || null)}
              >
                <option value="">Select gender</option>
                {GENDER_OPTIONS.map((g) => (
                  <option key={g} value={g}>{g}</option>
                ))}
              </select>
            </div>

            {/* State */}
            <div className="form-field">
              <label htmlFor="pf-state" className="form-label">
                State / UT <span className="form-required" aria-hidden="true">*</span>
              </label>
              <select
                id="pf-state"
                className={`form-select ${errors.state ? 'form-select--error' : ''}`}
                value={form.state ?? ''}
                onChange={(e) => setField('state', e.target.value || null)}
                aria-required="true"
                aria-describedby={errors.state ? 'pf-state-err' : undefined}
              >
                <option value="">Select state</option>
                {INDIAN_STATES.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
              {errors.state && (
                <p id="pf-state-err" className="form-error" role="alert">{errors.state}</p>
              )}
            </div>

            {/* Occupation */}
            <div className="form-field">
              <label htmlFor="pf-occupation" className="form-label">Occupation</label>
              <select
                id="pf-occupation"
                className="form-select"
                value={form.occupation ?? ''}
                onChange={(e) => setField('occupation', e.target.value || null)}
              >
                <option value="">Select occupation</option>
                {OCCUPATION_OPTIONS.map((o) => (
                  <option key={o} value={o}>{o}</option>
                ))}
              </select>
            </div>

            {/* Annual Income */}
            <div className="form-field">
              <label htmlFor="pf-income" className="form-label">Annual Income (₹)</label>
              <input
                id="pf-income"
                type="number"
                className="form-input form-input--plain"
                value={form.annual_income ?? ''}
                onChange={(e) =>
                  setField('annual_income', e.target.value === '' ? null : Number(e.target.value))
                }
                placeholder="e.g. 250000"
                min={0}
              />
            </div>

            {/* Boolean toggles */}
            <div className="profile-toggles">
              <label className="toggle-field" htmlFor="pf-disabled">
                <div className="toggle-field__body">
                  <span className="toggle-field__label">Person with Disability</span>
                  <span className="toggle-field__sub">Eligible for disability-specific schemes</span>
                </div>
                <button
                  id="pf-disabled"
                  type="button"
                  role="switch"
                  aria-checked={form.is_disabled}
                  className={`toggle-switch ${form.is_disabled ? 'toggle-switch--on' : ''}`}
                  onClick={() => setField('is_disabled', !form.is_disabled)}
                >
                  <span className="toggle-switch__thumb" aria-hidden="true" />
                  <span className="sr-only">{form.is_disabled ? 'Yes' : 'No'}</span>
                </button>
              </label>

              <label className="toggle-field" htmlFor="pf-senior">
                <div className="toggle-field__body">
                  <span className="toggle-field__label">Senior Citizen (60+)</span>
                  <span className="toggle-field__sub">Eligible for senior citizen benefits</span>
                </div>
                <button
                  id="pf-senior"
                  type="button"
                  role="switch"
                  aria-checked={form.is_senior}
                  className={`toggle-switch ${form.is_senior ? 'toggle-switch--on' : ''}`}
                  onClick={() => setField('is_senior', !form.is_senior)}
                >
                  <span className="toggle-switch__thumb" aria-hidden="true" />
                  <span className="sr-only">{form.is_senior ? 'Yes' : 'No'}</span>
                </button>
              </label>
            </div>

            {/* OCR Paste Panel — shown only if OCR text is in session */}
            <OcrPastePanel />

            {/* Form actions */}
            <div className="profile-form__actions">
              <button
                type="button"
                className="btn btn--outline"
                onClick={handleCancel}
                id="profile-cancel-btn"
                disabled={saving}
              >
                <X size={16} aria-hidden="true" />
                Cancel
              </button>
              <button
                type="button"
                className="btn btn--primary"
                onClick={handleSave}
                id="profile-save-btn"
                disabled={saving}
                aria-busy={saving}
              >
                {saving
                  ? <><Loader2 size={16} className="spin" aria-hidden="true" /> Saving…</>
                  : <><Save size={16} aria-hidden="true" /> Save Profile</>
                }
              </button>
            </div>
          </div>
        </section>
      )}

      {/* ── Completion summary (view mode only) ─────────────── */}
      {!editMode && !loading && completion.percent < 100 && completion.missingLabels.length > 0 && (
        <div className="profile-missing-notice" role="status">
          <CheckCircle size={16} aria-hidden="true" />
          <p>
            Complete your profile to unlock scheme recommendations.
            Missing: <strong>{completion.missingLabels.join(', ')}</strong>
            {completion.missingLabels.length < (completion.totalFields - completion.filledFields) && '…'}
          </p>
        </div>
      )}

      {/* ── AI Change History (Audit Logs) ───────────────── */}
      {!editMode && !loading && auditLogs.length > 0 && (
        <section className="info-panel animate-fade-in-up" aria-labelledby="audit-logs-heading" style={{ marginTop: '1.5rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
            <h3 id="audit-logs-heading" className="panel-title" style={{ margin: 0 }}>AI Profile Update Logs</h3>
            <button
              type="button"
              className="btn btn--sm btn--outline"
              onClick={() => {
                sessionStorage.removeItem('egov_profile_audit_logs')
                setAuditLogs([])
              }}
              id="clear-audit-logs"
            >
              Clear Logs
            </button>
          </div>
          <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            {auditLogs.map((log, index) => (
              <li key={index} style={{ fontSize: '0.78rem', color: '#475569', background: '#F8FAFC', padding: '0.5rem 0.75rem', borderRadius: '0.375rem', borderLeft: '3px solid #7C3AED' }}>
                {log}
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* ── Sign Out ──────────────────────────────────────── */}
      {!editMode && (
        <div className="profile-signout">
          <button
            id="signout-btn"
            type="button"
            className="btn btn--danger"
            aria-label="Sign out of your account"
            onClick={handleSignOut}
            disabled={signingOut}
            aria-busy={signingOut}
          >
            {signingOut
              ? <><Loader2 size={18} className="spin" aria-hidden="true" /> Signing out…</>
              : <><LogOut size={18} aria-hidden="true" /> Sign Out</>
            }
          </button>
        </div>
      )}
    </div>
  )
}
