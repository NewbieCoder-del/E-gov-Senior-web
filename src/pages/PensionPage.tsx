import { useState, useMemo, useEffect } from 'react'
import {
  HeartHandshake,
  CheckCircle,
  AlertCircle,
  ChevronRight,
  ExternalLink,
  FileText,
  Info,
  MapPin,
  Phone,
  Star,
  Filter,
  Search,
  Loader2,
  Sparkles,
  Volume2,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { useProfile } from '../contexts/ProfileContext'
import { useAccessibility } from '../contexts/AccessibilityContext'
import { useLanguage } from '../contexts/LanguageContext'
import {
  PENSIONS,
  matchPensions,
  PENSION_TYPE_META,
  type PensionType,
  type MatchedPension,
} from '../lib/pensionMatcher'
import { scoreColorClass, scoreLabel } from '../lib/schemesMatcher'
import { explainEligibility, recommendGenuineSchemesWithAi } from '../lib/gemini'

/* ── Filter helpers ──────────────────────────────────────── */
const PENSION_TYPES: PensionType[] = [
  'Old Age',
  'Widow',
  'Disability',
  'State Old Age',
  'State Widow',
  'State Disability',
]

/* ── Score bar (reuses scheme CSS classes) ───────────────── */
function ScoreBar({ score }: { score: number }) {
  const cc = scoreColorClass(score)
  return (
    <div className="scheme-score-bar" aria-label={`Eligibility: ${score}%`}>
      <div className="scheme-score-bar__track">
        <div className={`scheme-score-bar__fill ${cc}`} style={{ width: `${score}%` }} />
      </div>
    </div>
  )
}

/* ── Incomplete Profile Banner ───────────────────────────── */
function IncompleteBanner({ percent, missing }: { percent: number; missing: string[] }) {
  const { t } = useLanguage()
  if (percent >= 60) return null
  return (
    <div className="incomplete-banner" role="alert">
      <AlertCircle size={18} className="incomplete-banner__icon" aria-hidden="true" />
      <div className="incomplete-banner__body">
        <p className="incomplete-banner__title">{t('pension.completeProfileBanner', { defaultValue: 'Complete your profile for accurate pension matching' })}</p>
        <p className="incomplete-banner__sub">
          {t('pension.missingNotice', { fields: missing.join(', '), defaultValue: 'Missing: {fields} — these fields determine pension eligibility.' })}
        </p>
      </div>
      <Link to="/profile" className="btn btn--outline incomplete-banner__btn" id="pension-goto-profile">
        {t('common.editProfile')}
        <ChevronRight size={14} aria-hidden="true" />
      </Link>
    </div>
  )
}

/* ── Pension Card ────────────────────────────────────────── */
function PensionCard({ matched }: { matched: MatchedPension & { isAiDiscovered?: boolean } }) {
  const { pension, score, reasons, caveats, isEligible } = matched
  const { profile } = useProfile()
  const { speak } = useAccessibility()
  const { t, language } = useLanguage()
  const [showDocs, setShowDocs] = useState(false)
  const [explanation, setExplanation] = useState('')
  const [loadingExpl, setLoadingExpl] = useState(false)

  const cc = scoreColorClass(score)
  const label = scoreLabel(score)
  const meta = PENSION_TYPE_META[pension.type]

  const handleExplain = async () => {
    if (loadingExpl) return
    if (explanation) {
      setExplanation('')
      return
    }
    setLoadingExpl(true)
    const text = await explainEligibility(profile, pension, 'Pension', score, reasons, caveats, language)
    setExplanation(text)
    setLoadingExpl(false)
  }

  const handleReadAloud = () => {
    const narrative = `Pension scheme name: ${pension.name}. Monthly Amount: ${pension.monthlyAmount}. Match Score: ${score} percent. ${isEligible ? 'You are eligible.' : ''} ${reasons.length > 0 ? 'Why you qualify: ' + reasons.join(', ') : ''} Required documents include: ${pension.documents.join(', ')}.`
    speak(narrative, pension.name)
  }

  return (
    <article
      className={`pension-card ${isEligible ? 'pension-card--eligible' : ''} animate-fade-in-up`}
      aria-label={pension.name}
    >
      {/* Header */}
      <div className="pension-card__header">
        <div className="pension-card__icon-wrap">
          <span className="pension-card__emoji" aria-hidden="true">{meta.emoji}</span>
        </div>
        <div className="pension-card__badges">
          {matched.isAiDiscovered && (
            <span className="badge badge--purple" style={{ background: '#F5F3FF', color: '#7C3AED', border: '1px solid #DDD6FE', display: 'flex', alignItems: 'center', gap: '0.2rem', padding: '0.15rem 0.45rem', borderRadius: '9999px', fontSize: '0.68rem', fontWeight: 600 }}>
              <Sparkles size={10} style={{ color: '#7C3AED' }} /> Live AI
            </span>
          )}
          <span className={`pension-type-badge ${meta.color}`}>
            {t('pension.type.' + pension.type.toLowerCase().replace(/\s+/g, '-'), { defaultValue: pension.type })}
          </span>
          <span className={`scheme-score-pill ${cc}`} aria-label={`Match score ${score}%`}>
            <Star size={11} aria-hidden="true" />
            {score}%
          </span>
          {isEligible && (
            <span className="badge badge--success" role="status">
              <CheckCircle size={12} aria-hidden="true" />
              {t('common.eligible')}
            </span>
          )}
        </div>
      </div>

      {/* Name & authority */}
      <h3 className="pension-card__name">{pension.name}</h3>
      <p className="pension-card__authority">
        <MapPin size={12} aria-hidden="true" />
        {pension.authority}
      </p>

      {/* Description */}
      <p className="pension-card__desc">{pension.description}</p>

      {/* Estimated benefit highlight */}
      <div className="pension-benefit-box" aria-label="Estimated benefit">
        <HeartHandshake size={16} className="pension-benefit-box__icon" aria-hidden="true" />
        <div>
          <p className="pension-benefit-box__label">{t('common.estimatedBenefit')}</p>
          <p className="pension-benefit-box__amount">{pension.monthlyAmount}</p>
          <p className="pension-benefit-box__annual">{pension.estimatedAnnual}</p>
        </div>
      </div>

      {/* Score section */}
      <div className="scheme-score-section">
        <div className="scheme-score-section__label">
          <span className={`scheme-score-label ${cc}`}>{label}</span>
          <span className="scheme-score-section__pct">{score}% {t('schemes.match', { defaultValue: 'match' })}</span>
        </div>
        <ScoreBar score={score} />
      </div>

      {/* Why you qualify */}
      {reasons.length > 0 && (
        <ul className="reason-list" aria-label={t('common.qualifyReason')}>
          {reasons.slice(0, 3).map((r, i) => (
            <li key={i} className="reason-list__item">
              <CheckCircle size={13} className="reason-list__icon" aria-hidden="true" />
              <span>{r}</span>
            </li>
          ))}
        </ul>
      )}

      {/* Caveats */}
      {caveats.length > 0 && (
        <ul className="caveat-list" aria-label={t('common.conditions')}>
          {caveats.map((c, i) => (
            <li key={i} className="caveat-list__item">
              <Info size={12} className="caveat-list__icon" aria-hidden="true" />
              <span>{c}</span>
            </li>
          ))}
        </ul>
      )}

      {/* Required documents (expandable) */}
      {showDocs && (
        <div className="pension-docs" id={`docs-${pension.id}`}>
          <p className="pension-docs__title">
            <FileText size={13} aria-hidden="true" />
            {t('common.requiredDocs')}
          </p>
          <ul className="pension-docs__list">
            {pension.documents.map((doc, i) => (
              <li key={i} className="pension-docs__item">
                <span className="scheme-benefits__dot" aria-hidden="true" />
                {doc}
              </li>
            ))}
          </ul>
          {pension.helpline && (
            <p className="pension-helpline">
              <Phone size={12} aria-hidden="true" />
              {t('pension.helpline', { helpline: pension.helpline, defaultValue: `Helpline: ${pension.helpline}` })}
            </p>
          )}
        </div>
      )}

      {/* AI Explanation block */}
      {explanation && (
        <div className="scheme-ai-explanation" style={{ padding: '0.8rem 1rem', background: '#F8FAFC', borderLeft: '3px solid #7C3AED', borderRadius: '0.5rem', fontSize: '0.82rem', color: '#475569', lineHeight: '1.4', margin: '0.5rem 0' }}>
          <p style={{ margin: 0, fontWeight: 700, display: 'flex', alignItems: 'center', gap: '0.4rem', color: '#1E293B', marginBottom: '0.25rem' }}>
            <Sparkles size={13} style={{ color: '#7C3AED' }} />
            {t('schemes.copilotExplanation', { defaultValue: 'Copilot Explanation:' })}
          </p>
          <p style={{ margin: 0 }}>{explanation}</p>
        </div>
      )}
      {loadingExpl && (
        <div className="scheme-ai-explanation-loading" style={{ padding: '0.8rem', display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.8rem', color: '#64748B' }}>
          <Loader2 size={14} className="spin" />
          {t('schemes.copilotWriting', { defaultValue: 'Copilot is writing explanation…' })}
        </div>
      )}

      {/* Footer actions */}
      <div className="pension-card__footer" style={{ flexWrap: 'wrap', gap: '0.5rem' }}>
        <button
          type="button"
          className="btn btn--outline pension-docs-btn"
          onClick={() => setShowDocs((v) => !v)}
          aria-expanded={showDocs}
          aria-controls={`docs-${pension.id}`}
          id={`docs-toggle-${pension.id}`}
        >
          <FileText size={14} aria-hidden="true" />
          {showDocs ? t('common.hideDocs') : t('common.requiredDocs')}
        </button>
        <button
          type="button"
          className="btn btn--outline"
          onClick={handleReadAloud}
          id={`speak-pension-${pension.id}`}
          style={{ fontSize: '0.78rem', padding: '0.4rem 0.8rem', display: 'flex', alignItems: 'center', gap: '0.3rem' }}
        >
          <Volume2 size={12} style={{ color: '#7C3AED' }} />
          {t('common.readAloud')}
        </button>
        <button
          type="button"
          className="btn btn--outline"
          onClick={handleExplain}
          id={`explain-pension-${pension.id}`}
          style={{ fontSize: '0.78rem', padding: '0.4rem 0.8rem', display: 'flex', alignItems: 'center', gap: '0.3rem' }}
        >
          <Sparkles size={12} style={{ color: '#7C3AED' }} />
          {explanation ? t('common.hideExplanation') : t('common.explainWithAi')}
        </button>
        <a
          href={pension.applyLink}
          target="_blank"
          rel="noopener noreferrer"
          className="btn btn--primary"
          id={`apply-pension-${pension.id}`}
          aria-label={`Apply for ${pension.name} — opens official government website`}
        >
          {t('common.applyNow')}
          <ExternalLink size={13} aria-hidden="true" />
        </a>
      </div>
    </article>
  )
}

/* ── Main Page ───────────────────────────────────────────── */
export default function PensionPage() {
  const { profile, completion } = useProfile()
  const { t, language } = useLanguage()

  const [search, setSearch] = useState('')
  const [selectedType, setSelectedType] = useState<PensionType | 'All'>('All')

  /* AI loading and matched pensions states */
  const [aiMatched, setAiMatched] = useState<any[]>([])
  const [loadingAi, setLoadingAi] = useState(false)

  const allMatched = useMemo(() => matchPensions(profile, PENSIONS), [profile])

  /* Fetch live genuine pensions using Gemini on load/mount */
  useEffect(() => {
    if (!profile) return
    const cacheKey = `egov_ai_pensions_${profile.age}_${profile.state}_${profile.occupation}_${language}`
    const cached = sessionStorage.getItem(cacheKey)
    if (cached) {
      try {
        setAiMatched(JSON.parse(cached))
        return
      } catch (e) {}
    }

    const fetchLive = async () => {
      setLoadingAi(true)
      try {
        const results = await recommendGenuineSchemesWithAi(profile, 'Pension', language)
        const decorated = results.map(item => ({
          ...item,
          isAiDiscovered: true,
        }))
        setAiMatched(decorated)
        sessionStorage.setItem(cacheKey, JSON.stringify(decorated))
      } catch (err) {
        console.error('Failed to fetch AI pensions', err)
      } finally {
        setLoadingAi(false)
      }
    }

    const timer = setTimeout(fetchLive, 500)
    return () => clearTimeout(timer)
  }, [profile, language])

  /* Merge local matches and AI matches */
  const allMatchedCombined = useMemo(() => {
    const localIds = new Set(allMatched.map(m => m.pension.id))
    const uniqueAi = aiMatched.filter(m => !localIds.has(m.pension.id))
    return [...allMatched, ...uniqueAi]
  }, [allMatched, aiMatched])

  const filtered = useMemo(() => {
    const q = search.toLowerCase()
    return allMatchedCombined.filter((m) => {
      const matchSearch =
        !q ||
        m.pension.name.toLowerCase().includes(q) ||
        m.pension.shortName.toLowerCase().includes(q) ||
        m.pension.authority.toLowerCase().includes(q) ||
        m.pension.type.toLowerCase().includes(q)
      const matchType = selectedType === 'All' || m.pension.type === selectedType
      return matchSearch && matchType
    })
  }, [allMatchedCombined, search, selectedType])

  const eligibleCount = allMatchedCombined.filter((m) => m.isEligible).length
  const totalMatchedCount = allMatchedCombined.length

  return (
    <div className="page pension-page">
      {/* Header */}
      <div className="page-header">
        <div>
          <h2 className="page-header__title">{t('dashboard.pensionTitle')}</h2>
          <p className="page-header__sub">
            {profile
              ? t('pension.subtitleMatched', { matched: totalMatchedCount, count: eligibleCount, defaultValue: `${totalMatchedCount} pensions matched · ${eligibleCount} you are eligible for` })
              : t('dashboard.noMatches')}
          </p>
        </div>
        <div className="schemes-summary-badges">
          <span className="badge badge--blue">
            <HeartHandshake size={12} aria-hidden="true" />
            {t('schemes.matchedBadge', { count: totalMatchedCount, defaultValue: `${totalMatchedCount} Matched` })}
          </span>
          {eligibleCount > 0 && (
            <span className="badge badge--success">
              <CheckCircle size={12} aria-hidden="true" />
              {t('pension.eligibleBadge', { count: eligibleCount, defaultValue: `${eligibleCount} Eligible` })}
            </span>
          )}
        </div>
      </div>

      {/* Incomplete profile warning */}
      <IncompleteBanner percent={completion.percent} missing={completion.missingLabels} />

      {/* AI Searching status banner */}
      {loadingAi && (
        <div className="ai-searching-banner animate-pulse" style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', padding: '0.75rem 1rem', background: '#F5F3FF', border: '1px solid #DDD6FE', borderRadius: '0.5rem', marginBottom: '1rem', fontSize: '0.88rem', color: '#6D28D9', fontWeight: 500 }}>
          <Loader2 size={16} className="spin" style={{ color: '#7C3AED' }} />
          <span>✨ AI is scanning national databases (NSAP, state portals) for additional real-time pension plans matching your profile...</span>
        </div>
      )}

      {/* Toolbar */}
      <div className="schemes-toolbar">
        <div className="search-field schemes-search">
          <Search size={18} className="search-field__icon" aria-hidden="true" />
          <input
            id="pension-search"
            type="search"
            placeholder={t('pension.searchPlaceholder', { defaultValue: 'Search pensions by name, authority or type…' })}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="search-field__input"
            aria-label="Search pension schemes"
          />
        </div>
        <div className="scheme-filter-group" role="group" aria-label="Filter by pension type">
          <Filter size={14} className="scheme-filter-group__icon" aria-hidden="true" />
          <button
            type="button"
            className={`chip ${selectedType === 'All' ? 'chip--active' : ''}`}
            onClick={() => setSelectedType('All')}
            aria-pressed={selectedType === 'All'}
            id="pension-type-all"
          >
            {t('pension.allTypes', { defaultValue: 'All Types' })}
          </button>
          {PENSION_TYPES.map((tVal) => (
            <button
              key={tVal}
              type="button"
              className={`chip ${selectedType === tVal ? 'chip--active' : ''}`}
              onClick={() => setSelectedType(tVal)}
              aria-pressed={selectedType === tVal}
              id={`pension-type-${tVal.toLowerCase().replace(/\s+/g, '-')}`}
            >
              {PENSION_TYPE_META[tVal].emoji} {t('pension.type.' + tVal.toLowerCase().replace(/\s+/g, '-'), { defaultValue: tVal })}
            </button>
          ))}
        </div>
      </div>

      {/* Result count */}
      {(search || selectedType !== 'All') && (
        <p className="schemes-result-count" role="status" aria-live="polite">
          {t('pension.showingResults', { count: filtered.length, defaultValue: `Showing ${filtered.length} pensions` })}
          {search && t('schemes.forSearch', { search, defaultValue: ` for "${search}"` })}
        </p>
      )}

      {/* No profile */}
      {!profile && (
        <div className="empty-state" role="status">
          <HeartHandshake size={52} aria-hidden="true" className="empty-state__icon" />
          <p className="empty-state__text" style={{ fontSize: '1.05rem', fontWeight: 700 }}>
            {t('profile.notSetUp')}
          </p>
          <p className="empty-state__text">
            {t('pension.noProfileSub', { defaultValue: 'Set up your profile so we can analyse your pension eligibility.' })}
          </p>
          <Link to="/profile" className="btn btn--primary" id="pension-setup-profile">
            {t('profile.setUpBtn')}
            <ChevronRight size={16} aria-hidden="true" />
          </Link>
        </div>
      )}

      {/* No results after filter */}
      {profile && filtered.length === 0 && (
        <div className="empty-state" role="status">
          <HeartHandshake size={48} aria-hidden="true" className="empty-state__icon" />
          <p className="empty-state__text">{t('pension.noMatchFilters', { defaultValue: 'No pensions match your current filters.' })}</p>
          <button
            type="button"
            className="btn btn--outline"
            id="clear-pension-filters"
            onClick={() => { setSearch(''); setSelectedType('All') }}
          >
            {t('documents.clearFilters', { defaultValue: 'Clear Filters' })}
          </button>
        </div>
      )}

      {/* Pension cards */}
      {profile && filtered.length > 0 && (
        <>
          <div
            className="pension-grid-smart"
            role="list"
            aria-label="Matched pension schemes"
          >
            {filtered.map((matched) => (
              <div key={matched.pension.id} role="listitem">
                <PensionCard matched={matched} />
              </div>
            ))}
          </div>

          {/* Footer note */}
          <p className="schemes-footer-note">
            <Info size={13} aria-hidden="true" />
            {t('pension.footerNote', { defaultValue: 'Pension data sourced from official government portals (nsap.nic.in and state NIC portals). Benefits shown are indicative — actual amounts vary by state top-up. Click "Apply Now" to visit the official government website.' })}
          </p>
        </>
      )}
    </div>
  )
}
