import React, { createContext, useContext, useState, useEffect, useCallback } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from './AuthContext'
import { en } from '../translations/en'
import { hi } from '../translations/hi'
import { kn } from '../translations/kn'

type SupportedLanguage = 'en' | 'hi' | 'kn'

interface LanguageContextType {
  language: SupportedLanguage
  changeLanguage: (lang: SupportedLanguage) => Promise<void>
  t: (path: string, params?: Record<string, string | number>) => string
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined)

const dictionaries: Record<SupportedLanguage, any> = { en, hi, kn }

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth()
  
  const [language, setLanguageState] = useState<SupportedLanguage>(() => {
    const local = localStorage.getItem('egov_language')
    if (local === 'en' || local === 'hi' || local === 'kn') return local
    return 'en'
  })

  // Priority 1: Sync from User Profile Metadata once user session is available
  useEffect(() => {
    const metaLang = user?.preferredLanguage
    if (metaLang === 'en' || metaLang === 'hi' || metaLang === 'kn') {
      if (metaLang !== language) {
        setLanguageState(metaLang)
        localStorage.setItem('egov_language', metaLang)
      }
    }
  }, [user, language])

  const changeLanguage = useCallback(async (lang: SupportedLanguage) => {
    setLanguageState(lang)
    localStorage.setItem('egov_language', lang)

    // Sync to user profile metadata on Supabase Auth if authenticated
    try {
      const { data: { session } } = await supabase.auth.getSession()
      if (session?.user) {
        await supabase.auth.updateUser({
          data: { preferred_language: lang }
        })
      }
    } catch (err) {
      console.warn('Failed to sync language preference to profile', err)
    }
  }, [])

  const t = useCallback((path: string, params?: Record<string, string | number>): string => {
    const dict = dictionaries[language] || en
    let value = getNestedValue(dict, path)
    
    // Fallback to English translation if key is missing in Hindi/Kannada
    if (value === undefined && language !== 'en') {
      value = getNestedValue(en, path)
    }

    if (value === undefined) {
      if (params && 'defaultValue' in params) {
        return String(params.defaultValue)
      }
      return path
    }

    let text = String(value)
    if (params) {
      Object.entries(params).forEach(([key, val]) => {
        text = text.replace(new RegExp(`{${key}}`, 'g'), String(val))
      })
    }
    return text
  }, [language])

  return (
    <LanguageContext.Provider value={{ language, changeLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  )
}

function getNestedValue(obj: any, path: string): any {
  return path.split('.').reduce((acc, part) => {
    return acc && acc[part] !== undefined ? acc[part] : undefined
  }, obj)
}

export function useLanguage() {
  const context = useContext(LanguageContext)
  if (!context) {
    throw new Error('useLanguage must be used within a LanguageProvider')
  }
  return context
}
