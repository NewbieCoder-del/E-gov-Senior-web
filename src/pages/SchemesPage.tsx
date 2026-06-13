import { useState, useMemo, useEffect } from 'react'
import {
  Search,
  Landmark,
  ExternalLink,
  CheckCircle,
  AlertCircle,
  ChevronRight,
  Filter,
  Star,
  Info,
  MapPin,
  Briefcase,
  Users,
  Loader2,
  Sparkles,
  Volume2,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { useProfile } from '../contexts/ProfileContext'
import { useAccessibility } from '../contexts/AccessibilityContext'
import { useLanguage } from '../contexts/LanguageContext'
import { SCHEMES } from '../data/schemes'
import {
  matchSchemes,
  scoreColorClass,
  scoreLabel,
  type MatchedScheme,
} from '../lib/schemesMatcher'
import type { SchemeCategory, SchemeLevel } from '../data/schemes'
import { explainEligibility, recommendGenuineSchemesWithAi } from '../lib/gemini'

const CATEGORIES: SchemeCategory[] = [
  'Agriculture',
  'Healthcare',
  'Insurance',
  'Employment',
  'Education',
  'Housing',
  'Finance',
  'Women & Child',
  'Disability',
  'Senior Citizen',
  'Startup',
  'Skill Development',
]

const LEVELS: SchemeLevel[] = ['Central', 'State']

const CATEGORY_ICONS: Record<string, string> = {
  Agriculture: '🌾',
  Healthcare: '🏥',
  Insurance: '🛡️',
  Employment: '💼',
  Education: '📚',
  Housing: '🏠',
  Finance: '💰',
  'Women & Child': '👩‍👧',
  Disability: '♿',
  'Senior Citizen': '👴',
  Startup: '🚀',
  'Skill Development': '🎓',
}

/* ── Eligibility Score Bar ───────────────────────────────── */
function ScoreBar({ score, colorClass }: { score: number; colorClass: string }) {
  return (
    <div className="scheme-score-bar" aria-label={`Eligibility: ${score}%`}>
      <div className="scheme-score-bar__track">
        <div
          className={`scheme-score-bar__fill ${colorClass}`}
          style={{ width: `${score}%` }}
        />
      </div>
    </div>
  )
}

/* ── Scheme Card ─────────────────────────────────────────── */
function SchemeCard({ matched }: { matched: MatchedScheme & { isAiDiscovered?: boolean } }) {
  const { scheme, score, reasons, caveats } = matched
  const { profile } = useProfile()
  const { speak } = useAccessibility()
  const { t, language } = useLanguage()
  const [expanded, setExpanded] = useState(false)
  const [explanation, setExplanation] = useState('')
  const [loadingExpl, setLoadingExpl] = useState(false)

  const colorClass = scoreColorClass(score)
  const label = scoreLabel(score)

  const handleExplain = async () => {
    if (loadingExpl) return
    if (explanation) {
      setExplanation('')
      return
    }
    setLoadingExpl(true)
    const text = await explainEligibility(profile, scheme, 'Scheme', score, reasons, caveats, language)
    setExplanation(text)
    setLoadingExpl(false)
  }

  const handleReadAloud = () => {
    const narrative = `Scheme name: ${scheme.name}. Category: ${scheme.category}. Match Score: ${score} percent. ${reasons.length > 0 ? 'Why you qualify: ' + reasons.join(', ') : ''} Benefits include: ${scheme.benefits.join(', ')}.`
    speak(narrative, scheme.name)
  }

  return (
    <article className="scheme-card scheme-card--smart animate-fade-in-up" aria-label={scheme.name}>
      {/* Header row */}
      <div className="scheme-card__header">
        <div className="scheme-card__icon-wrap">
          <span className="scheme-card__emoji" aria-hidden="true">
            {CATEGORY_ICONS[scheme.category] ?? '🏛️'}
          </span>
        </div>
        <div className="scheme-card__header-badges">
          {matched.isAiDiscovered && (
            <span className="badge badge--purple" style={{ background: '#F5F3FF', color: '#7C3AED', border: '1px solid #DDD6FE', display: 'flex', alignItems: 'center', gap: '0.2rem', padding: '0.15rem 0.45rem', borderRadius: '9999px', fontSize: '0.68rem', fontWeight: 600 }}>
              <Sparkles size={10} style={{ color: '#7C3AED' }} /> Live AI
            </span>
          )}
          <span className={`scheme-level-badge scheme-level-badge--${scheme.level.toLowerCase()}`}>
            {scheme.level === 'Central' ? t('schemes.central', { defaultValue: 'Central' }) : t('schemes.state', { defaultValue: 'State' })}
          </span>
          <span className={`scheme-score-pill ${colorClass}`} aria-label={`Score ${score}%`}>
            <Star size={11} aria-hidden="true" />
            {score}%
          </span>
        </div>
      </div>

      {/* Name & ministry */}
      <h3 className="scheme-card__name">{scheme.name}</h3>
      <p className="scheme-card__ministry">
        <Briefcase size={12} aria-hidden="true" />
        {scheme.ministry}
      </p>

      {/* Score bar */}
      <div className="scheme-score-section">
        <div className="scheme-score-section__label">
          <span className={`scheme-score-label ${colorClass}`}>{label}</span>
          <span className="scheme-score-section__pct">{score}% {t('schemes.match', { defaultValue: 'match' })}</span>
        </div>
        <ScoreBar score={score} colorClass={colorClass} />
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
          {caveats.slice(0, 2).map((c, i) => (
            <li key={i} className="caveat-list__item">
              <Info size={12} className="caveat-list__icon" aria-hidden="true" />
              <span>{c}</span>
            </li>
          ))}
        </ul>
      )}

      {/* Expandable benefits */}
      {expanded && (
        <div className="scheme-benefits" id={`benefits-${scheme.id}`}>
          <p className="scheme-benefits__title">{t('common.viewBenefits').replace('View ', '')}</p>
          <ul className="scheme-benefits__list">
            {scheme.benefits.map((b, i) => (
              <li key={i} className="scheme-benefits__item">
                <span className="scheme-benefits__dot" aria-hidden="true" />
                {b}
              </li>
            ))}
          </ul>
          {scheme.eligibility.targetStates.length > 0 &&
            !scheme.eligibility.targetStates.includes('All') && (
              <p className="scheme-state-note">
                <MapPin size={12} aria-hidden="true" />
                {t('schemes.availableIn', { defaultValue: 'Available in:' })} {scheme.eligibility.targetStates.join(', ')}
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

      {/* Footer */}
      <div className="scheme-card__footer" style={{ flexWrap: 'wrap', gap: '0.5rem' }}>
        <button
          type="button"
          className="btn btn--outline scheme-expand-btn"
          onClick={() => setExpanded((v) => !v)}
          aria-expanded={expanded}
          id={`expand-${scheme.id}`}
          aria-controls={`benefits-${scheme.id}`}
        >
          {expanded ? t('common.hideDetails') : t('common.viewBenefits')}
          <ChevronRight
            size={14}
            aria-hidden="true"
            style={{ transform: expanded ? 'rotate(90deg)' : 'none', transition: 'transform 0.2s' }}
          />
        </button>
        <button
          type="button"
          className="btn btn--outline"
          onClick={handleReadAloud}
          id={`speak-${scheme.id}`}
          style={{ fontSize: '0.78rem', padding: '0.4rem 0.8rem', display: 'flex', alignItems: 'center', gap: '0.3rem' }}
        >
          <Volume2 size={12} style={{ color: '#7C3AED' }} />
          {t('common.readAloud')}
        </button>
        <button
          type="button"
          className="btn btn--outline"
          onClick={handleExplain}
          id={`explain-${scheme.id}`}
          style={{ fontSize: '0.78rem', padding: '0.4rem 0.8rem', display: 'flex', alignItems: 'center', gap: '0.3rem' }}
        >
          <Sparkles size={12} style={{ color: '#7C3AED' }} />
          {explanation ? t('common.hideExplanation') : t('common.explainWithAi')}
        </button>
        <a
          href={scheme.applyLink}
          target="_blank"
          rel="noopener noreferrer"
          className="btn btn--primary"
          id={`apply-${scheme.id}`}
          aria-label={`Apply for ${scheme.name} — opens official government website`}
        >
          {t('common.applyNow')}
          <ExternalLink size={13} aria-hidden="true" />
        </a>
      </div>
    </article>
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
        <p className="incomplete-banner__title">{t('schemes.completeProfileBanner', { defaultValue: 'Complete your profile for better matches' })}</p>
        <p className="incomplete-banner__sub">
          {t('schemes.missingNotice', { fields: missing.join(', '), defaultValue: 'Missing: {fields} — adding these unlocks more personalised recommendations.' })}
        </p>
      </div>
      <Link to="/profile" className="btn btn--outline incomplete-banner__btn" id="scheme-goto-profile">
        {t('common.editProfile')}
        <ChevronRight size={14} aria-hidden="true" />
      </Link>
    </div>
  )
}

/* ── Main Page ───────────────────────────────────────────── */
export default function SchemesPage() {
  const { profile, completion } = useProfile()
  const { t, language } = useLanguage()

  const [search, setSearch] = useState('')
  const [selectedCategory, setSelectedCategory] = useState<SchemeCategory | 'All'>('All')
  const [selectedLevel, setSelectedLevel] = useState<SchemeLevel | 'All'>('All')

  /* AI loading and matched schemes states */
  const [aiMatched, setAiMatched] = useState<any[]>([])
  const [loadingAi, setLoadingAi] = useState(false)

  /* Run matching engine — memoised on profile changes */
  const allMatched = useMemo(() => matchSchemes(profile, SCHEMES), [profile])

  /* Fetch live genuine schemes using Gemini on load/mount */
  useEffect(() => {
    if (!profile) return
    const cacheKey = `egov_ai_schemes_${profile.age}_${profile.state}_${profile.occupation}_${language}`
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
        const results = await recommendGenuineSchemesWithAi(profile, 'Scheme', language)
        const decorated = results.map(item => ({
          ...item,
          isAiDiscovered: true,
        }))
        setAiMatched(decorated)
        sessionStorage.setItem(cacheKey, JSON.stringify(decorated))
      } catch (err) {
        console.error('Failed to fetch AI schemes', err)
      } finally {
        setLoadingAi(false)
      }
    }

    const timer = setTimeout(fetchLive, 500)
    return () => clearTimeout(timer)
  }, [profile, language])

  /* Merge local matches and AI matches */
  const allMatchedCombined = useMemo(() => {
    const localIds = new Set(allMatched.map(m => m.scheme.id))
    const uniqueAi = aiMatched.filter(m => !localIds.has(m.scheme.id))
    return [...allMatched, ...uniqueAi]
  }, [allMatched, aiMatched])

  /* Apply search + category + level filters */
  const filtered = useMemo(() => {
    const q = search.toLowerCase()
    return allMatchedCombined.filter((m) => {
      const matchSearch =
        !q ||
        m.scheme.name.toLowerCase().includes(q) ||
        m.scheme.shortName.toLowerCase().includes(q) ||
        m.scheme.ministry.toLowerCase().includes(q) ||
        m.scheme.category.toLowerCase().includes(q)
      const matchCat = selectedCategory === 'All' || m.scheme.category === selectedCategory
      const matchLevel = selectedLevel === 'All' || m.scheme.level === selectedLevel
      return matchSearch && matchCat && matchLevel
    })
  }, [allMatchedCombined, search, selectedCategory, selectedLevel])

  const schemeCount = allMatched.length
  const highMatchCount = allMatched.filter((m) => m.score >= 75).length

  return (
    <div className="page schemes-page">
      {/* Page header */}
      <div className="page-header">
        <div>
          <h2 className="page-header__title">{t('dashboard.schemesTitle')}</h2>
          <p className="page-header__sub">
            {profile
              ? t('schemes.subtitleMatched', { count: schemeCount, strong: highMatchCount, defaultValue: `${schemeCount} schemes match your profile · ${highMatchCount} strong matches` })
              : t('dashboard.noMatches')}
          </p>
        </div>
        <div className="schemes-summary-badges">
          <span className="badge badge--blue">
            <Landmark size={12} aria-hidden="true" />
            {t('schemes.matchedBadge', { count: schemeCount, defaultValue: `${schemeCount} Matched` })}
          </span>
          {highMatchCount > 0 && (
            <span className="badge badge--success">
              <Star size={12} aria-hidden="true" />
              {t('schemes.strongBadge', { count: highMatchCount, defaultValue: `${highMatchCount} Strong` })}
            </span>
          )}
        </div>
      </div>

      {/* Profile completion warning */}
      <IncompleteBanner percent={completion.percent} missing={completion.missingLabels} />

      {/* AI Searching status banner */}
      {loadingAi && (
        <div className="ai-searching-banner animate-pulse" style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', padding: '0.75rem 1rem', background: '#F5F3FF', border: '1px solid #DDD6FE', borderRadius: '0.5rem', marginBottom: '1rem', fontSize: '0.88rem', color: '#6D28D9', fontWeight: 500 }}>
          <Loader2 size={16} className="spin" style={{ color: '#7C3AED' }} />
          <span>✨ AI is scanning national databases (myScheme, India.gov.in) for additional real-time schemes matching your profile...</span>
        </div>
      )}

      {/* Search toolbar */}
      <div className="schemes-toolbar">
        <div className="search-field schemes-search">
          <Search size={18} className="search-field__icon" aria-hidden="true" />
          <input
            id="scheme-search"
            type="search"
            placeholder={t('schemes.searchPlaceholder', { defaultValue: 'Search schemes by name, ministry or category…' })}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="search-field__input"
            aria-label="Search government schemes"
          />
        </div>

        {/* Level filter */}
        <div className="scheme-filter-group" role="group" aria-label="Filter by level">
          <Filter size={14} className="scheme-filter-group__icon" aria-hidden="true" />
          {(['All', ...LEVELS] as const).map((lvl) => (
            <button
              key={lvl}
              type="button"
              className={`chip ${selectedLevel === lvl ? 'chip--active' : ''}`}
              onClick={() => setSelectedLevel(lvl as SchemeLevel | 'All')}
              aria-pressed={selectedLevel === lvl}
              id={`level-${lvl.toLowerCase()}`}
            >
              {lvl === 'All'
                ? t('common.all', { defaultValue: 'All' })
                : (lvl === 'Central' ? t('schemes.central', { defaultValue: 'Central' }) : t('schemes.state', { defaultValue: 'State' }))
              }
            </button>
          ))}
        </div>
      </div>

      {/* Category chips */}
      <div className="chip-group" role="group" aria-label="Filter by category">
        <button
          type="button"
          className={`chip ${selectedCategory === 'All' ? 'chip--active' : ''}`}
          onClick={() => setSelectedCategory('All')}
          aria-pressed={selectedCategory === 'All'}
          id="cat-all"
        >
          {t('schemes.allCategories', { defaultValue: 'All Categories' })}
        </button>
        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            type="button"
            className={`chip ${selectedCategory === cat ? 'chip--active' : ''}`}
            onClick={() => setSelectedCategory(cat)}
            aria-pressed={selectedCategory === cat}
            id={`cat-${cat.toLowerCase().replace(/[\s&]+/g, '-')}`}
          >
            {CATEGORY_ICONS[cat]} {cat}
          </button>
        ))}
      </div>

      {/* Results count */}
      {(search || selectedCategory !== 'All' || selectedLevel !== 'All') && (
        <p className="schemes-result-count" role="status" aria-live="polite">
          {t('schemes.showingResults', { count: filtered.length, defaultValue: `Showing ${filtered.length} schemes` })}
          {search && t('schemes.forSearch', { search, defaultValue: ` for "${search}"` })}
        </p>
      )}

      {/* No profile state */}
      {!profile && (
        <div className="empty-state schemes-empty" role="status">
          <Landmark size={52} aria-hidden="true" className="empty-state__icon" />
          <p className="empty-state__text" style={{ fontSize: '1.05rem', fontWeight: 700 }}>
            {t('profile.notSetUp')}
          </p>
          <p className="empty-state__text">
            {t('schemes.noProfileSub', { defaultValue: 'Set up your profile so we can match you to the right government schemes.' })}
          </p>
          <Link to="/profile" className="btn btn--primary" id="scheme-setup-profile">
            {t('profile.setUpBtn')}
            <ChevronRight size={16} aria-hidden="true" />
          </Link>
        </div>
      )}

      {/* No results after filtering */}
      {profile && filtered.length === 0 && (
        <div className="empty-state" role="status">
          <Landmark size={48} aria-hidden="true" className="empty-state__icon" />
          <p className="empty-state__text">{t('schemes.noMatchFilters', { defaultValue: 'No schemes match your current filters.' })}</p>
          <button
            type="button"
            className="btn btn--outline"
            id="clear-scheme-filters"
            onClick={() => {
              setSearch('')
              setSelectedCategory('All')
              setSelectedLevel('All')
            }}
          >
            {t('documents.clearFilters', { defaultValue: 'Clear Filters' })}
          </button>
        </div>
      )}

      {/* Scheme cards grid */}
      {profile && filtered.length > 0 && (
        <>
          <div className="scheme-grid scheme-grid--smart" role="list" aria-label="Matched government schemes">
            {filtered.map((matched) => (
              <div key={matched.scheme.id} role="listitem">
                <SchemeCard matched={matched} />
              </div>
            ))}
          </div>

          {/* Footer note */}
          <p className="schemes-footer-note">
            <Info size={13} aria-hidden="true" />
            {t('common.sourceInfo')}
            {' '}
            <Users size={13} aria-hidden="true" style={{ marginLeft: 4 }} />
            {t('schemes.footerMatchingNote', { defaultValue: 'Eligibility matching is based on your profile — keep it updated for accurate results.' })}
          </p>
        </>
      )}
    </div>
  )
}
