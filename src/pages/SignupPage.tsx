import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  Shield,
  Mail,
  Lock,
  Eye,
  EyeOff,
  User,
  AlertCircle,
  CheckCircle,
  Loader2,
} from 'lucide-react'
import { signUp } from '../lib/auth'
import { validators } from '../lib/auth'

interface FormErrors {
  fullName?: string
  email?: string
  password?: string
  confirmPassword?: string
  general?: string
}

export default function SignupPage() {
  const navigate = useNavigate()

  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirm, setShowConfirm] = useState(false)
  const [errors, setErrors] = useState<FormErrors>({})
  const [loading, setLoading] = useState(false)
  const [success, setSuccess] = useState(false)

  function validate(): boolean {
    const e: FormErrors = {}
    const nameErr = validators.fullName(fullName)
    const emailErr = validators.email(email)
    const passErr = validators.password(password)
    const confirmErr = validators.confirmPassword(confirmPassword, password)
    if (nameErr) e.fullName = nameErr
    if (emailErr) e.email = emailErr
    if (passErr) e.password = passErr
    if (confirmErr) e.confirmPassword = confirmErr
    setErrors(e)
    return Object.keys(e).length === 0
  }

  async function handleSubmit(ev: FormEvent) {
    ev.preventDefault()
    if (!validate()) return

    setLoading(true)
    setErrors({})

    const result = await signUp({ fullName, email, password })

    if (!result.success) {
      setErrors({ general: result.error })
      setLoading(false)
      return
    }

    setSuccess(true)
    setLoading(false)
  }

  /* Password strength indicator */
  const strength = (() => {
    if (!password) return 0
    let s = 0
    if (password.length >= 8) s++
    if (/[A-Z]/.test(password)) s++
    if (/[0-9]/.test(password)) s++
    if (/[^A-Za-z0-9]/.test(password)) s++
    return s
  })()

  const strengthLabels = ['', 'Weak', 'Fair', 'Good', 'Strong']
  const strengthColors = ['', 'strength--weak', 'strength--fair', 'strength--good', 'strength--strong']

  return (
    <div className="auth-page">
      {/* Brand panel */}
      <div className="auth-panel auth-panel--brand" aria-hidden="true">
        <div className="auth-brand">
          <div className="auth-brand__icon">
            <Shield size={36} strokeWidth={1.6} />
          </div>
          <h1 className="auth-brand__name">E-Gov Portal</h1>
          <p className="auth-brand__tagline">
            Join millions of citizens<br />accessing services digitally
          </p>
          <div 
            style={{
              marginTop: '1.25rem',
              padding: '0.5rem 0.9rem',
              background: 'rgba(255, 255, 255, 0.1)',
              border: '1px solid rgba(255, 255, 255, 0.25)',
              borderRadius: '2rem',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.5rem',
              fontSize: '0.78rem',
              color: '#ffffff',
              backdropFilter: 'blur(4px)'
            }}
          >
            <span style={{ display: 'inline-block', width: '6px', height: '6px', borderRadius: '50%', background: '#34D399', boxShadow: '0 0 8px #34D399' }}></span>
            <span>🔒 AES-256 Client-Side Encrypted</span>
          </div>
        </div>

        <div className="auth-features">
          {[
            { emoji: '🔒', text: 'W3C Web Crypto local database protection' },
            { emoji: '📄', text: 'Secure document vault with private key isolation' },
            { emoji: '🏛️', text: 'Access official government scheme matching' },
            { emoji: '🇮🇳', text: 'Trusted National Digital Service portal' },
          ].map((f) => (
            <div key={f.text} className="auth-feature-item">
              <span className="auth-feature-item__emoji">{f.emoji}</span>
              <span>{f.text}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Form panel */}
      <div className="auth-panel auth-panel--form">
        <div className="auth-form-container">
          {/* Mobile logo */}
          <div className="auth-mobile-brand" aria-label="E-Gov Portal">
            <div className="auth-brand__icon auth-brand__icon--sm">
              <Shield size={22} strokeWidth={1.8} />
            </div>
            <span>E-Gov Portal</span>
          </div>

          {/* Success state */}
          {success ? (
            <div className="auth-success" role="alert" aria-live="assertive">
              <div className="auth-success__icon" aria-hidden="true">
                <CheckCircle size={48} strokeWidth={1.5} />
              </div>
              <h2 className="auth-success__title">Account Created!</h2>
              <p className="auth-success__msg">
                We've sent a confirmation link to <strong>{email}</strong>.
                Please check your inbox and verify your email to activate your account.
              </p>
              <button
                id="go-to-login"
                type="button"
                className="btn btn--primary auth-submit-btn"
                onClick={() => navigate('/login')}
              >
                Go to Sign In
              </button>
            </div>
          ) : (
            <>
              <div className="auth-form-header">
                <h2 className="auth-form-title">Create account</h2>
                <p className="auth-form-subtitle">Register for E-Gov Portal</p>
              </div>

              {/* General error */}
              {errors.general && (
                <div className="auth-alert auth-alert--error" role="alert" aria-live="assertive">
                  <AlertCircle size={18} aria-hidden="true" />
                  <span>{errors.general}</span>
                </div>
              )}

              <form
                id="signup-form"
                className="auth-form"
                onSubmit={handleSubmit}
                noValidate
                aria-label="Create account form"
              >
                {/* Full name */}
                <div className="form-field">
                  <label htmlFor="signup-name" className="form-label">
                    Full Name
                  </label>
                  <div className={`form-input-wrap ${errors.fullName ? 'form-input-wrap--error' : ''}`}>
                    <User size={18} className="form-input__icon" aria-hidden="true" />
                    <input
                      id="signup-name"
                      type="text"
                      autoComplete="name"
                      placeholder="Rajesh Kumar Sharma"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      className="form-input"
                      aria-invalid={!!errors.fullName}
                      aria-describedby={errors.fullName ? 'signup-name-err' : undefined}
                      disabled={loading}
                      required
                    />
                  </div>
                  {errors.fullName && (
                    <p id="signup-name-err" className="form-error" role="alert">
                      {errors.fullName}
                    </p>
                  )}
                </div>

                {/* Email */}
                <div className="form-field">
                  <label htmlFor="signup-email" className="form-label">
                    Email address
                  </label>
                  <div className={`form-input-wrap ${errors.email ? 'form-input-wrap--error' : ''}`}>
                    <Mail size={18} className="form-input__icon" aria-hidden="true" />
                    <input
                      id="signup-email"
                      type="email"
                      autoComplete="email"
                      placeholder="you@example.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="form-input"
                      aria-invalid={!!errors.email}
                      aria-describedby={errors.email ? 'signup-email-err' : undefined}
                      disabled={loading}
                      required
                    />
                  </div>
                  {errors.email && (
                    <p id="signup-email-err" className="form-error" role="alert">
                      {errors.email}
                    </p>
                  )}
                </div>

                {/* Password */}
                <div className="form-field">
                  <label htmlFor="signup-password" className="form-label">
                    Password
                  </label>
                  <div className={`form-input-wrap ${errors.password ? 'form-input-wrap--error' : ''}`}>
                    <Lock size={18} className="form-input__icon" aria-hidden="true" />
                    <input
                      id="signup-password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="new-password"
                      placeholder="Min. 6 characters"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="form-input form-input--has-right"
                      aria-invalid={!!errors.password}
                      aria-describedby="signup-pass-strength"
                      disabled={loading}
                      required
                    />
                    <button
                      type="button"
                      className="form-input__toggle"
                      onClick={() => setShowPassword((v) => !v)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                    >
                      {showPassword
                        ? <EyeOff size={18} aria-hidden="true" />
                        : <Eye size={18} aria-hidden="true" />
                      }
                    </button>
                  </div>
                  {errors.password && (
                    <p className="form-error" role="alert">{errors.password}</p>
                  )}
                  {/* Strength bar */}
                  {password && (
                    <div
                      id="signup-pass-strength"
                      className="strength-bar"
                      aria-label={`Password strength: ${strengthLabels[strength]}`}
                    >
                      {[1, 2, 3, 4].map((i) => (
                        <div
                          key={i}
                          className={`strength-bar__seg ${i <= strength ? strengthColors[strength] : ''}`}
                        />
                      ))}
                      <span className="strength-bar__label">{strengthLabels[strength]}</span>
                    </div>
                  )}
                </div>

                {/* Confirm password */}
                <div className="form-field">
                  <label htmlFor="signup-confirm" className="form-label">
                    Confirm Password
                  </label>
                  <div className={`form-input-wrap ${errors.confirmPassword ? 'form-input-wrap--error' : ''}`}>
                    <Lock size={18} className="form-input__icon" aria-hidden="true" />
                    <input
                      id="signup-confirm"
                      type={showConfirm ? 'text' : 'password'}
                      autoComplete="new-password"
                      placeholder="Re-enter your password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      className="form-input form-input--has-right"
                      aria-invalid={!!errors.confirmPassword}
                      aria-describedby={errors.confirmPassword ? 'signup-confirm-err' : undefined}
                      disabled={loading}
                      required
                    />
                    <button
                      type="button"
                      className="form-input__toggle"
                      onClick={() => setShowConfirm((v) => !v)}
                      aria-label={showConfirm ? 'Hide password' : 'Show password'}
                    >
                      {showConfirm
                        ? <EyeOff size={18} aria-hidden="true" />
                        : <Eye size={18} aria-hidden="true" />
                      }
                    </button>
                  </div>
                  {errors.confirmPassword && (
                    <p id="signup-confirm-err" className="form-error" role="alert">
                      {errors.confirmPassword}
                    </p>
                  )}
                </div>

                {/* Submit */}
                <button
                  id="signup-submit"
                  type="submit"
                  className="btn btn--primary auth-submit-btn"
                  disabled={loading}
                  aria-busy={loading}
                >
                  {loading ? (
                    <>
                      <Loader2 size={18} className="spin" aria-hidden="true" />
                      Creating account…
                    </>
                  ) : (
                    'Create Account'
                  )}
                </button>
              </form>

              <p className="auth-switch">
                Already have an account?{' '}
                <Link to="/login" className="auth-link" id="go-to-login">
                  Sign in
                </Link>
              </p>

              <p className="auth-disclaimer">
                By creating an account you agree to our Terms of Service and Privacy Policy.
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
