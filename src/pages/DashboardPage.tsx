import { useMemo } from 'react'
import {
  FileText,
  Landmark,
  HeartHandshake,
  MessageSquare,
  TrendingUp,
  CheckCircle,
  Clock,
  AlertCircle,
  ChevronRight,
  User,
  Star,
  ExternalLink,
  ShieldCheck,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { useProfile } from '../contexts/ProfileContext'
import { SCHEMES } from '../data/schemes'
import { matchSchemes, getTopRecommendations, scoreColorClass } from '../lib/schemesMatcher'
import { matchPensions, getTopPensionRecommendations, PENSION_TYPE_META } from '../lib/pensionMatcher'
import { matchInsurance, getTopInsuranceRecommendations, INSURANCE_TYPE_META } from '../lib/insuranceMatcher'

const quickLinks = [
  { id: 'ql-docs', label: 'Upload Document', path: '/documents', icon: FileText },
  { id: 'ql-schemes', label: 'Browse Schemes', path: '/schemes', icon: Landmark },
  { id: 'ql-pension', label: 'Pension Status', path: '/pension', icon: HeartHandshake },
  { id: 'ql-help', label: 'Get Help', path: '/assistant', icon: MessageSquare },
]

const activities = [
  { id: 1, status: 'success', icon: CheckCircle, title: 'Aadhaar verified successfully', time: '2 hours ago', color: 'success' },
  { id: 2, status: 'pending', icon: Clock, title: 'PAN card application under review', time: '1 day ago', color: 'warning' },
  { id: 3, status: 'action', icon: AlertCircle, title: 'PM-KISAN registration requires documents', time: '3 days ago', color: 'error' },
  { id: 4, status: 'success', icon: CheckCircle, title: 'Pension credit processed', time: '5 days ago', color: 'success' },
]

/* ── Profile Completion Ring SVG ─────────────────────────── */
function CompletionRing({ percent }: { percent: number }) {
  const r = 28
  const circ = 2 * Math.PI * r
  const dashOffset = circ * (1 - percent / 100)
  const color = percent >= 80 ? '#22C55E' : percent >= 40 ? '#1E4E8C' : '#F59E0B'

  return (
    <svg viewBox="0 0 70 70" className="dash-completion-ring__svg" aria-hidden="true">
      <circle cx="35" cy="35" r={r} className="completion-ring__track" />
      <circle
        cx="35" cy="35" r={r}
        className="completion-ring__fill"
        strokeDasharray={`${circ}`}
        strokeDashoffset={`${dashOffset}`}
        style={{ stroke: color }}
      />
    </svg>
  )
}

export default function DashboardPage() {
  const { user } = useAuth()
  const { profile, completion } = useProfile()

  const firstName = user?.fullName?.split(' ')[0] ?? 'Citizen'

  const matchedSchemes = useMemo(() => matchSchemes(profile, SCHEMES), [profile])
  const topSchemes = useMemo(() => getTopRecommendations(profile, SCHEMES, 3), [profile])
  const matchedPensions = useMemo(() => matchPensions(profile), [profile])
  const topPensions = useMemo(() => getTopPensionRecommendations(profile, 2), [profile])
  const eligiblePensionCount = useMemo(() => matchedPensions.filter((m) => m.isEligible).length, [matchedPensions])
  const matchedInsurance = useMemo(() => matchInsurance(profile), [profile])
  const topInsurance = useMemo(() => getTopInsuranceRecommendations(profile, 2), [profile])
  const eligibleInsuranceCount = useMemo(() => matchedInsurance.filter((m) => m.isEligible).length, [matchedInsurance])

  return (
    <div className="page dashboard-page">
      {/* Welcome banner */}
      <div className="welcome-banner">
        <div className="welcome-banner__text">
          <h2 className="welcome-banner__title">Welcome back, {firstName} 👋</h2>
          <p className="welcome-banner__subtitle">
            Here's an overview of your government services and recent activity.
          </p>
        </div>
        <div className="welcome-banner__badge">
          <TrendingUp size={18} aria-hidden="true" />
          <span>3 updates today</span>
        </div>
      </div>

      {/* ── Profile Completion Card ─────────────────────────── */}
      <section aria-labelledby="completion-heading">
        <div className="dash-completion-card" role="article">
          <div className="dash-completion-card__ring" aria-label={`Profile ${completion.percent}% complete`}>
            <CompletionRing percent={completion.percent} />
            <span className="dash-completion-card__pct">{completion.percent}%</span>
          </div>

          <div className="dash-completion-card__body">
            <h2 id="completion-heading" className="dash-completion-card__title">
              Profile Completion
            </h2>
            <p className="dash-completion-card__sub">
              {completion.percent === 100
                ? 'Your profile is complete! Scheme matching is ready.'
                : completion.missingLabels.length > 0
                  ? `Missing: ${completion.missingLabels.join(', ')}${completion.filledFields + completion.missingLabels.length < completion.totalFields ? '…' : ''}`
                  : 'Complete your profile to unlock scheme recommendations.'}
            </p>
            <div className="dash-completion-card__bar-wrap" aria-hidden="true">
              <div
                className="dash-completion-card__bar"
                style={{ width: `${completion.percent}%` }}
              />
            </div>
          </div>

          <Link
            to="/profile"
            id="ql-complete-profile"
            className="btn btn--outline dash-completion-card__cta"
            aria-label="Go to profile page"
          >
            <User size={16} aria-hidden="true" />
            {completion.percent === 100 ? 'View Profile' : 'Complete Profile'}
            <ChevronRight size={14} aria-hidden="true" />
          </Link>
        </div>
      </section>

      {/* Stats grid */}
      <section aria-labelledby="stats-heading">
        <h2 id="stats-heading" className="section-title">Your Services</h2>
        <div className="stats-grid animate-children">
          {[
            { id: 'docs', label: 'Documents', value: '—', sub: 'Uploaded', icon: FileText, color: 'card--blue' },
            { id: 'schemes', label: 'Eligible Schemes', value: String(matchedSchemes.length || '—'), sub: 'Based on your profile', icon: Landmark, color: 'card--teal' },
            { id: 'pension', label: 'Pension Eligible', value: String(eligiblePensionCount || (matchedPensions.length ? '0' : '—')), sub: eligiblePensionCount === 1 ? '1 pension found' : `${eligiblePensionCount} pensions found`, icon: HeartHandshake, color: 'card--amber' },
            { id: 'insurance', label: 'Insurance Eligible', value: String(eligibleInsuranceCount || (matchedInsurance.length ? '0' : '—')), sub: eligibleInsuranceCount === 1 ? '1 program found' : `${eligibleInsuranceCount} programs found`, icon: ShieldCheck, color: 'card--purple' },
            { id: 'assistant', label: 'AI Queries', value: '—', sub: 'This month', icon: MessageSquare, color: 'card--blue' },
          ].map((stat) => {
            const Icon = stat.icon
            return (
              <div key={stat.id} className={`stat-card ${stat.color}`} role="article">
                <div className="stat-card__icon" aria-hidden="true">
                  <Icon size={22} strokeWidth={1.8} />
                </div>
                <div className="stat-card__body">
                  <p className="stat-card__label">{stat.label}</p>
                  <p className="stat-card__value">{stat.value}</p>
                  <p className="stat-card__sub">{stat.sub}</p>
                </div>
              </div>
            )
          })}
        </div>
      </section>

      {/* Two-column: activity + quick links */}
      <div className="dashboard-grid">
        {/* Recent activity */}
        <section className="activity-panel" aria-labelledby="activity-heading">
          <h2 id="activity-heading" className="panel-title">Recent Activity</h2>
          <ul role="list" className="activity-list animate-children">
            {activities.map((item) => {
              const Icon = item.icon
              return (
                <li key={item.id} className="activity-item">
                  <span
                    className={`activity-item__icon activity-item__icon--${item.color}`}
                    aria-hidden="true"
                  >
                    <Icon size={18} strokeWidth={2} />
                  </span>
                  <div className="activity-item__body">
                    <p className="activity-item__title">{item.title}</p>
                    <p className="activity-item__time">
                      <Clock size={12} aria-hidden="true" />
                      {item.time}
                    </p>
                  </div>
                </li>
              )
            })}
          </ul>
        </section>

        {/* Quick links */}
        <section className="quick-links-panel" aria-labelledby="ql-heading">
          <h2 id="ql-heading" className="panel-title">Quick Actions</h2>
          <div className="quick-links animate-children">
            {quickLinks.map((link) => {
              const Icon = link.icon
              return (
                <Link
                  key={link.id}
                  id={link.id}
                  to={link.path}
                  className="quick-link"
                >
                  <span className="quick-link__icon" aria-hidden="true">
                    <Icon size={20} strokeWidth={1.8} />
                  </span>
                  <span className="quick-link__label">{link.label}</span>
                  <ChevronRight size={16} className="quick-link__arrow" aria-hidden="true" />
                </Link>
              )
            })}
          </div>
        </section>
      </div>

      {/* Top scheme recommendations */}
      {topSchemes.length > 0 && (
        <section aria-labelledby="top-schemes-heading">
          <div className="dash-schemes-panel">
            <div className="dash-schemes-panel__header">
              <div>
                <h2 id="top-schemes-heading" className="panel-title" style={{ marginBottom: 0 }}>
                  Top Scheme Recommendations
                </h2>
                <p className="dash-schemes-panel__sub">Based on your profile — click to apply</p>
              </div>
              <Link to="/schemes" className="btn btn--outline" id="ql-view-all-schemes" aria-label="View all matched schemes">
                View All
                <ChevronRight size={14} aria-hidden="true" />
              </Link>
            </div>
            <ul className="top-scheme-list animate-children" role="list">
              {topSchemes.map((m) => (
                <li key={m.scheme.id} className="top-scheme-row">
                  <div className="top-scheme-row__left">
                    <span className="top-scheme-row__emoji" aria-hidden="true">
                      {m.scheme.category === 'Agriculture' ? '🌾'
                        : m.scheme.category === 'Healthcare' ? '🏥'
                        : m.scheme.category === 'Insurance' ? '🛡️'
                        : m.scheme.category === 'Senior Citizen' ? '👴'
                        : m.scheme.category === 'Disability' ? '♿'
                        : m.scheme.category === 'Women & Child' ? '👩‍👧'
                        : m.scheme.category === 'Employment' ? '💼'
                        : m.scheme.category === 'Education' ? '📚'
                        : m.scheme.category === 'Housing' ? '🏠'
                        : m.scheme.category === 'Finance' ? '💰'
                        : '🏛️'}
                    </span>
                    <div className="top-scheme-row__body">
                      <p className="top-scheme-row__name">{m.scheme.shortName}</p>
                      <p className="top-scheme-row__ministry">{m.scheme.ministry.split('(')[0].trim()}</p>
                    </div>
                  </div>
                  <div className="top-scheme-row__right">
                    <span className={`scheme-score-pill ${scoreColorClass(m.score)}`}>
                      <Star size={10} aria-hidden="true" />
                      {m.score}%
                    </span>
                    <a
                      href={m.scheme.applyLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="top-scheme-row__apply"
                      id={`dash-apply-${m.scheme.id}`}
                      aria-label={`Apply for ${m.scheme.name}`}
                    >
                      Apply
                      <ExternalLink size={11} aria-hidden="true" />
                    </a>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}
      {/* Pension Eligibility Widget */}
      {topPensions.length > 0 && (
        <section aria-labelledby="top-pensions-heading">
          <div className="dash-schemes-panel">
            <div className="dash-schemes-panel__header">
              <div>
                <h2 id="top-pensions-heading" className="panel-title" style={{ marginBottom: 0 }}>
                  Pension Eligibility
                </h2>
                <p className="dash-schemes-panel__sub">
                  {eligiblePensionCount > 0
                    ? `You are eligible for ${eligiblePensionCount} pension scheme${eligiblePensionCount > 1 ? 's' : ''}`
                    : 'Potential pension matches based on your profile'}
                </p>
              </div>
              <Link to="/pension" className="btn btn--outline" id="ql-view-all-pensions" aria-label="View all pension schemes">
                Analyse All
                <ChevronRight size={14} aria-hidden="true" />
              </Link>
            </div>
            <ul className="top-scheme-list animate-children" role="list">
              {topPensions.map((m) => (
                <li key={m.pension.id} className="top-scheme-row">
                  <div className="top-scheme-row__left">
                    <span className="top-scheme-row__emoji" aria-hidden="true">
                      {PENSION_TYPE_META[m.pension.type].emoji}
                    </span>
                    <div className="top-scheme-row__body">
                      <p className="top-scheme-row__name">{m.pension.shortName}</p>
                      <p className="top-scheme-row__ministry">{m.pension.monthlyAmount}</p>
                    </div>
                  </div>
                  <div className="top-scheme-row__right">
                    {m.isEligible && (
                      <span className="badge badge--success" style={{ fontSize: '0.65rem', padding: '0.18rem 0.45rem' }}>
                        <CheckCircle size={10} aria-hidden="true" />
                        Eligible
                      </span>
                    )}
                    <span className={`scheme-score-pill ${scoreColorClass(m.score)}`}>
                      <Star size={10} aria-hidden="true" />
                      {m.score}%
                    </span>
                    <a
                      href={m.pension.applyLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="top-scheme-row__apply"
                      id={`dash-apply-pension-${m.pension.id}`}
                      aria-label={`Apply for ${m.pension.name}`}
                    >
                      Apply
                      <ExternalLink size={11} aria-hidden="true" />
                    </a>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}
      {/* Insurance Eligibility Widget */}
      {topInsurance.length > 0 && (
        <section aria-labelledby="top-insurance-heading">
          <div className="dash-schemes-panel">
            <div className="dash-schemes-panel__header">
              <div>
                <h2 id="top-insurance-heading" className="panel-title" style={{ marginBottom: 0 }}>
                  Insurance Eligibility
                </h2>
                <p className="dash-schemes-panel__sub">
                  {eligibleInsuranceCount > 0
                    ? `You are eligible for ${eligibleInsuranceCount} insurance program${eligibleInsuranceCount > 1 ? 's' : ''}`
                    : 'Potential insurance matches based on your profile'}
                </p>
              </div>
              <Link to="/insurance" className="btn btn--outline" id="ql-view-all-insurances" aria-label="View all insurance programs">
                Analyse All
                <ChevronRight size={14} aria-hidden="true" />
              </Link>
            </div>
            <ul className="top-scheme-list animate-children" role="list">
              {topInsurance.map((m) => (
                <li key={m.insurance.id} className="top-scheme-row">
                  <div className="top-scheme-row__left">
                    <span className="top-scheme-row__emoji" aria-hidden="true">
                      {INSURANCE_TYPE_META[m.insurance.type].emoji}
                    </span>
                    <div className="top-scheme-row__body">
                      <p className="top-scheme-row__name">{m.insurance.shortName}</p>
                      <p className="top-scheme-row__ministry">{m.insurance.coverageAmount} · Premium: {m.insurance.premium}</p>
                    </div>
                  </div>
                  <div className="top-scheme-row__right">
                    {m.isEligible && (
                      <span className="badge badge--success" style={{ fontSize: '0.65rem', padding: '0.18rem 0.45rem' }}>
                        <CheckCircle size={10} aria-hidden="true" />
                        Eligible
                      </span>
                    )}
                    <span className={`scheme-score-pill ${scoreColorClass(m.score)}`}>
                      <Star size={10} aria-hidden="true" />
                      {m.score}%
                    </span>
                    <a
                      href={m.insurance.applyLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="top-scheme-row__apply"
                      id={`dash-apply-insurance-${m.insurance.id}`}
                      aria-label={`Apply for ${m.insurance.name}`}
                    >
                      Apply
                      <ExternalLink size={11} aria-hidden="true" />
                    </a>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}
    </div>
  )
}
