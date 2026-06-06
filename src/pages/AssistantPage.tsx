import { useState, useRef, useEffect } from 'react'
import { MessageSquare, Send, Bot, User, Sparkles } from 'lucide-react'

interface Message {
  id: string
  role: 'user' | 'assistant'
  content: string
  time: string
}

const initialMessages: Message[] = [
  {
    id: 'm0',
    role: 'assistant',
    content:
      'Namaste! 🙏 I\'m your E-Gov Assistant. I can help you find government schemes, check document status, understand pension benefits, and more. How can I assist you today?',
    time: 'Now',
  },
]

const suggestions = [
  'What schemes am I eligible for?',
  'How do I check my pension status?',
  'What documents do I need to upload?',
  'How to apply for Ayushman Bharat?',
]

function formatTime() {
  return new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })
}

export default function AssistantPage() {
  const [messages, setMessages] = useState<Message[]>(initialMessages)
  const [input, setInput] = useState('')
  const [isTyping, setIsTyping] = useState(false)
  const endRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, isTyping])

  const handleSend = (text: string = input) => {
    const trimmed = text.trim()
    if (!trimmed) return

    const userMsg: Message = {
      id: `m${Date.now()}`,
      role: 'user',
      content: trimmed,
      time: formatTime(),
    }

    setMessages((prev) => [...prev, userMsg])
    setInput('')
    setIsTyping(true)

    // Simulate AI response (placeholder — real AI integration in next phase)
    setTimeout(() => {
      const reply: Message = {
        id: `m${Date.now() + 1}`,
        role: 'assistant',
        content: getPlaceholderReply(trimmed),
        time: formatTime(),
      }
      setMessages((prev) => [...prev, reply])
      setIsTyping(false)
    }, 1200)
  }

  return (
    <div className="page assistant-page">
      {/* Info banner */}
      <div className="assistant-banner">
        <Sparkles size={18} aria-hidden="true" />
        <p>AI-powered assistant — Gemini integration coming in the next phase.</p>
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
              <p className="chat-message__content">{msg.content}</p>
              <p className="chat-message__time">{msg.time}</p>
            </div>
          </div>
        ))}

        {isTyping && (
          <div className="chat-message chat-message--assistant" aria-live="polite" aria-label="Assistant is typing">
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
      >
        <div className="chat-input-field">
          <MessageSquare size={18} className="chat-input-field__icon" aria-hidden="true" />
          <input
            id="chat-input"
            ref={inputRef}
            type="text"
            placeholder="Ask me anything about government services…"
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
          aria-label="Send message"
          id="chat-send"
        >
          <Send size={18} />
        </button>
      </form>
    </div>
  )
}

function getPlaceholderReply(question: string): string {
  const q = question.toLowerCase()
  if (q.includes('scheme') || q.includes('eligible'))
    return 'Based on your profile, you may be eligible for PM-KISAN, Ayushman Bharat, and MGNREGA. Would you like details on any of these schemes?'
  if (q.includes('pension'))
    return 'Your pension under the NSAP Old Age Pension scheme is active. The monthly amount of ₹1,000 is credited on the 1st of each month to your registered bank account.'
  if (q.includes('document'))
    return 'To upload a document, go to the Documents section and click "Upload Document". Accepted formats are PDF, JPG, and PNG (max 5 MB each).'
  if (q.includes('ayushman'))
    return 'To apply for Ayushman Bharat PM-JAY, visit the Schemes page and click "Apply Now" next to Ayushman Bharat. You\'ll need your Aadhaar and ration card.'
  return 'Thank you for your question! I\'m currently in placeholder mode. The full AI integration with Gemini will be available in the next phase. Is there anything else I can help you with?'
}
