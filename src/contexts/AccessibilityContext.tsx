import React, { createContext, useContext, useState, useEffect, useCallback } from 'react'
import { useLanguage } from './LanguageContext'

interface AccessibilityContextType {
  seniorMode: boolean
  fontScaling: 'standard' | 'large'
  highContrast: boolean
  language: string
  voice: string
  availableVoices: SpeechSynthesisVoice[]
  toggleSeniorMode: () => void
  setFontScaling: (scale: 'standard' | 'large') => void
  toggleHighContrast: () => void
  setLanguage: (lang: string) => void
  setVoice: (voiceName: string) => void

  // Global Speech Controller
  speechText: string | null
  speechTitle: string | null
  speechState: 'idle' | 'playing' | 'paused'
  speak: (text: string, title?: string) => void
  pause: () => void
  resume: () => void
  stop: () => void
}

const AccessibilityContext = createContext<AccessibilityContextType | undefined>(undefined)

export function AccessibilityProvider({ children }: { children: React.ReactNode }) {
  const { language, changeLanguage } = useLanguage()
  const [seniorMode, setSeniorModeState] = useState<boolean>(() => {
    return localStorage.getItem('egov_senior_mode') === 'true'
  })
  const [fontScaling, setFontScalingState] = useState<'standard' | 'large'>(() => {
    return (localStorage.getItem('egov_font_scaling') as 'standard' | 'large') || 'standard'
  })
  const [highContrast, setHighContrastState] = useState<boolean>(() => {
    return localStorage.getItem('egov_high_contrast') === 'true'
  })
  const [voice, setVoiceState] = useState<string>(() => {
    return localStorage.getItem('egov_voice') || 'default'
  })

  // Global Speech Controller State
  const [speechText, setSpeechText] = useState<string | null>(null)
  const [speechTitle, setSpeechTitle] = useState<string | null>(null)
  const [speechState, setSpeechState] = useState<'idle' | 'playing' | 'paused'>('idle')
  const [availableVoices, setAvailableVoices] = useState<SpeechSynthesisVoice[]>([])

  useEffect(() => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return
    const updateVoices = () => {
      setAvailableVoices(window.speechSynthesis.getVoices())
    }
    updateVoices()
    window.speechSynthesis.onvoiceschanged = updateVoices
    return () => {
      window.speechSynthesis.onvoiceschanged = null
    }
  }, [])

  // Sync seniorMode and highContrast classes to documentElement
  useEffect(() => {
    if (typeof document === 'undefined') return
    const root = document.documentElement
    if (seniorMode) {
      root.classList.add('senior-mode')
    } else {
      root.classList.remove('senior-mode')
    }
  }, [seniorMode])

  useEffect(() => {
    if (typeof document === 'undefined') return
    const root = document.documentElement
    if (highContrast) {
      root.classList.add('high-contrast')
    } else {
      root.classList.remove('high-contrast')
    }
  }, [highContrast])

  const toggleSeniorMode = useCallback(() => {
    setSeniorModeState((prev) => {
      const next = !prev
      localStorage.setItem('egov_senior_mode', String(next))
      if (next) {
        setFontScalingState('large')
        localStorage.setItem('egov_font_scaling', 'large')
      } else {
        setFontScalingState('standard')
        localStorage.setItem('egov_font_scaling', 'standard')
      }
      return next
    })
  }, [])

  const setFontScaling = useCallback((scale: 'standard' | 'large') => {
    setFontScalingState(scale)
    localStorage.setItem('egov_font_scaling', scale)
  }, [])

  const toggleHighContrast = useCallback(() => {
    setHighContrastState((prev) => {
      const next = !prev
      localStorage.setItem('egov_high_contrast', String(next))
      return next
    })
  }, [])

  const setLanguage = useCallback((lang: string) => {
    if (lang === 'en' || lang === 'hi' || lang === 'kn') {
      changeLanguage(lang)
    }
  }, [changeLanguage])

  const setVoice = useCallback((voiceName: string) => {
    setVoiceState(voiceName)
    localStorage.setItem('egov_voice', voiceName)
  }, [])

  const speak = useCallback((text: string, title?: string) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      console.warn('Speech synthesis not supported in this browser.')
      return
    }

    window.speechSynthesis.cancel()

    const cleanText = text.replace(/<[^>]*>/g, '').trim()
    if (!cleanText) return

    const utterance = new SpeechSynthesisUtterance(cleanText)

    // Select voice
    const voices = window.speechSynthesis.getVoices()
    let selectedVoice = voices.find((v) => v.name === voice)
    if (!selectedVoice) {
      // Support matching browser-native voices for en-IN, hi-IN, kn-IN
      const prefix = language === 'hi' ? 'hi' : language === 'kn' ? 'kn' : 'en'
      selectedVoice =
        voices.find((v) => v.lang.toLowerCase() === `${prefix}-in`) ||
        voices.find((v) => v.lang.toLowerCase().startsWith(prefix)) ||
        voices.find((v) => v.lang.toLowerCase() === 'en-in') ||
        voices.find((v) => v.lang.toLowerCase().startsWith('en'))
    }
    if (selectedVoice) {
      utterance.voice = selectedVoice
      utterance.lang = selectedVoice.lang
    } else {
      utterance.lang = language === 'hi' ? 'hi-IN' : language === 'kn' ? 'kn-IN' : 'en-IN'
    }

    utterance.onend = () => {
      setSpeechState('idle')
      setSpeechText(null)
      setSpeechTitle(null)
    }

    utterance.onerror = (e) => {
      console.error('Speech synthesis error', e)
      setSpeechState('idle')
      setSpeechText(null)
      setSpeechTitle(null)
    }

    setSpeechText(cleanText)
    setSpeechTitle(title || 'Reading aloud')
    setSpeechState('playing')
    window.speechSynthesis.speak(utterance)
  }, [voice, language])

  const pause = useCallback(() => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window && window.speechSynthesis.speaking) {
      window.speechSynthesis.pause()
      setSpeechState('paused')
    }
  }, [])

  const resume = useCallback(() => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window && window.speechSynthesis.paused) {
      window.speechSynthesis.resume()
      setSpeechState('playing')
    }
  }, [])

  const stop = useCallback(() => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel()
      setSpeechState('idle')
      setSpeechText(null)
      setSpeechTitle(null)
    }
  }, [])

  // Auto-stop speech synthesis when component unmounts
  useEffect(() => {
    return () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel()
      }
    }
  }, [])

  return (
    <AccessibilityContext.Provider
      value={{
        seniorMode,
        fontScaling,
        highContrast,
        language,
        voice,
        availableVoices,
        toggleSeniorMode,
        setFontScaling,
        toggleHighContrast,
        setLanguage,
        setVoice,
        speechText,
        speechTitle,
        speechState,
        speak,
        pause,
        resume,
        stop,
      }}
    >
      {children}
    </AccessibilityContext.Provider>
  )
}

export function useAccessibility() {
  const context = useContext(AccessibilityContext)
  if (!context) {
    throw new Error('useAccessibility must be used within an AccessibilityProvider')
  }
  return context
}
