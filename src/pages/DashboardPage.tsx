import { useMemo, useState, useEffect } from 'react'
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
  Star,
  ExternalLink,
  ShieldCheck,
  Sparkles,
  Volume2,
  RefreshCw,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { useProfile } from '../contexts/ProfileContext'
import { useLanguage } from '../contexts/LanguageContext'
import { useProactive } from '../contexts/ProactiveContext'
import { useAccessibility } from '../contexts/AccessibilityContext'
import { SCHEMES } from '../data/schemes'
import { matchSchemes, getTopRecommendations, scoreColorClass } from '../lib/schemesMatcher'
import { matchPensions, getTopPensionRecommendations, PENSION_TYPE_META } from '../lib/pensionMatcher'
import { matchInsurance, getTopInsuranceRecommendations, INSURANCE_TYPE_META } from '../lib/insuranceMatcher'
import { fetchDocuments } from '../lib/documents'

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

/* ── Profile Health Ring SVG ──────────────────────────────── */
function HealthRing({ score }: { score: number }) {
  const r = 28
  const circ = 2 * Math.PI * r
  const dashOffset = circ * (1 - score / 100)
  const color = score >= 85 ? '#10B981' : score >= 55 ? '#F59E0B' : '#EF4444'

  return (
    <div style={{ position: 'relative', width: '85px', height: '85px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <svg viewBox="0 0 70 70" className="dash-completion-ring__svg" aria-hidden="true" style={{ width: '100%', height: '100%' }}>
        <circle cx="35" cy="35" r={r} className="completion-ring__track" />
        <circle
          cx="35" cy="35" r={r}
          className="completion-ring__fill"
          strokeDasharray={`${circ}`}
          strokeDashoffset={`${dashOffset}`}
          style={{ stroke: color, strokeLinecap: 'round', transition: 'stroke-dashoffset 0.5s ease-in-out' }}
        />
      </svg>
      <span style={{ position: 'absolute', fontSize: '1.25rem', fontWeight: 800, color: '#1E293B' }}>{score}</span>
    </div>
  )
}

export default function DashboardPage() {
  const { user } = useAuth()
  const { profile } = useProfile()
  const { t } = useLanguage()
  const { speak } = useAccessibility()
  const {
    health,
    nextActions,
    tasks,
    aiSummary,
    loadingSummary,
    refreshProactiveData,
  } = useProactive()

  const [docCount, setDocCount] = useState<number | null>(null)

  useEffect(() => {
    async function loadDocCount() {
      try {
        const { data } = await fetchDocuments()
        if (data) setDocCount(data.length)
      } catch (err) {
        console.error('Failed to load documents count', err)
      }
    }
    loadDocCount()
  }, [])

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
      <div className="welcome-banner" style={{ marginBottom: '1.5rem' }}>
        <div className="welcome-banner__text">
          <h2 className="welcome-banner__title">{t('dashboard.subtitle', { name: firstName })}</h2>
        </div>
        <div className="welcome-banner__badge">
          <TrendingUp size={18} aria-hidden="true" />
          <span>{t('dashboard.updatesToday', { count: 3 })}</span>
        </div>
      </div>

      {/* ── FLAGSHIP PROACTIVE AI COMMAND CENTER ────────────────── */}
      <section aria-label="Proactive AI Command Center" style={{ marginBottom: '2.5rem' }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '1.5rem', alignItems: 'start' }}>
          
          {/* Left Panel: Insights + Actions */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
            
            {/* AI Insights panel */}
            <div className="card" style={{ padding: '1.5rem', background: 'linear-gradient(135deg, #EFF6FF 0%, #DBEAFE 100%)', border: '1px solid #BFDBFE', borderRadius: '1rem', boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.05)' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.8rem', flexWrap: 'wrap', gap: '0.5rem' }}>
                <h3 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: '0.5rem', color: '#1E40AF', fontSize: '1.1rem', fontWeight: 700 }}>
                  <Sparkles size={18} style={{ color: '#2563EB' }} />
                  {t('proactive.insightsTitle')}
                </h3>
                <div style={{ display: 'flex', gap: '0.5rem' }}>
                  <button
                    onClick={() => refreshProactiveData()}
                    className="btn btn--outline"
                    style={{ padding: '0.3rem 0.6rem', fontSize: '0.75rem', display: 'flex', alignItems: 'center', gap: '0.3rem', background: '#FFFFFF', height: 'auto', border: '1px solid #BFDBFE' }}
                    title={t('proactive.refreshBtn')}
                    disabled={loadingSummary}
                  >
                    <RefreshCw size={12} className={loadingSummary ? 'spin' : ''} />
                    {t('proactive.refreshBtn')}
                  </button>
                  {aiSummary && (
                    <button
                      onClick={() => speak(aiSummary, t('proactive.insightsTitle'))}
                      className="btn btn--outline"
                      style={{ padding: '0.3rem 0.6rem', fontSize: '0.75rem', display: 'flex', alignItems: 'center', gap: '0.3rem', background: '#FFFFFF', height: 'auto', border: '1px solid #BFDBFE' }}
                    >
                      <Volume2 size={12} style={{ color: '#2563EB' }} />
                      {t('proactive.readAloudSummary')}
                    </button>
                  )}
                </div>
              </div>
              
              {loadingSummary ? (
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: '#64748B', fontSize: '0.9rem', padding: '1rem 0' }}>
                  <RefreshCw size={16} className="spin" />
                  <span>{t('proactive.loadingSummary')}</span>
                </div>
              ) : (
                <p style={{ margin: 0, color: '#1E293B', fontSize: '0.92rem', lineHeight: 1.6, fontWeight: 500 }}>
                  {aiSummary}
                </p>
              )}
            </div>

            {/* Next Best Actions */}
            <div className="card animate-fade-in-up" style={{ padding: '1.5rem', borderRadius: '1rem' }}>
              <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 700, color: '#1E293B', marginBottom: '0.3rem' }}>
                {t('proactive.nbaTitle')}
              </h3>
              <p style={{ margin: 0, fontSize: '0.8rem', color: '#64748B', marginBottom: '1.2rem' }}>
                {t('proactive.nbaSubtitle')}
              </p>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                {nextActions.length === 0 ? (
                  <p style={{ margin: 0, fontSize: '0.88rem', color: '#64748B', fontStyle: 'italic' }}>
                    {t('proactive.nbaAllComplete')}
                  </p>
                ) : (
                  nextActions.map((nba) => {
                    const isHigh = nba.priority === 'HIGH'
                    const isMed = nba.priority === 'MEDIUM'
                    const badgeColor = isHigh ? '#EF4444' : isMed ? '#D97706' : '#2563EB'
                    const badgeBg = isHigh ? '#FEE2E2' : isMed ? '#FEF3C7' : '#EFF6FF'
                    const priorityText = isHigh 
                      ? t('proactive.nbaHighPriority') 
                      : isMed 
                        ? t('proactive.nbaMediumPriority') 
                        : t('proactive.nbaLowPriority')

                    return (
                      <div
                        key={nba.id}
                        style={{
                          display: 'flex',
                          alignItems: 'flex-start',
                          justifyContent: 'space-between',
                          gap: '1rem',
                          padding: '1rem',
                          border: '1px solid #E2E8F0',
                          borderRadius: '0.75rem',
                          background: '#FAFAFA',
                          transition: 'transform 0.2s',
                        }}
                        className="hover-lift"
                      >
                        <div style={{ flex: 1 }}>
                          <span
                            style={{
                              display: 'inline-block',
                              fontSize: '0.7rem',
                              fontWeight: 700,
                              color: badgeColor,
                              background: badgeBg,
                              padding: '0.15rem 0.45rem',
                              borderRadius: '0.375rem',
                              marginBottom: '0.4rem',
                            }}
                          >
                            {priorityText}
                          </span>
                          <h4 style={{ margin: 0, fontSize: '0.92rem', fontWeight: 700, color: '#1E293B' }}>{nba.action}</h4>
                          <p style={{ margin: 0, fontSize: '0.78rem', color: '#475569', marginTop: '0.2rem', lineHeight: 1.4 }}>{nba.reason}</p>
                        </div>
                        <Link
                          to={nba.targetPath}
                          className="btn btn--outline"
                          style={{ alignSelf: 'center', padding: '0.4rem 0.8rem', fontSize: '0.75rem', display: 'flex', alignItems: 'center', gap: '0.2rem', whiteSpace: 'nowrap', height: 'auto' }}
                        >
                        {t('proactive.takeAction')}
                          <ChevronRight size={12} />
                        </Link>
                      </div>
                    )
                  })
                )}
              </div>
            </div>

            {/* Smart Task Checklist */}
            <div className="card" style={{ padding: '1.5rem', borderRadius: '1rem' }}>
              <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 700, color: '#1E293B', marginBottom: '0.3rem' }}>
                {t('proactive.tasksTitle')}
              </h3>
              <p style={{ margin: 0, fontSize: '0.8rem', color: '#64748B', marginBottom: '1.2rem' }}>
                {t('proactive.tasksSubtitle')}
              </p>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                {tasks.map((task) => (
                  <div
                    key={task.id}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.75rem',
                      padding: '0.5rem 0',
                      borderBottom: '1px solid #F1F5F9',
                    }}
                  >
                    <span
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        width: '20px',
                        height: '20px',
                        borderRadius: '4px',
                        border: task.isCompleted ? 'none' : '2px solid #CBD5E1',
                        background: task.isCompleted ? '#10B981' : 'transparent',
                        color: '#FFFFFF',
                      }}
                    >
                      {task.isCompleted && <span style={{ fontSize: '0.75rem', fontWeight: 'bold' }}>✓</span>}
                    </span>
                    <span
                      style={{
                        fontSize: '0.88rem',
                        fontWeight: 500,
                        color: task.isCompleted ? '#94A3B8' : '#334155',
                        textDecoration: task.isCompleted ? 'line-through' : 'none',
                      }}
                    >
                      {task.label}
                    </span>
                  </div>
                ))}
              </div>
            </div>

          </div>

          {/* Right Panel: Health + Opportunities */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
            
            {/* Profile Health Card */}
            <div className="card" style={{ padding: '1.5rem', borderRadius: '1rem', display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center' }}>
              <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 700, color: '#1E293B', marginBottom: '0.2rem' }}>
                {t('proactive.healthTitle')}
              </h3>
              <p style={{ margin: 0, fontSize: '0.75rem', color: '#64748B', marginBottom: '1.2rem' }}>
                {t('proactive.healthDesc')}
              </p>

              <HealthRing score={health.score} />

              <span
                style={{
                  display: 'inline-block',
                  fontSize: '0.75rem',
                  fontWeight: 700,
                  color: health.score >= 85 ? '#047857' : health.score >= 55 ? '#B45309' : '#B91C1C',
                  background: health.score >= 85 ? '#D1FAE5' : health.score >= 55 ? '#FEF3C7' : '#FEE2E2',
                  padding: '0.25rem 0.6rem',
                  borderRadius: '0.5rem',
                  marginTop: '0.8rem',
                  marginBottom: '1.2rem',
                }}
              >
                {health.score >= 85 
                  ? t('proactive.healthBadgeExcellent') 
                  : health.score >= 55 
                    ? t('proactive.healthBadgeGood') 
                    : t('proactive.healthBadgeNeedsWork')}
              </span>

              {/* Strengths & Missing split */}
              <div style={{ width: '100%', textAlign: 'left' }}>
                <div style={{ marginBottom: '0.8rem' }}>
                  <p style={{ margin: 0, fontSize: '0.75rem', fontWeight: 700, color: '#64748B', textTransform: 'uppercase', marginBottom: '0.4rem' }}>
                    {t('proactive.healthReasons')}
                  </p>
                  {health.reasons.length === 0 ? (
                    <p style={{ margin: 0, fontSize: '0.8rem', color: '#94A3B8' }}>{t('proactive.healthNoneYet')}</p>
                  ) : (
                    <ul style={{ margin: 0, padding: 0, listStyle: 'none' }}>
                      {health.reasons.map((r, idx) => (
                        <li key={idx} style={{ fontSize: '0.8rem', color: '#065F46', display: 'flex', alignItems: 'center', gap: '0.3rem', padding: '0.15rem 0' }}>
                          <span style={{ color: '#10B981', fontWeight: 'bold' }}>✓</span> {r}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                <div>
                  <p style={{ margin: 0, fontSize: '0.75rem', fontWeight: 700, color: '#64748B', textTransform: 'uppercase', marginBottom: '0.4rem' }}>
                    {t('proactive.healthMissing')}
                  </p>
                  {health.missing.length === 0 ? (
                    <p style={{ margin: 0, fontSize: '0.8rem', color: '#10B981', fontWeight: 600 }}>✓ {t('proactive.healthAllChecks')}</p>
                  ) : (
                    <ul style={{ margin: 0, padding: 0, listStyle: 'none' }}>
                      {health.missing.map((m, idx) => (
                        <li key={idx} style={{ fontSize: '0.8rem', color: '#991B1B', display: 'flex', alignItems: 'center', gap: '0.3rem', padding: '0.15rem 0' }}>
                          <span style={{ color: '#EF4444', fontWeight: 'bold' }}>✗</span> {m}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            </div>

            {/* Benefit Opportunities Summary */}
            <div className="card" style={{ padding: '1.5rem', borderRadius: '1rem' }}>
              <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 700, color: '#1E293B', marginBottom: '0.2rem' }}>
                {t('proactive.opportunityTitle')}
              </h3>
              <p style={{ margin: 0, fontSize: '0.75rem', color: '#64748B', marginBottom: '1.2rem' }}>
                {t('proactive.opportunitySubtitle')}
              </p>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '0.8rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0.6rem 0.8rem', border: '1px solid #E2E8F0', borderRadius: '0.5rem', background: '#FAFAFA' }}>
                  <span style={{ fontSize: '0.85rem', fontWeight: 600, color: '#475569' }}>Schemes Matched</span>
                  <span style={{ fontSize: '0.95rem', fontWeight: 800, color: '#0F766E', background: '#CCFBF1', padding: '0.15rem 0.5rem', borderRadius: '0.25rem' }}>{matchedSchemes.length}</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0.6rem 0.8rem', border: '1px solid #E2E8F0', borderRadius: '0.5rem', background: '#FAFAFA' }}>
                  <span style={{ fontSize: '0.85rem', fontWeight: 600, color: '#475569' }}>Pensions Eligible</span>
                  <span style={{ fontSize: '0.95rem', fontWeight: 800, color: '#B45309', background: '#FEF3C7', padding: '0.15rem 0.5rem', borderRadius: '0.25rem' }}>{eligiblePensionCount}</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0.6rem 0.8rem', border: '1px solid #E2E8F0', borderRadius: '0.5rem', background: '#FAFAFA' }}>
                  <span style={{ fontSize: '0.85rem', fontWeight: 600, color: '#475569' }}>Insurance Eligible</span>
                  <span style={{ fontSize: '0.95rem', fontWeight: 800, color: '#6D28D9', background: '#F3E8FF', padding: '0.15rem 0.5rem', borderRadius: '0.25rem' }}>{eligibleInsuranceCount}</span>
                </div>
              </div>
            </div>

          </div>

        </div>
      </section>

      {/* Stats grid */}
      <section aria-labelledby="stats-heading">
        <h2 id="stats-heading" className="section-title">{t('dashboard.yourServices')}</h2>
        <div className="stats-grid animate-children">
          {[
            { id: 'docs', label: t('dashboard.vaultTitle'), value: docCount !== null ? String(docCount) : '—', sub: t('dashboard.vaultSub', { count: docCount ?? 0 }), icon: FileText, color: 'card--blue' },
            { id: 'schemes', label: t('dashboard.schemesTitle'), value: String(matchedSchemes.length || '—'), sub: t('dashboard.schemesSub', { count: matchedSchemes.length }), icon: Landmark, color: 'card--teal' },
            { id: 'pension', label: t('dashboard.pensionTitle'), value: String(eligiblePensionCount || (matchedPensions.length ? '0' : '—')), sub: t('dashboard.pensionSub', { count: eligiblePensionCount }), icon: HeartHandshake, color: 'card--amber' },
            { id: 'insurance', label: t('dashboard.insuranceTitle'), value: String(eligibleInsuranceCount || (matchedInsurance.length ? '0' : '—')), sub: t('dashboard.insuranceSub', { count: eligibleInsuranceCount }), icon: ShieldCheck, color: 'card--purple' },
            { id: 'assistant', label: t('nav.assistant'), value: '—', sub: t('assistant.title'), icon: MessageSquare, color: 'card--blue' },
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
          <h2 id="activity-heading" className="panel-title">{t('dashboard.recentActivity')}</h2>
          <ul role="list" className="activity-list animate-children">
            {activities.map((item) => {
              const Icon = item.icon
              const translatedTitle = 
                item.id === 1 ? t('dashboard.actAadhaar') :
                item.id === 2 ? t('dashboard.actPan') :
                item.id === 3 ? t('dashboard.actPmkisan') :
                item.id === 4 ? t('dashboard.actPension') : item.title
              const translatedTime = 
                item.id === 1 ? t('dashboard.time2h') :
                item.id === 2 ? t('dashboard.time1d') :
                item.id === 3 ? t('dashboard.time3d') :
                item.id === 4 ? t('dashboard.time5d') : item.time
              return (
                <li key={item.id} className="activity-item">
                  <span
                    className={`activity-item__icon activity-item__icon--${item.color}`}
                    aria-hidden="true"
                  >
                    <Icon size={18} strokeWidth={2} />
                  </span>
                  <div className="activity-item__body">
                    <p className="activity-item__title">{translatedTitle}</p>
                    <p className="activity-item__time">
                      <Clock size={12} aria-hidden="true" />
                      {translatedTime}
                    </p>
                  </div>
                </li>
              )
            })}
          </ul>
        </section>

        {/* Quick links */}
        <section className="quick-links-panel" aria-labelledby="ql-heading">
          <h2 id="ql-heading" className="panel-title">{t('dashboard.quickActions')}</h2>
          <div className="quick-links animate-children">
            {quickLinks.map((link) => {
              const Icon = link.icon
              const translatedLabel = 
                link.id === 'ql-docs' ? t('documents.uploadBtn') :
                link.id === 'ql-schemes' ? t('dashboard.browseSchemes') :
                link.id === 'ql-pension' ? t('dashboard.pensionStatus') :
                link.id === 'ql-help' ? t('dashboard.getHelp') : link.label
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
                  <span className="quick-link__label">{translatedLabel}</span>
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
                  {t('dashboard.recommendations')}
                </h2>
                <p className="dash-schemes-panel__sub">{t('dashboard.schemesSub', { count: matchedSchemes.length })}</p>
              </div>
              <Link to="/schemes" className="btn btn--outline" id="ql-view-all-schemes" aria-label="View all matched schemes">
                {t('common.viewAll')}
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
                      {t('common.apply')}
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
                  {t('dashboard.pensionTitle')}
                </h2>
                <p className="dash-schemes-panel__sub">
                  {t('dashboard.pensionSub', { count: eligiblePensionCount })}
                </p>
              </div>
              <Link to="/pension" className="btn btn--outline" id="ql-view-all-pensions" aria-label="View all pension schemes">
                {t('common.analyseAll')}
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
                        {t('common.eligible')}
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
                      {t('common.apply')}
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
                  {t('dashboard.insuranceTitle')}
                </h2>
                <p className="dash-schemes-panel__sub">
                  {t('dashboard.insuranceSub', { count: eligibleInsuranceCount })}
                </p>
              </div>
              <Link to="/insurance" className="btn btn--outline" id="ql-view-all-insurances" aria-label="View all insurance programs">
                {t('common.analyseAll')}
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
                      <p className="top-scheme-row__ministry">{m.insurance.coverageAmount} · {t('common.premium')}: {m.insurance.premium}</p>
                    </div>
                  </div>
                  <div className="top-scheme-row__right">
                    {m.isEligible && (
                      <span className="badge badge--success" style={{ fontSize: '0.65rem', padding: '0.18rem 0.45rem' }}>
                        <CheckCircle size={10} aria-hidden="true" />
                        {t('common.eligible')}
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
                      {t('common.apply')}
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
