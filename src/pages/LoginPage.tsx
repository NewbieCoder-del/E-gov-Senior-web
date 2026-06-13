import { useState, type FormEvent } from 'react'
import { Link, useNavigate, useLocation } from 'react-router-dom'
import { Shield, Mail, Lock, Eye, EyeOff, AlertCircle, Loader2 } from 'lucide-react'
import { signIn } from '../lib/auth'
import { validators } from '../lib/auth'

interface FormErrors {
  email?: string
  password?: string
  general?: string
}

export default function LoginPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const from = (location.state as { from?: { pathname: string } })?.from?.pathname ?? '/'

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [errors, setErrors] = useState<FormErrors>({})
  const [loading, setLoading] = useState(false)

  function validate(): boolean {
    const e: FormErrors = {}
    const emailErr = validators.email(email)
    const passErr = validators.password(password)
    if (emailErr) e.email = emailErr
    if (passErr) e.password = passErr
    setErrors(e)
    return Object.keys(e).length === 0
  }

  async function handleSubmit(ev: FormEvent) {
    ev.preventDefault()
    if (!validate()) return

    setLoading(true)
    setErrors({})

    const result = await signIn({ email, password })

    if (!result.success) {
      setErrors({ general: result.error })
      setLoading(false)
      return
    }

    navigate(from, { replace: true })
  }

  return (
    <div className="auth-page">
      {/* Left panel – branding */}
      <div className="auth-panel auth-panel--brand" aria-hidden="true">
        <div className="auth-brand">
          <div className="auth-brand__icon">
            <Shield size={36} strokeWidth={1.6} />
          </div>
          <h1 className="auth-brand__name">E-Gov Portal</h1>
          <p className="auth-brand__tagline">
            Your secure gateway to<br />government services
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
            { emoji: '🤖', text: 'AI assistant with total profile privacy' },
          ].map((f) => (
            <div key={f.text} className="auth-feature-item">
              <span className="auth-feature-item__emoji">{f.emoji}</span>
              <span>{f.text}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Right panel – form */}
      <div className="auth-panel auth-panel--form">
        <div className="auth-form-container">
          {/* Mobile logo */}
          <div className="auth-mobile-brand" aria-label="E-Gov Portal">
            <div className="auth-brand__icon auth-brand__icon--sm">
              <Shield size={22} strokeWidth={1.8} />
            </div>
            <span>E-Gov Portal</span>
          </div>

          <div className="auth-form-header">
            <h2 className="auth-form-title">Welcome back</h2>
            <p className="auth-form-subtitle">Sign in to your E-Gov account</p>
          </div>

          {/* General error */}
          {errors.general && (
            <div className="auth-alert auth-alert--error" role="alert" aria-live="assertive">
              <AlertCircle size={18} aria-hidden="true" />
              <span>{errors.general}</span>
            </div>
          )}

          <form
            id="login-form"
            className="auth-form"
            onSubmit={handleSubmit}
            noValidate
            aria-label="Sign in form"
          >
            {/* Email */}
            <div className="form-field">
              <label htmlFor="login-email" className="form-label">
                Email address
              </label>
              <div className={`form-input-wrap ${errors.email ? 'form-input-wrap--error' : ''}`}>
                <Mail size={18} className="form-input__icon" aria-hidden="true" />
                <input
                  id="login-email"
                  type="email"
                  autoComplete="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="form-input"
                  aria-invalid={!!errors.email}
                  aria-describedby={errors.email ? 'login-email-err' : undefined}
                  disabled={loading}
                  required
                />
              </div>
              {errors.email && (
                <p id="login-email-err" className="form-error" role="alert">
                  {errors.email}
                </p>
              )}
            </div>

            {/* Password */}
            <div className="form-field">
              <div className="form-label-row">
                <label htmlFor="login-password" className="form-label">
                  Password
                </label>
                <button
                  type="button"
                  className="auth-link auth-link--sm"
                  aria-label="Forgot your password?"
                >
                  Forgot password?
                </button>
              </div>
              <div className={`form-input-wrap ${errors.password ? 'form-input-wrap--error' : ''}`}>
                <Lock size={18} className="form-input__icon" aria-hidden="true" />
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="form-input form-input--has-right"
                  aria-invalid={!!errors.password}
                  aria-describedby={errors.password ? 'login-pass-err' : undefined}
                  disabled={loading}
                  required
                />
                <button
                  type="button"
                  className="form-input__toggle"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  tabIndex={0}
                >
                  {showPassword
                    ? <EyeOff size={18} aria-hidden="true" />
                    : <Eye size={18} aria-hidden="true" />
                  }
                </button>
              </div>
              {errors.password && (
                <p id="login-pass-err" className="form-error" role="alert">
                  {errors.password}
                </p>
              )}
            </div>

            {/* Submit */}
            <button
              id="login-submit"
              type="submit"
              className="btn btn--primary auth-submit-btn"
              disabled={loading}
              aria-busy={loading}
            >
              {loading ? (
                <>
                  <Loader2 size={18} className="spin" aria-hidden="true" />
                  Signing in…
                </>
              ) : (
                'Sign In'
              )}
            </button>
          </form>

          <p className="auth-switch">
            Don't have an account?{' '}
            <Link to="/signup" className="auth-link" id="go-to-signup">
              Create account
            </Link>
          </p>

          <p className="auth-disclaimer">
            By signing in you agree to our Terms of Service and Privacy Policy.
          </p>
        </div>
      </div>
    </div>
  )
}
