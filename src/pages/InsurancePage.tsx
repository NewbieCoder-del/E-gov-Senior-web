import { useState, useMemo, useEffect } from 'react'
import {
  ShieldCheck,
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
  INSURANCE,
  matchInsurance,
  INSURANCE_TYPE_META,
  type InsuranceType,
  type MatchedInsurance,
} from '../lib/insuranceMatcher'
import { scoreColorClass, scoreLabel } from '../lib/schemesMatcher'
import { explainEligibility, recommendGenuineSchemesWithAi } from '../lib/gemini'

/* ── Filter categories ──────────────────────────────────── */
const INSURANCE_CATEGORIES: InsuranceType[] = [
  'Life',
  'Accidental',
  'Health',
  'Crop',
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
        <p className="incomplete-banner__title">
          {t('insurance.completeProfileBanner', { defaultValue: 'Complete your profile for accurate insurance matching' })}
        </p>
        <p className="incomplete-banner__sub">
          {t('insurance.missingNotice', { fields: missing.join(', '), defaultValue: 'Missing: {fields} — these fields determine insurance eligibility.' })}
        </p>
      </div>
      <Link to="/profile" className="btn btn--outline incomplete-banner__btn" id="insurance-goto-profile">
        {t('common.editProfile', { defaultValue: 'Update Profile' })}
        <ChevronRight size={14} aria-hidden="true" />
      </Link>
    </div>
  )
}

/* ── Insurance Card ──────────────────────────────────────── */
function InsuranceCard({ matched }: { matched: MatchedInsurance & { isAiDiscovered?: boolean } }) {
  const { insurance, score, reasons, caveats, isEligible } = matched
  const { profile } = useProfile()
  const { speak } = useAccessibility()
  const { t, language } = useLanguage()
  const [showDocs, setShowDocs] = useState(false)
  const [explanation, setExplanation] = useState('')
  const [loadingExpl, setLoadingExpl] = useState(false)

  const cc = scoreColorClass(score)
  const label = scoreLabel(score)
  const meta = INSURANCE_TYPE_META[insurance.type]

  const handleExplain = async () => {
    if (loadingExpl) return
    if (explanation) {
      setExplanation('')
      return
    }
    setLoadingExpl(true)
    const text = await explainEligibility(profile, insurance, 'Insurance', score, reasons, caveats, language)
    setExplanation(text)
    setLoadingExpl(false)
  }

  const handleReadAloud = () => {
    const narrative = `Insurance program name: ${insurance.name}. Coverage amount: ${insurance.coverageAmount}. Premium: ${insurance.premium}. Match Score: ${score} percent. ${isEligible ? 'You are eligible.' : ''} ${reasons.length > 0 ? 'Why you qualify: ' + reasons.join(', ') : ''} Required documents include: ${insurance.documents.join(', ')}.`
    speak(narrative, insurance.name)
  }

  return (
    <article
      className={`insurance-card ${isEligible ? 'insurance-card--eligible' : ''} animate-fade-in-up`}
      aria-label={insurance.name}
    >
      {/* Header */}
      <div className="insurance-card__header">
        <div className="insurance-card__icon-wrap">
          <span className="insurance-card__emoji" aria-hidden="true">{meta.emoji}</span>
        </div>
        <div className="insurance-card__badges">
          {matched.isAiDiscovered && (
            <span className="badge badge--purple" style={{ background: '#F5F3FF', color: '#7C3AED', border: '1px solid #DDD6FE', display: 'flex', alignItems: 'center', gap: '0.2rem', padding: '0.15rem 0.45rem', borderRadius: '9999px', fontSize: '0.68rem', fontWeight: 600 }}>
              <Sparkles size={10} style={{ color: '#7C3AED' }} /> Live AI
            </span>
          )}
          <span className={`insurance-type-badge ${meta.color}`}>
            {t('insurance.type.' + insurance.type.toLowerCase(), { defaultValue: meta.label })}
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
      <h3 className="insurance-card__name">{insurance.name}</h3>
      <p className="insurance-card__authority">
        <MapPin size={12} aria-hidden="true" />
        {insurance.authority}
      </p>

      {/* Description */}
      <p className="insurance-card__desc">{insurance.description}</p>

      {/* Premium & Coverage highlight */}
      <div className="insurance-benefit-box" aria-label="Insurance benefits">
        <ShieldCheck size={16} className="insurance-benefit-box__icon" aria-hidden="true" />
        <div>
          <p className="insurance-benefit-box__label">{t('common.coverageAmount')}</p>
          <p className="insurance-benefit-box__amount">{insurance.coverageAmount}</p>
          <p className="insurance-benefit-box__premium">{t('common.premium')}: {insurance.premium}</p>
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
        <div className="insurance-docs" id={`docs-${insurance.id}`}>
          <p className="insurance-docs__title">
            <FileText size={13} aria-hidden="true" />
            {t('common.requiredDocs')}
          </p>
          <ul className="insurance-docs__list">
            {insurance.documents.map((doc, i) => (
              <li key={i} className="insurance-docs__item">
                <span className="scheme-benefits__dot" aria-hidden="true" />
                {doc}
              </li>
            ))}
          </ul>
          {insurance.helpline && (
            <p className="insurance-helpline">
              <Phone size={12} aria-hidden="true" />
              {t('insurance.helpline', { helpline: insurance.helpline, defaultValue: `Helpline: ${insurance.helpline}` })}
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
      <div className="insurance-card__footer" style={{ flexWrap: 'wrap', gap: '0.5rem' }}>
        <button
          type="button"
          className="btn btn--outline insurance-docs-btn"
          onClick={() => setShowDocs((v) => !v)}
          aria-expanded={showDocs}
          aria-controls={`docs-${insurance.id}`}
          id={`docs-toggle-${insurance.id}`}
        >
          <FileText size={14} aria-hidden="true" />
          {showDocs ? t('common.hideDocs') : t('common.requiredDocs')}
        </button>
        <button
          type="button"
          className="btn btn--outline"
          onClick={handleReadAloud}
          id={`speak-insurance-${insurance.id}`}
          style={{ fontSize: '0.78rem', padding: '0.4rem 0.8rem', display: 'flex', alignItems: 'center', gap: '0.3rem' }}
        >
          <Volume2 size={12} style={{ color: '#7C3AED' }} />
          {t('common.readAloud')}
        </button>
        <button
          type="button"
          className="btn btn--outline"
          onClick={handleExplain}
          id={`explain-insurance-${insurance.id}`}
          style={{ fontSize: '0.78rem', padding: '0.4rem 0.8rem', display: 'flex', alignItems: 'center', gap: '0.3rem' }}
        >
          <Sparkles size={12} style={{ color: '#7C3AED' }} />
          {explanation ? t('common.hideExplanation') : t('common.explainWithAi')}
        </button>
        <a
          href={insurance.applyLink}
          target="_blank"
          rel="noopener noreferrer"
          className="btn btn--primary"
          id={`apply-insurance-${insurance.id}`}
          aria-label={`Apply for ${insurance.name} — opens official government website`}
        >
          {t('common.applyNow')}
          <ExternalLink size={13} aria-hidden="true" />
        </a>
      </div>
    </article>
  )
}

/* ── Main Page ───────────────────────────────────────────── */
export default function InsurancePage() {
  const { profile, completion } = useProfile()
  const { t, language } = useLanguage()

  const [search, setSearch] = useState('')
  const [selectedType, setSelectedType] = useState<InsuranceType | 'All'>('All')

  /* AI loading and matched insurance states */
  const [aiMatched, setAiMatched] = useState<any[]>([])
  const [loadingAi, setLoadingAi] = useState(false)

  const allMatched = useMemo(() => matchInsurance(profile, INSURANCE), [profile])

  /* Fetch live genuine insurance programs using Gemini on load/mount */
  useEffect(() => {
    if (!profile) return
    const cacheKey = `egov_ai_insurances_${profile.age}_${profile.state}_${profile.occupation}_${language}`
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
        const results = await recommendGenuineSchemesWithAi(profile, 'Insurance', language)
        const decorated = results.map(item => ({
          ...item,
          isAiDiscovered: true,
        }))
        setAiMatched(decorated)
        sessionStorage.setItem(cacheKey, JSON.stringify(decorated))
      } catch (err) {
        console.error('Failed to fetch AI insurances', err)
      } finally {
        setLoadingAi(false)
      }
    }

    const timer = setTimeout(fetchLive, 500)
    return () => clearTimeout(timer)
  }, [profile, language])

  /* Merge local matches and AI matches */
  const allMatchedCombined = useMemo(() => {
    const localIds = new Set(allMatched.map(m => m.insurance.id))
    const uniqueAi = aiMatched.filter(m => !localIds.has(m.insurance.id))
    return [...allMatched, ...uniqueAi]
  }, [allMatched, aiMatched])

  const filtered = useMemo(() => {
    const q = search.toLowerCase()
    return allMatchedCombined.filter((m) => {
      const matchSearch =
        !q ||
        m.insurance.name.toLowerCase().includes(q) ||
        m.insurance.shortName.toLowerCase().includes(q) ||
        m.insurance.authority.toLowerCase().includes(q) ||
        m.insurance.type.toLowerCase().includes(q)
      const matchType = selectedType === 'All' || m.insurance.type === selectedType
      return matchSearch && matchType
    })
  }, [allMatchedCombined, search, selectedType])

  const eligibleCount = allMatchedCombined.filter((m) => m.isEligible).length
  const totalMatchedCount = allMatchedCombined.length

  return (
    <div className="page insurance-page">
      {/* Header */}
      <div className="page-header">
        <div>
          <h2 className="page-header__title">{t('dashboard.insuranceTitle')}</h2>
          <p className="page-header__sub">
            {profile
              ? t('insurance.subtitleMatched', { matched: totalMatchedCount, count: eligibleCount, defaultValue: `${totalMatchedCount} programs matched · ${eligibleCount} you are eligible for` })
              : t('insurance.noProfileSub', { defaultValue: 'Set up your profile so we can analyse your insurance eligibility.' })}
          </p>
        </div>
        <div className="schemes-summary-badges">
          <span className="badge badge--blue">
            <ShieldCheck size={12} aria-hidden="true" />
            {t('schemes.matchedBadge', { count: totalMatchedCount, defaultValue: `${totalMatchedCount} Matched` })}
          </span>
          {eligibleCount > 0 && (
            <span className="badge badge--success">
              <CheckCircle size={12} aria-hidden="true" />
              {t('insurance.eligibleBadge', { count: eligibleCount, defaultValue: `${eligibleCount} Eligible` })}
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
          <span>✨ AI is scanning national databases (PM-JAY, jansuraksha, state policies) for additional real-time insurance programs matching your profile...</span>
        </div>
      )}

      {/* Toolbar */}
      <div className="schemes-toolbar">
        <div className="search-field schemes-search">
          <Search size={18} className="search-field__icon" aria-hidden="true" />
          <input
            id="insurance-search"
            type="search"
            placeholder={t('insurance.searchPlaceholder', { defaultValue: 'Search insurance by name, authority or type…' })}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="search-field__input"
            aria-label="Search insurance schemes"
          />
        </div>
        <div className="scheme-filter-group" role="group" aria-label={t('insurance.filterType', { defaultValue: 'Filter by insurance type' })}>
          <Filter size={14} className="scheme-filter-group__icon" aria-hidden="true" />
          <button
            type="button"
            className={`chip ${selectedType === 'All' ? 'chip--active' : ''}`}
            onClick={() => setSelectedType('All')}
            aria-pressed={selectedType === 'All'}
            id="insurance-type-all"
          >
            {t('insurance.allTypes', { defaultValue: 'All Types' })}
          </button>
          {INSURANCE_CATEGORIES.map((tCat) => (
            <button
              key={tCat}
              type="button"
              className={`chip ${selectedType === tCat ? 'chip--active' : ''}`}
              onClick={() => setSelectedType(tCat)}
              aria-pressed={selectedType === tCat}
              id={`insurance-type-${tCat.toLowerCase().replace(/\s+/g, '-')}`}
            >
              {INSURANCE_TYPE_META[tCat].emoji} {t('insurance.type.' + tCat.toLowerCase(), { defaultValue: INSURANCE_TYPE_META[tCat].label })}
            </button>
          ))}
        </div>
      </div>

      {/* Result count */}
      {(search || selectedType !== 'All') && (
        <p className="schemes-result-count" role="status" aria-live="polite">
          {t('insurance.showingResults', { count: filtered.length, defaultValue: `Showing ${filtered.length} programs` })}
          {search && t('schemes.forSearch', { search, defaultValue: ` for "${search}"` })}
        </p>
      )}

      {/* No profile */}
      {!profile && (
        <div className="empty-state" role="status">
          <ShieldCheck size={52} aria-hidden="true" className="empty-state__icon" />
          <p className="empty-state__text" style={{ fontSize: '1.05rem', fontWeight: 700 }}>
            {t('profile.notSetUp')}
          </p>
          <p className="empty-state__text">
            {t('insurance.noProfileSub', { defaultValue: 'Set up your profile so we can analyse your insurance eligibility.' })}
          </p>
          <Link to="/profile" className="btn btn--primary" id="insurance-setup-profile">
            {t('profile.setUpBtn')}
            <ChevronRight size={16} aria-hidden="true" />
          </Link>
        </div>
      )}

      {/* No results after filter */}
      {profile && filtered.length === 0 && (
        <div className="empty-state" role="status">
          <ShieldCheck size={48} aria-hidden="true" className="empty-state__icon" />
          <p className="empty-state__text">{t('insurance.noMatchFilters', { defaultValue: 'No insurance programs match your current filters.' })}</p>
          <button
            type="button"
            className="btn btn--outline"
            id="clear-insurance-filters"
            onClick={() => { setSearch(''); setSelectedType('All') }}
          >
            {t('documents.clearFilters', { defaultValue: 'Clear Filters' })}
          </button>
        </div>
      )}

      {/* Insurance cards */}
      {profile && filtered.length > 0 && (
        <>
          <div
            className="insurance-grid-smart"
            role="list"
            aria-label="Matched insurance schemes"
          >
            {filtered.map((matched) => (
              <div key={matched.insurance.id} role="listitem">
                <InsuranceCard matched={matched} />
              </div>
            ))}
          </div>

          {/* Footer note */}
          <p className="schemes-footer-note">
            <Info size={13} aria-hidden="true" />
            {t('insurance.footerNote', { defaultValue: 'Insurance data sourced from official government portals (jansuraksha.gov.in, pmjay.gov.in, and state-level healthcare trusts). Benefits shown are indicative — eligibility criteria and limits are subject to verified government updates. Click "Apply Now" to visit the official portal.' })}
          </p>
        </>
      )}
    </div>
  )
}
