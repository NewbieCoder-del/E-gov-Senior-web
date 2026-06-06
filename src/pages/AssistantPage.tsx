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
      setListeningError('Speech recognition is not supported in this browser.')
      return
    }

    const SpeechRec = getSpeechRecognition()
    if (!SpeechRec) {
      setListeningError('Could not initialize Speech Recognition.')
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
        setListeningError('Microphone permission was denied.')
      } else {
        setListeningError(`Speech recognition failed: ${event.error}`)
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
      const finalReply = isOfflineMessage ? getPlaceholderReply(trimmed, language) : replyText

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
        content: getPlaceholderReply(trimmed, language),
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
 * NO Gemini call — pure deterministic logic.
 */
function getPlaceholderReply(question: string, language: 'en' | 'hi' | 'kn' = 'en'): string {
  const q = question.toLowerCase()

  if (language === 'hi') {
    if (q.includes('scheme') || q.includes('योजना') || q.includes('eligible') || q.includes('पात्र'))
      return 'आपकी प्रोफ़ाइल के आधार पर, आप PM-KISAN, Ayushman Bharat और MGNREGA के लिए पात्र हो सकते हैं। क्या आप इनमें से किसी के बारे में विस्तार जानना चाहते हैं?'
    if (q.includes('pension') || q.includes('पेंशन'))
      return 'NSAP वृद्धावस्था पेंशन योजना के तहत आपकी पेंशन सक्रिय है। मासिक ₹1,000 आपके पंजीकृत बैंक खाते में जमा होती है।'
    if (q.includes('document') || q.includes('दस्तावेज़'))
      return 'दस्तावेज़ अपलोड करने के लिए, दस्तावेज़ अनुभाग में जाएं और "दस्तावेज़ अपलोड करें" पर क्लिक करें।'
    return 'धन्यवाद! कृपया थोड़ी देर बाद पुनः प्रयास करें। आपकी प्रोफ़ाइल के आधार पर डैशबोर्ड पर अनुशंसाएं उपलब्ध हैं।'
  }

  if (language === 'kn') {
    if (q.includes('scheme') || q.includes('ಯೋಜನೆ') || q.includes('eligible') || q.includes('ಅರ್ಹ'))
      return 'ನಿಮ್ಮ ಪ್ರೊಫೈಲ್ ಆಧಾರದ ಮೇಲೆ, ನೀವು PM-KISAN, Ayushman Bharat ಮತ್ತು MGNREGA ಗೆ ಅರ್ಹರಾಗಿರಬಹುದು. ಇವುಗಳಲ್ಲಿ ಯಾವುದಾದರೂ ವಿವರ ಬೇಕೇ?'
    if (q.includes('pension') || q.includes('ಪಿಂಚಣಿ'))
      return 'NSAP ವೃದ್ಧಾಪ್ಯ ಪಿಂಚಣಿ ಯೋಜನೆಯಡಿ ನಿಮ್ಮ ಪಿಂಚಣಿ ಸಕ್ರಿಯವಾಗಿದೆ. ಮಾಸಿಕ ₹1,000 ನಿಮ್ಮ ನೋಂದಾಯಿತ ಬ್ಯಾಂಕ್ ಖಾತೆಗೆ ಜಮೆಯಾಗುತ್ತದೆ.'
    if (q.includes('document') || q.includes('ದಾಖಲೆ'))
      return 'ದಾಖಲೆ ಅಪ್‌ಲೋಡ್ ಮಾಡಲು, ದಾಖಲೆಗಳ ವಿಭಾಗಕ್ಕೆ ಹೋಗಿ ಮತ್ತು "ದಾಖಲೆ ಅಪ್‌ಲೋಡ್ ಮಾಡಿ" ಕ್ಲಿಕ್ ಮಾಡಿ.'
    return 'ಧನ್ಯವಾದ! ದಯವಿಟ್ಟು ಸ್ವಲ್ಪ ಸಮಯದ ನಂತರ ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ. ನಿಮ್ಮ ಡ್ಯಾಶ್‌ಬೋರ್ಡ್‌ನಲ್ಲಿ ಶಿಫಾರಸುಗಳು ಲಭ್ಯವಿವೆ.'
  }

  // English fallback (default)
  if (q.includes('scheme') || q.includes('eligible'))
    return 'Based on your profile, you may be eligible for PM-KISAN, Ayushman Bharat, and MGNREGA. Would you like details on any of these schemes?'
  if (q.includes('pension'))
    return 'Your pension under the NSAP Old Age Pension scheme is active. The monthly amount of ₹1,000 is credited on the 1st of each month to your registered bank account.'
  if (q.includes('document'))
    return 'To upload a document, go to the Documents section and click "Upload Document". Accepted formats are PDF, JPG, and PNG (max 5 MB each).'
  if (q.includes('ayushman'))
    return 'To apply for Ayushman Bharat PM-JAY, visit the Schemes page and click "Apply Now" next to Ayushman Bharat. You\'ll need your Aadhaar and ration card.'
  return 'Thank you for your question. I\'m currently offline. Please check your dashboard for personalized recommendations, or try again shortly.'
}
