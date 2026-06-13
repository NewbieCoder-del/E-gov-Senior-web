import { useState, useRef, useEffect, useMemo } from 'react'
import { MessageSquare, Send, Bot, User, Sparkles, Mic, MicOff, Volume2, AlertCircle } from 'lucide-react'
import { useProfile } from '../contexts/ProfileContext'
import { askCopilot } from '../lib/gemini'
import { SCHEMES } from '../data/schemes'
import { matchSchemes } from '../lib/schemesMatcher'
import { PENSIONS, matchPensions } from '../lib/pensionMatcher'
import { INSURANCE, matchInsurance } from '../lib/insuranceMatcher'
import { useAccessibility } from '../contexts/AccessibilityContext'
import { useProactive } from '../contexts/ProactiveContext'
import { useNavigate } from 'react-router-dom'
import { getSpeechRecognition, isSpeechRecognitionSupported } from '../lib/speech'
import { useLanguage } from '../contexts/LanguageContext'

interface Message {
  id: string
  role: 'user' | 'assistant'
  content: string
  time: string
}

function formatTime() {
  return new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })
}

/**
 * Builds a proactive opening greeting deterministically from pre-computed data.
 * NO Gemini call — uses existing ProactiveContext values only.
 */
function buildProactiveGreeting(
  schemeCount: number,
  healthScore: number,
  topAction: string | null,
  t: (key: string, params?: Record<string, string | number>) => string,
): string {
  if (schemeCount > 0 && topAction) {
    return t('assistant.proactiveGreeting', {
      schemeCount,
      healthScore,
      topAction,
    })
  }
  return t('assistant.proactiveGreetingSimple')
}

export default function AssistantPage() {
  const { profile } = useProfile()
  const { speak } = useAccessibility()
  const { t, language } = useLanguage()
  const navigate = useNavigate()

  // Phase 14E: Matched lists computed from profile (still needed for copilot context and greeting)
  // Documents already come from ProactiveContext — no duplicate fetch
  const matchedSchemes = useMemo(() => matchSchemes(profile, SCHEMES), [profile])
  const matchedPensions = useMemo(() => matchPensions(profile, PENSIONS), [profile])
  const matchedInsurances = useMemo(() => matchInsurance(profile, INSURANCE), [profile])

  // Phase 14E: consume ProactiveContext — eliminates all duplicate computations
  const {
    documents,
    nextActions,
    health,
    aiSummary,
  } = useProactive()

  // Build proactive greeting once (deterministic — no Gemini call)
  const topAction = nextActions.length > 0 ? nextActions[0].action : null

  const proactiveGreeting = useMemo(
    () => buildProactiveGreeting(matchedSchemes.length, health.score, topAction, t),
    // Recompute only if language changes, health data changes or scheme count changes
    [language, health.score, topAction, matchedSchemes.length, t]
  )

  const [messages, setMessages] = useState<Message[]>([
    {
      id: 'm0',
      role: 'assistant',
      content: proactiveGreeting,
      time: 'Now',
    }
  ])
  const [input, setInput] = useState('')
  const [isTyping, setIsTyping] = useState(false)

  // Proactive: watch for new AI document analysis from sessionStorage
  useEffect(() => {
    const raw = sessionStorage.getItem('egov_last_ai_analysis')
    if (!raw) return
    try {
      const info = JSON.parse(raw) as { docType: string; name: string | null; category: string; timestamp: number }
      // Only show if analysis was within the last 60 seconds
      if (Date.now() - info.timestamp < 60_000) {
        sessionStorage.removeItem('egov_last_ai_analysis')
        // Delay slightly so the greeting loads first
        setTimeout(() => {
          const docTypeLabel = info.docType ?? 'document'
          const nameSnippet = info.name ? ` for **${info.name}**` : ''
          const proactiveMsg: Message = {
            id: `m-proactive-${Date.now()}`,
            role: 'assistant',
            content: `🎉 I just analyzed your **${docTypeLabel}**${nameSnippet}! I've extracted your details and updated your profile suggestions. Based on this, your benefit match score may have improved — check the Dashboard for updated scheme and pension recommendations. Would you like to know which schemes you now qualify for?`,
            time: formatTime(),
          }
          setMessages(prev => [...prev, proactiveMsg])
        }, 800)
      }
    } catch { /* ignore */ }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Speech to Text State
  const [isListening, setIsListening] = useState(false)
  const [listeningError, setListeningError] = useState<string | null>(null)
  const [transcriptPreview, setTranscriptPreview] = useState('')
  const recognitionRef = useRef<any>(null)

  const endRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  // Sync opening greeting when language switches (rebuild deterministically)
  useEffect(() => {
    setMessages((prev) =>
      prev.map((msg) => {
        if (msg.id === 'm0') {
          return { ...msg, content: buildProactiveGreeting(matchedSchemes.length, health.score, topAction, t) }
        }
        return msg
      })
    )
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [language, health.score, topAction, matchedSchemes.length])

  const suggestions = [
    t('assistant.s1'),
    t('assistant.s2'),
    t('assistant.s3'),
    t('assistant.s4'),
  ]

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, isTyping])

  const startListening = () => {
    setListeningError(null)
    setTranscriptPreview('')

    if (!isSpeechRecognitionSupported()) {
      setListeningError(t('assistant.micNotSupported'))
      return
    }

    const SpeechRec = getSpeechRecognition()
    if (!SpeechRec) {
      setListeningError(t('assistant.micInitError'))
      return
    }

    SpeechRec.continuous = false
    SpeechRec.interimResults = true
    SpeechRec.lang = language === 'hi' ? 'hi-IN' : language === 'kn' ? 'kn-IN' : 'en-IN'

    SpeechRec.onstart = () => {
      setIsListening(true)
    }

    SpeechRec.onresult = (event: any) => {
      const currentResultIndex = event.resultIndex
      const transcript = event.results[currentResultIndex][0].transcript
      setTranscriptPreview(transcript)
    }

    SpeechRec.onerror = (event: any) => {
      console.error('Speech recognition error', event)
      setIsListening(false)
      if (event.error === 'not-allowed') {
        setListeningError(t('assistant.micDenied'))
      } else {
        setListeningError(t('assistant.micFailed', { error: event.error }))
      }
    }

    SpeechRec.onend = () => {
      setIsListening(false)
      setTranscriptPreview((prev) => {
        if (prev.trim()) {
          handleSpeechResult(prev)
        }
        return ''
      })
    }

    recognitionRef.current = SpeechRec
    SpeechRec.start()
  }

  const stopListening = () => {
    if (recognitionRef.current) {
      recognitionRef.current.stop()
    }
    setIsListening(false)
  }

  const handleSpeechResult = (text: string) => {
    const cleanText = text.toLowerCase().trim()

    // Voice shortcuts routing
    if (cleanText.includes('open profile') || cleanText.includes('go to profile')) {
      navigate('/profile')
      return
    }
    if (
      cleanText.includes('open documents') ||
      cleanText.includes('go to documents') ||
      cleanText.includes('open files') ||
      cleanText.includes('go to files')
    ) {
      navigate('/documents')
      return
    }
    if (cleanText.includes('open schemes') || cleanText.includes('go to schemes') || cleanText.includes('open finder')) {
      navigate('/schemes')
      return
    }
    if (cleanText.includes('open pension') || cleanText.includes('go to pension') || cleanText.includes('open analyzer')) {
      navigate('/pension')
      return
    }
    if (cleanText.includes('open insurance') || cleanText.includes('go to insurance') || cleanText.includes('open module')) {
      navigate('/insurance')
      return
    }
    if (
      cleanText.includes('open dashboard') ||
      cleanText.includes('go to dashboard') ||
      cleanText.includes('go home') ||
      cleanText.includes('open home')
    ) {
      navigate('/')
      return
    }

    // Set text and send
    handleSend(text)
  }

  const handleSend = async (text: string = input) => {
    const trimmed = text.trim()
    if (!trimmed) return

    const userMsg: Message = {
      id: `m${Date.now()}`,
      role: 'user',
      content: trimmed,
      time: formatTime(),
    }

    const newMessages = [...messages, userMsg]
    setMessages(newMessages)
    setInput('')
    setIsTyping(true)

    try {
      const history = newMessages
        .filter((m) => m.id !== 'm0')
        .slice(0, -1)
        .map((m) => ({
          role: m.role === 'assistant' ? 'model' as const : 'user' as const,
          content: m.content,
        }))

      // Phase 14E: pass proactive context — no extra Gemini call, injected into system prompt
      const context = {
        profile,
        documents: documents.map(d => ({ file_name: d.file_name, category: d.category })),
        matchedSchemes: matchedSchemes.map(m => ({ scheme: { name: m.scheme.name, shortName: m.scheme.shortName }, score: m.score })),
        matchedPensions: matchedPensions.map(m => ({ pension: { name: m.pension.name, shortName: m.pension.shortName }, score: m.score, isEligible: m.isEligible })),
        matchedInsurances: matchedInsurances.map(m => ({ insurance: { name: m.insurance.name, shortName: m.insurance.shortName }, score: m.score, isEligible: m.isEligible })),
        language,
        // Proactive intelligence (pre-computed, no extra Gemini call)
        proactiveSummary: aiSummary,
        nextActions: nextActions.map(a => a.action),
        healthScore: health.score,
      }

      const replyText = await askCopilot(trimmed, history, context)
      const isOfflineMessage = replyText.includes('offline') || replyText.includes('error occurred')
      const finalReply = isOfflineMessage ? getPlaceholderReply(trimmed, language, context) : replyText

      const reply: Message = {
        id: `m${Date.now() + 1}`,
        role: 'assistant',
        content: finalReply,
        time: formatTime(),
      }
      setMessages((prev) => [...prev, reply])

      // Auto read response aloud
      speak(finalReply, t('common.readAloud'))
    } catch (err) {
      const reply: Message = {
        id: `m${Date.now() + 1}`,
        role: 'assistant',
        content: getPlaceholderReply(trimmed, language, context),
        time: formatTime(),
      }
      setMessages((prev) => [...prev, reply])
      speak(reply.content, t('common.readAloud'))
    } finally {
      setIsTyping(false)
    }
  }

  // Cleanup speech recognition on unmount
  useEffect(() => {
    return () => {
      stopListening()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <div className="page assistant-page">
      {/* Info banner */}
      <div className="assistant-banner">
        <Sparkles size={18} aria-hidden="true" />
        <p>{t('assistant.banner')}</p>
      </div>

      {/* Chat window */}
      <div className="chat-window" role="log" aria-live="polite" aria-label="Chat messages">
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`chat-message chat-message--${msg.role}`}
          >
            <span
              className={`chat-message__avatar chat-message__avatar--${msg.role}`}
              aria-hidden="true"
            >
              {msg.role === 'assistant' ? <Bot size={16} /> : <User size={16} />}
            </span>

            <div className="chat-message__bubble">
              <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '0.5rem' }}>
                <p className="chat-message__content" style={{ margin: 0 }}>{msg.content}</p>
                {msg.role === 'assistant' && (
                  <button
                    type="button"
                    onClick={() => speak(msg.content, t('common.readAloud'))}
                    className="btn btn--sm btn--ghost message-speak-btn"
                    style={{ padding: '0.2rem', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#7C3AED', border: 'none', background: 'none', cursor: 'pointer' }}
                    title={t('common.readAloud')}
                    aria-label={t('common.readAloud')}
                  >
                    <Volume2 size={16} />
                  </button>
                )}
              </div>
              <p className="chat-message__time">{msg.time}</p>
            </div>
          </div>
        ))}

        {isTyping && (
          <div className="chat-message chat-message--assistant" aria-live="polite" aria-label={t('assistant.typing')}>
            <span className="chat-message__avatar chat-message__avatar--assistant" aria-hidden="true">
              <Bot size={16} />
            </span>
            <div className="chat-message__bubble chat-message__bubble--typing">
              <span className="typing-dot" />
              <span className="typing-dot" />
              <span className="typing-dot" />
            </div>
          </div>
        )}

        <div ref={endRef} />
      </div>

      {/* Transcript preview or error alerts */}
      {isListening && transcriptPreview && (
        <div className="transcript-preview" style={{ padding: '0.5rem 1rem', background: '#F1F5F9', borderLeft: '3px solid #7C3AED', fontSize: '0.85rem', color: '#475569', borderRadius: '4px', margin: '0.5rem 0' }}>
          <p style={{ margin: 0, fontWeight: 'bold', fontSize: '0.75rem', textTransform: 'uppercase', color: '#64748B' }}>{t('assistant.listening')}</p>
          <p style={{ margin: '0.2rem 0 0' }}>"{transcriptPreview}"</p>
        </div>
      )}

      {listeningError && (
        <div className="listening-error" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '0.5rem 1rem', background: '#FEF2F2', borderLeft: '3px solid #EF4444', fontSize: '0.85rem', color: '#B91C1C', borderRadius: '4px', margin: '0.5rem 0' }}>
          <AlertCircle size={14} />
          <p style={{ margin: 0 }}>{listeningError}</p>
        </div>
      )}

      {/* Suggestion chips */}
      <div className="suggestion-chips" role="group" aria-label="Quick questions">
        {suggestions.map((s) => (
          <button
            key={s}
            type="button"
            className="suggestion-chip"
            onClick={() => handleSend(s)}
            aria-label={`Ask: ${s}`}
          >
            {s}
          </button>
        ))}
      </div>

      {/* Input area */}
      <form
        className="chat-input-bar"
        onSubmit={(e) => { e.preventDefault(); handleSend() }}
        aria-label="Send a message"
        style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}
      >
        {/* Speak Toggle Button */}
        {isListening ? (
          <button
            type="button"
            onClick={stopListening}
            className="btn btn--danger mic-btn listening animate-pulse"
            style={{ borderRadius: '50%', minWidth: '46px', minHeight: '46px', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 0 }}
            aria-label="Stop Listening"
          >
            <MicOff size={18} />
          </button>
        ) : (
          <button
            type="button"
            onClick={startListening}
            className="btn btn--outline mic-btn"
            style={{ borderRadius: '50%', minWidth: '46px', minHeight: '46px', display: 'flex', alignItems: 'center', justifyContent: 'center', border: '1px solid var(--color-border)', padding: 0 }}
            aria-label={t('assistant.speakBtn')}
          >
            <Mic size={18} />
          </button>
        )}

        <div className="chat-input-field" style={{ flexGrow: 1 }}>
          <MessageSquare size={18} className="chat-input-field__icon" aria-hidden="true" />
          <input
            id="chat-input"
            ref={inputRef}
            type="text"
            placeholder={t('assistant.typePlaceholder')}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            className="chat-input-field__input"
            aria-label="Type your message"
            autoComplete="off"
          />
        </div>
        <button
          type="submit"
          className="btn btn--primary chat-send-btn"
          disabled={!input.trim()}
          aria-label={t('assistant.sendBtn')}
          id="chat-send"
          style={{ minWidth: '46px', minHeight: '46px', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 0 }}
        >
          <Send size={18} />
        </button>
      </form>
    </div>
  )
}

/**
 * Language-aware deterministic fallback reply when Gemini is offline.
 * NO Gemini call — pure deterministic logic using pre-computed context.
 */
function getPlaceholderReply(
  question: string,
  language: 'en' | 'hi' | 'kn' = 'en',
  context?: any
): string {
  const q = question.toLowerCase()
  const profile = context?.profile

  // Extract matched schemes lists if available
  const hasSchemes = context?.matchedSchemes && context.matchedSchemes.length > 0
  const topSchemes = hasSchemes
    ? context.matchedSchemes.slice(0, 3).map((m: any) => `${m.scheme.name} (${m.score}% match)`)
    : []
  const schemesList = topSchemes.join(', ')

  // Extract matched pensions lists
  const eligiblePensions = context?.matchedPensions
    ? context.matchedPensions.filter((m: any) => m.isEligible).map((m: any) => m.pension.name)
    : []
  const pensionsList = eligiblePensions.join(', ')

  // Extract matched insurances lists
  const eligibleInsurances = context?.matchedInsurances
    ? context.matchedInsurances.filter((m: any) => m.isEligible).map((m: any) => m.insurance.name)
    : []
  const insurancesList = eligibleInsurances.join(', ')

  // Missing documents and next actions
  const missingActions = context?.nextActions && context.nextActions.length > 0
    ? context.nextActions
    : []
  const nextActionText = missingActions.join('; ')

  if (language === 'hi') {
    if (q.includes('scheme') || q.includes('योजना') || q.includes('eligible') || q.includes('पात्र')) {
      if (!profile) return 'आपकी प्रोफ़ाइल अभी सेट नहीं है। कृपया पहले अपनी प्रोफ़ाइल सहेजें ताकि हम आपके लिए योजनाओं का मिलान कर सकें।'
      return hasSchemes
        ? `आपकी प्रोफ़ाइल के आधार पर, आप इन योजनाओं के लिए पात्र हैं: ${schemesList}। क्या आप इनमें से किसी के बारे में अधिक विवरण चाहते हैं?`
        : 'आपकी प्रोफ़ाइल के आधार पर हमें कोई मेल खाती योजना नहीं मिली। कृपया अधिक मिलान अनलॉक करने के लिए अपनी प्रोफ़ाइल में अधिक विवरण जोड़ें।'
    }
    if (q.includes('pension') || q.includes('पेंशन')) {
      if (!profile) return 'कृपया अपनी पेंशन पात्रता जांचने के लिए पहले प्रोफ़ाइल सेट करें।'
      return eligiblePensions.length > 0
        ? `आप इन पेंशन कार्यक्रमों के लिए पात्र हैं: ${pensionsList}। अधिक विवरण के लिए पेंशन विश्लेषक देखें।`
        : 'आप वर्तमान में किसी पेंशन कार्यक्रम के लिए पात्र नहीं हैं। पात्रता के लिए आयु 60+ या विकलांगता प्रमाण पत्र आवश्यक हो सकता है।'
    }
    if (q.includes('insurance') || q.includes('बीमा')) {
      if (!profile) return 'कृपया अपनी बीमा पात्रता जांचने के लिए पहले प्रोफ़ाइल सेट करें।'
      return eligibleInsurances.length > 0
        ? `आप इन बीमा योजनाओं के लिए पात्र हैं: ${insurancesList}।`
        : 'आप वर्तमान में किसी बीमा कार्यक्रम के लिए पात्र नहीं हैं।'
    }
    if (q.includes('document') || q.includes('दस्तावेज़') || q.includes('upload') || q.includes('अपलोड')) {
      const docsCount = context?.documents?.length || 0
      const actMsg = nextActionText ? `। अगला अनुशंसित कदम: ${nextActionText}` : '। आपके सभी महत्वपूर्ण दस्तावेज़ सत्यापित हैं।'
      return `आपने अपने नागरिक वॉल्ट में ${docsCount} दस्तावेज़ अपलोड किए हैं${actMsg}। दस्तावेज़ अनुभाग पर जाकर आप नए दस्तावेज़ अपलोड कर सकते हैं।`
    }
    if (q.includes('health') || q.includes('स्वास्थ्य') || q.includes('स्कोर')) {
      const scoreVal = context?.healthScore ?? 50
      return `आपकी प्रोफ़ाइल स्वास्थ्य स्कोर ${scoreVal}/100 है। ${context?.proactiveSummary || 'अपनी ताकत बढ़ाने के लिए लापता दस्तावेज़ों को अपलोड करें।'}`
    }
    return 'नमस्ते! कोपायलट सहायक वर्तमान में ऑफ़लाइन मोड में काम कर रहा है। आपकी प्रोफ़ाइल स्वास्थ्य और लाभ मिलान डैशबोर्ड पर पूरी तरह से काम कर रहे हैं। आप योजनाओं, पेंशन या दस्तावेज़ों के बारे में पूछ सकते हैं।'
  }

  if (language === 'kn') {
    if (q.includes('scheme') || q.includes('ಯೋಜನೆ') || q.includes('eligible') || q.includes('ಅರ್ಹ')) {
      if (!profile) return 'ನಿಮ್ಮ ಪ್ರೊಫೈಲ್ ಇನ್ನೂ ಹೊಂದಿಸಲಾಗಿಲ್ಲ. ಯೋಜನೆಗಳನ್ನು ಹೊಂದಿಸಲು ದಯವಿಟ್ಟು ಮೊದಲು ನಿಮ್ಮ ಪ್ರೊಫೈಲ್ ಅನ್ನು ಉಳಿಸಿ.'
      return hasSchemes
        ? `ನಿಮ್ಮ ಪ್ರೊಫೈಲ್ ಆಧರಿಸಿ, ನೀವು ಈ ಯೋಜನೆಗಳಿಗೆ ಅರ್ಹರಾಗಿದ್ದೀರಿ: ${schemesList}। ಇವುಗಳಲ್ಲಿ ಯಾವುದರ ಬಗ್ಗೆಯಾದರೂ ಹೆಚ್ಚಿನ ವಿವರಗಳು ಬೇಕೇ?`
        : 'ನಿಮ್ಮ ಪ್ರೊಫೈಲ್ ಆಧಾರದ ಮೇಲೆ ಯಾವುದೇ ಹೊಂದಾಣಿಕೆಯ ಯೋಜನೆ ಕಂಡುಬಂದಿಲ್ಲ. ಹೆಚ್ಚಿನ ಹೊಂದಾಣಿಕೆಗಳನ್ನು ಅನ್‌ಲಾಕ್ ಮಾಡಲು ಪ್ರೊಫೈಲ್‌ನಲ್ಲಿ ಹೆಚ್ಚಿನ ವಿವರ ಸೇರಿಸಿ.'
    }
    if (q.includes('pension') || q.includes('ಪಿಂಚಣಿ')) {
      if (!profile) return 'ನಿಮ್ಮ ಪಿಂಚಣಿ ಅರ್ಹತೆಯನ್ನು ಪರಿಶೀಲಿಸಲು ದಯವಿಟ್ಟು ಮೊದಲು ಪ್ರೊಫೈಲ್ ಅನ್ನು ಹೊಂದಿಸಿ.'
      return eligiblePensions.length > 0
        ? `ನೀವು ಈ ಪಿಂಚಣಿ ಯೋಜನೆಗಳಿಗೆ ಅರ್ಹರಾಗಿದ್ದೀರಿ: ${pensionsList}। ಹೆಚ್ಚಿನ ವಿವರಗಳಿಗಾಗಿ ಪಿಂಚಣಿ ವಿಶ್ಲೇಷಕ ಪುಟಕ್ಕೆ ಭೇಟಿ ನೀಡಿ.`
        : 'ನೀವು ಪ್ರಸ್ತುತ ಯಾವುದೇ ಪಿಂಚಣಿ ಯೋಜನೆಗೆ ಅರ್ಹರಾಗಿಲ್ಲ. ಅರ್ಹತೆಗಾಗಿ ವಯಸ್ಸು 60+ ಅಥವಾ ವಿಕಲಾಂಗ ಪ್ರಮಾಣಪತ್ರ ಬೇಕಾಗಬಹುದು.'
    }
    if (q.includes('insurance') || q.includes('ವಿಮೆ')) {
      if (!profile) return 'ನಿಮ್ಮ ವಿಮೆ ಅರ್ಹತೆಯನ್ನು ಪರಿಶೀಲಿಸಲು ದಯವಿಟ್ಟು ಮೊದಲು ಪ್ರೊಫೈಲ್ ಅನ್ನು ಹೊಂದಿಸಿ.'
      return eligibleInsurances.length > 0
        ? `ನೀವು ಈ ವಿಮಾ ಯೋಜನೆಗಳಿಗೆ ಅರ್ಹರಾಗಿದ್ದೀರಿ: ${insurancesList}।`
        : 'ನೀವು ಪ್ರಸ್ತುತ ಯಾವುದೇ ವಿಮಾ ಯೋಜನೆಗೆ ಅರ್ಹರಾಗಿಲ್ಲ.'
    }
    if (q.includes('document') || q.includes('ದಾಖಲೆ') || q.includes('upload') || q.includes('ಅಪ್ಲೋಡ್')) {
      const docsCount = context?.documents?.length || 0
      const actMsg = nextActionText ? `। ಮುಂದಿನ ಶಿಫಾರಸು ಕ್ರಮ: ${nextActionText}` : '। ನಿಮ್ಮ ಎಲ್ಲಾ ಪ್ರಮುಖ ದಾಖಲೆಗಳು ಪರಿಶೀಲಿಸಲ್ಪಟ್ಟಿವೆ.'
      return `ನಿಮ್ಮ ನಾಗರಿಕ ಖಜಾನೆಯಲ್ಲಿ ನೀವು ${docsCount} ದಾಖಲೆಗಳನ್ನು ಅಪ್‌ಲೋಡ್ ಮಾಡಿದ್ದೀರಿ${actMsg}। ಹೊಸ ದಾಖಲೆಯನ್ನು ಅಪ್‌ಲೋಡ್ ಮಾಡಲು ದಾಖಲೆಗಳ ವಿಭಾಗಕ್ಕೆ ಭೇಟಿ ನೀಡಿ.`
    }
    if (q.includes('health') || q.includes('ಆರೋಗ್ಯ') || q.includes('ಸ್ಕೋರ್')) {
      const scoreVal = context?.healthScore ?? 50
      return `ನಿಮ್ಮ ಪ್ರೊಫೈಲ್ ಆರೋಗ್ಯ ಸ್ಕೋರ್ ${scoreVal}/100 ಆಗಿದೆ. ${context?.proactiveSummary || 'ಆರೋಗ್ಯ ಸುಧಾರಿಸಲು ಕಾಣೆಯಾದ ದಾಖಲೆಗಳನ್ನು ಅಪ್‌ಲೋಡ್ ಮಾಡಿ.'}`
    }
    return 'ನಮಸ್ಕಾರ! ಸಹ-ಪೈಲಟ್ ಸಹಾಯಕವು ಪ್ರಸ್ತುತ ಆಫ್‌ಲೈನ್ ಮೋಡ್‌ನಲ್ಲಿದೆ. ನಿಮ್ಮ ಪ್ರೊಫೈಲ್ ಆರೋಗ್ಯ ಮತ್ತು ಅರ್ಹತಾ ಹೊಂದಾಣಿಕೆಗಳು ಡ್ಯಾಶ್‌ಬೋರ್ಡ್‌ನಲ್ಲಿ ಲಭ್ಯವಿವೆ. ನೀವು ಯೋಜನೆಗಳು, ಪಿಂಚಣಿ ಅಥವಾ ದಾಖಲೆಗಳ ಬಗ್ಗೆ ಕೇಳಬಹುದು.'
  }

  // English fallback (default)
  if (q.includes('scheme') || q.includes('eligible')) {
    if (!profile) return 'Your profile is not set up yet. Please set up your profile first so we can match you to government schemes.'
    return hasSchemes
      ? `Based on your profile, you match: ${schemesList}. Would you like details on any of these?`
      : 'We could not find any matching schemes for your profile. Try completing more fields in the Profile page to unlock recommendations.'
  }
  if (q.includes('pension')) {
    if (!profile) return 'Please set up your profile to analyze pension eligibility.'
    return eligiblePensions.length > 0
      ? `You qualify for the following pension programs: ${pensionsList}. See the Pension Analyzer page for details.`
      : 'You do not qualify for any pension programs currently. Eligibility typically requires age 60+ or disability status.'
  }
  if (q.includes('insurance')) {
    if (!profile) return 'Please set up your profile to analyze insurance eligibility.'
    return eligibleInsurances.length > 0
      ? `You qualify for the following insurance programs: ${insurancesList}. See the Insurance Finder page for details.`
      : 'You do not qualify for any insurance programs currently.'
  }
  if (q.includes('document') || q.includes('upload')) {
    const docsCount = context?.documents?.length || 0
    const actMsg = nextActionText ? `. Next recommended action: ${nextActionText}` : '. All key documents are uploaded and verified.'
    return `You have uploaded ${docsCount} documents to your Citizen Vault${actMsg}. You can upload more by going to the Documents page.`
  }
  if (q.includes('health') || q.includes('score')) {
    const scoreVal = context?.healthScore ?? 50
    return `Your profile health score is ${scoreVal}/100. ${context?.proactiveSummary || 'Complete outstanding actions to improve your score.'}`
  }
  if (q.includes('ayushman')) {
    return 'Ayushman Bharat PM-JAY offers free healthcare coverage up to ₹5 Lakh per year for eligible families. To apply, go to the Schemes page and click "Apply Now" next to Ayushman Bharat. You will need your Aadhaar and ration card.'
  }
  return 'Thank you. E-Gov Assistant is running in offline fallback mode. Your profile analysis and recommendations are fully active. Feel free to ask about schemes, pensions, or documents.'
}
