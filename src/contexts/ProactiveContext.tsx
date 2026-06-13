import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react'
import { useProfile } from './ProfileContext'
import { useLanguage } from './LanguageContext'
import { fetchDocuments } from '../lib/documents'
import { matchSchemes } from '../lib/schemesMatcher'
import { matchPensions } from '../lib/pensionMatcher'
import { matchInsurance } from '../lib/insuranceMatcher'
import { SCHEMES } from '../data/schemes'
import { PENSIONS } from '../lib/pensionMatcher'
import { INSURANCE } from '../lib/insuranceMatcher'
import type { DocumentRecord } from '../types/documents'
import {
  calculateProfileHealth,
  getNextBestActions,
  getSmartTaskList,
  getDocumentHealth,
  explainInsightsWithAi,
  type NextBestAction,
  type SmartTask,
  type ProfileHealthInfo,
  type DocumentHealthInfo,
} from '../lib/proactiveEngine'

interface ProactiveContextType {
  health: ProfileHealthInfo
  documentHealth: DocumentHealthInfo
  nextActions: NextBestAction[]
  tasks: SmartTask[]
  aiSummary: string | null
  loadingSummary: boolean
  loadingDocs: boolean
  documents: DocumentRecord[]
  refreshProactiveData: () => Promise<void>
}

const ProactiveContext = createContext<ProactiveContextType | undefined>(undefined)

export function ProactiveProvider({ children }: { children: React.ReactNode }) {
  const { profile, completion } = useProfile()
  const { language } = useLanguage()

  const [documents, setDocuments] = useState<DocumentRecord[]>([])
  const [loadingDocs, setLoadingDocs] = useState(false)
  const [aiSummary, setAiSummary] = useState<string | null>(null)
  const [loadingSummary, setLoadingSummary] = useState(false)

  // 1. Matched lists calculated deterministically (reuses matchers — no Gemini)
  const matchedSchemes = useMemo(() => matchSchemes(profile, SCHEMES), [profile])
  const matchedPensions = useMemo(() => matchPensions(profile, PENSIONS), [profile])
  const matchedInsurances = useMemo(() => matchInsurance(profile, INSURANCE), [profile])

  // 2. Fetch documents list from Supabase
  const loadDocs = useCallback(async () => {
    setLoadingDocs(true)
    try {
      const { data } = await fetchDocuments()
      setDocuments(data || [])
    } catch (err) {
      console.error('Failed to load documents for Proactive Engine', err)
    } finally {
      setLoadingDocs(false)
    }
  }, [])

  useEffect(() => {
    loadDocs()
  }, [loadDocs, profile]) // Reload docs when profile or authentication changes

  // 3. Deterministic computations — zero Gemini calls
  const documentHealth = useMemo(() => {
    return getDocumentHealth(documents)
  }, [documents])

  const health = useMemo(() => {
    return calculateProfileHealth(profile, documents, completion, matchedSchemes, matchedPensions, matchedInsurances)
  }, [profile, documents, completion, matchedSchemes, matchedPensions, matchedInsurances])

  const nextActions = useMemo(() => {
    return getNextBestActions(profile, documents, completion, matchedSchemes, matchedPensions, matchedInsurances)
  }, [profile, documents, completion, matchedSchemes, matchedPensions, matchedInsurances])

  const tasks = useMemo(() => {
    return getSmartTaskList(documents, completion, matchedPensions, matchedInsurances)
  }, [documents, completion, matchedPensions, matchedInsurances])

  // 4. AI summary — called once per session per (completion%, docCount, language) triplet
  // Token optimization: cache key prevents re-calling Gemini on every render
  const cacheKey = useMemo(() => {
    return `egov_proactive_${completion.percent}_${documents.length}_${language}`
  }, [completion.percent, documents.length, language])

  const fetchAiSummary = useCallback(async (force = false) => {
    if (!force) {
      const cached = sessionStorage.getItem(cacheKey)
      if (cached) {
        setAiSummary(cached)
        return
      }
    }

    setLoadingSummary(true)
    try {
      const apiKey = import.meta.env.VITE_GEMINI_API_KEY
      const stats = {
        completionPercent: completion.percent,
        docCount: documents.length,
        missingDocs: tasks.filter(t => !t.isCompleted).map(t => t.label),
        schemeCount: matchedSchemes.length,
        topActions: nextActions.map(a => a.action),
      }
      const summary = await explainInsightsWithAi(stats, apiKey, language)
      setAiSummary(summary)
      sessionStorage.setItem(cacheKey, summary)
    } catch (err) {
      console.error('Failed to generate proactive summary', err)
    } finally {
      setLoadingSummary(false)
    }
  }, [cacheKey, completion.percent, documents.length, language, nextActions, tasks, matchedSchemes.length])

  // Stability guard: only fire when cacheKey changes (prevents double-fire on first load)
  // 8s delay prevents 429 rate-limit from simultaneous calls on page load
  useEffect(() => {
    const timer = setTimeout(() => {
      fetchAiSummary()
    }, 8000)
    return () => clearTimeout(timer)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cacheKey])

  const refreshProactiveData = useCallback(async () => {
    await loadDocs()
    await fetchAiSummary(true)
  }, [loadDocs, fetchAiSummary])

  return (
    <ProactiveContext.Provider
      value={{
        health,
        documentHealth,
        nextActions,
        tasks,
        aiSummary,
        loadingSummary,
        loadingDocs,
        documents,
        refreshProactiveData,
      }}
    >
      {children}
    </ProactiveContext.Provider>
  )
}

export function useProactive() {
  const context = useContext(ProactiveContext)
  if (!context) {
    throw new Error('useProactive must be used within a ProactiveProvider')
  }
  return context
}
