import React, { useEffect, useRef, useState } from 'react'
import { Brain, CheckCircle2, ExternalLink, KeyRound, Send, Sparkles, Trash2, X } from 'lucide-react'
import { BRAND_ASSETS } from '../config/brandAssets'
import { useTracky } from '../state/store'
import {
  askTraxiGemini,
  loadTraxiAiConfig,
  saveTraxiAiConfig,
  type TraxiAiConfig,
  type TraxiModelId,
} from '../utils/traxiAI'
import { buildTraxiGreeting, processTraxiInput } from '../utils/traxiBrain'
import { TraxiAvatar } from './BrandArt'

function renderFormattedText(text: string) {
  const parts = text.split(/(\*\*[^*]+\*\*|\*[^*]+\*)/g)
  return parts.map((part, i) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return (
        <strong key={i} className="font-bold text-white">
          {part.slice(2, -2)}
        </strong>
      )
    }
    if (part.startsWith('*') && part.endsWith('*')) {
      return (
        <em key={i} className="italic text-white/90">
          {part.slice(1, -1)}
        </em>
      )
    }
    return <React.Fragment key={i}>{part}</React.Fragment>
  })
}

export function TraxiDrawer({ onClose }: { onClose: () => void }) {
  const {
    state,
    addHabit,
    deleteHabit,
    archiveHabit,
    setHabitDayStatus,
    incrementHabitValue,
    addChallenge,
    rememberTraxiFact,
    forgetTraxiFact,
    addTraxiMessage,
    setTraxiInteractionId,
    clearTraxiMessages,
    showToast,
  } = useTracky()

  const [input, setInput] = useState('')
  const [thinking, setThinking] = useState(false)
  const [showMemory, setShowMemory] = useState(false)
  const [showAiSetup, setShowAiSetup] = useState(false)
  const [aiConfig, setAiConfig] = useState<TraxiAiConfig>(() => loadTraxiAiConfig())
  const [keyDraft, setKeyDraft] = useState(aiConfig.apiKey)
  const [modelDraft, setModelDraft] = useState<TraxiModelId>(aiConfig.model)
  const endRef = useRef<HTMLDivElement | null>(null)

  const liveAiActive = Boolean(aiConfig.apiKey.trim())

  useEffect(() => {
    if (state.traxi.messages.length === 0) {
      const greeting = buildTraxiGreeting(state)
      addTraxiMessage({
        role: 'assistant',
        text: greeting.text,
        suggestions: liveAiActive
          ? ['Hello! How are you doing?', 'Give me some advice for today', 'Tick off my next habit']
          : ['Hello! How are you doing?', 'Give me some advice', 'What did I miss today?'],
      })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' })
  }, [state.traxi.messages.length, thinking])

  const actions = {
    addHabit,
    deleteHabit,
    archiveHabit,
    setHabitDayStatus,
    incrementHabitValue,
    addChallenge,
    rememberTraxiFact,
    forgetTraxiFact,
  }

  const sendMessage = async (textOverride?: string) => {
    const text = (textOverride ?? input).trim()
    if (!text || thinking) return
    setInput('')

    addTraxiMessage({ role: 'user', text })

    // 1. REAL GEMINI AI MODE (ChatGPT-level conversation + live tool calling!)
    if (liveAiActive) {
      setThinking(true)
      try {
        const res = await askTraxiGemini(text, state, actions, aiConfig)
        if (res.interactionId) setTraxiInteractionId(res.interactionId)
        addTraxiMessage({
          role: 'assistant',
          text: res.text,
          actionSummary: res.actionSummary,
        })
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Unknown error'
        // Fall back gracefully so user still gets an answer
        const fallback = processTraxiInput(text, state, actions)
        addTraxiMessage({
          role: 'assistant',
          text: `*(Couldn't reach live Gemini AI: ${msg.slice(0, 120)} — answering locally instead)*\n\n${fallback.text}`,
          actionSummary: fallback.actionSummary,
          suggestions: fallback.suggestions,
        })
      } finally {
        setThinking(false)
      }
      return
    }

    // 2. Smart Local Mode (no API key entered yet)
    const reply = processTraxiInput(text, state, actions)
    window.setTimeout(() => {
      addTraxiMessage({
        role: 'assistant',
        text: reply.text,
        actionSummary: reply.actionSummary,
        suggestions: reply.suggestions,
      })
    }, 160)
  }

  const saveKeySettings = () => {
    const next: TraxiAiConfig = { apiKey: keyDraft.trim(), model: modelDraft }
    saveTraxiAiConfig(next)
    setAiConfig(next)
    setTraxiInteractionId(null)
    setShowAiSetup(false)
    showToast(next.apiKey ? `Traxi Live AI enabled (${next.model})!` : 'Switched to Local mode', 'success')
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-black/78 backdrop-blur-md flex items-end sm:items-center justify-center animate-fade-in"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[450px] h-[88dvh] sm:h-[82dvh] bg-[#0D0D12] border-t sm:border border-white/14 rounded-t-[32px] sm:rounded-[32px] flex flex-col overflow-hidden animate-sheet-up shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-4 py-3.5 border-b border-white/8 flex items-center justify-between bg-[#121218] shrink-0">
          <div className="flex items-center gap-3">
            <TraxiAvatar size={42} pulse />
            <div>
              <div className="text-[17px] font-extrabold text-white flex items-center gap-2">
                {BRAND_ASSETS.assistantName}
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wide ${
                    liveAiActive
                      ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/30'
                      : 'bg-amber-500/20 text-amber-300 border border-amber-400/30'
                  }`}
                >
                  {liveAiActive ? 'Live AI' : 'Offline'}
                </span>
              </div>
              <div className="text-[11px] text-white/50">
                {liveAiActive ? `${aiConfig.model} · Full Tracky access` : 'Tap key icon to connect Gemini AI'}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                setKeyDraft(aiConfig.apiKey)
                setModelDraft(aiConfig.model)
                setShowAiSetup((v) => !v)
                setShowMemory(false)
              }}
              title="Connect Gemini AI"
              className={`w-9 h-9 rounded-full flex items-center justify-center transition ${
                showAiSetup || liveAiActive ? 'bg-emerald-500/20 text-emerald-300' : 'bg-white/10 text-amber-300'
              }`}
            >
              <KeyRound className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => {
                setShowMemory((v) => !v)
                setShowAiSetup(false)
              }}
              title="Traxi's Memory"
              className={`w-9 h-9 rounded-full flex items-center justify-center transition ${
                showMemory ? 'bg-[#7682FF] text-white' : 'bg-white/8 text-white/75'
              }`}
            >
              <Brain className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={clearTraxiMessages}
              title="Clear chat"
              className="w-9 h-9 rounded-full bg-white/8 flex items-center justify-center text-white/65 hover:text-rose-400 transition"
            >
              <Trash2 className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Traxi"
              className="w-9 h-9 rounded-full bg-white/10 flex items-center justify-center text-white"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Connect Live AI Prompt Banner (shown subtly until key is set) */}
        {!liveAiActive && !showAiSetup && (
          <button
            type="button"
            onClick={() => setShowAiSetup(true)}
            className="mx-3 mt-3 rounded-[16px] bg-gradient-to-r from-[#1F2246] to-[#26193A] border border-[#7682FF]/40 px-3.5 py-2.5 flex items-center justify-between text-left active:scale-[0.99] transition shrink-0"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <Sparkles className="w-4.5 h-4.5 text-[#14CEE3] shrink-0" />
              <div className="min-w-0">
                <div className="text-xs font-bold text-white">Upgrade Traxi to Real AI (Free)</div>
                <div className="text-[11px] text-white/60 truncate">
                  Connect Gemini for natural ChatGPT-style chat &amp; advice
                </div>
              </div>
            </div>
            <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-white/12 text-white shrink-0">
              Setup
            </span>
          </button>
        )}

        {/* AI Setup Panel */}
        {showAiSetup && (
          <div className="px-4 py-3.5 bg-[#151520] border-b border-white/10 space-y-3 shrink-0 animate-fade-in">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-[#14CEE3]">
                Gemini AI Connection
              </span>
              <a
                href="https://aistudio.google.com/apikey"
                target="_blank"
                rel="noreferrer"
                className="text-[11px] font-semibold text-[#8E98FF] inline-flex items-center gap-1 hover:underline"
              >
                Get free key <ExternalLink className="w-3 h-3" />
              </a>
            </div>
            <input
              type="password"
              value={keyDraft}
              onChange={(e) => setKeyDraft(e.target.value)}
              placeholder="Paste your Gemini API key (AIza...)"
              className="w-full h-10 rounded-[12px] bg-[#22222E] border border-white/10 px-3 text-sm text-white placeholder:text-white/35 outline-none"
            />
            <div className="flex items-center gap-2">
              <select
                value={modelDraft}
                onChange={(e) => setModelDraft(e.target.value as TraxiModelId)}
                className="flex-1 h-10 rounded-[12px] bg-[#22222E] border border-white/10 px-3 text-xs font-bold text-white outline-none"
              >
                <option value="gemini-helium">gemini-helium (Smartest default)</option>
                <option value="gemini-3.5-flash-lite">gemini-3.5-flash-lite (Ultra fast)</option>
                <option value="gemini-3.1-flash-lite">gemini-3.1-flash-lite (Lightweight)</option>
              </select>
              <button
                type="button"
                onClick={saveKeySettings}
                className="h-10 px-4 rounded-[12px] text-xs font-bold text-white shrink-0"
                style={{ backgroundColor: 'var(--accent)' }}
              >
                Save
              </button>
            </div>
            <p className="text-[10.5px] leading-relaxed text-white/45">
              Saved only on this device for testing. When we deploy Tracky for everyone, we&apos;ll
              move this key behind a free Supabase Edge Function so users never paste a key.
            </p>
          </div>
        )}

        {/* Memory Panel */}
        {showMemory && (
          <div className="px-4 py-3 bg-[#151520] border-b border-white/10 space-y-2 shrink-0 animate-fade-in">
            <div className="text-[11px] font-bold uppercase tracking-wider text-[#14CEE3]">
              What {BRAND_ASSETS.assistantName} remembers about you
            </div>
            <div className="text-xs text-white/70 space-y-1">
              <div>
                • <strong>{state.onboarding.name || 'Friend'}</strong> ·{' '}
                {state.habits.filter((h) => !h.archived).length} active habits ·{' '}
                {state.contract.points.length} contract promises
              </div>
              {state.onboarding.goals.length > 0 && (
                <div>• Goals: {state.onboarding.goals.join(', ')}</div>
              )}
              {state.traxi.facts.length > 0 ? (
                <div className="pt-1 flex flex-wrap gap-1.5">
                  {state.traxi.facts.map((fact) => (
                    <span
                      key={fact}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/10 text-[11px] text-white/90"
                    >
                      {fact}
                      <button
                        type="button"
                        onClick={() => forgetTraxiFact(fact)}
                        className="text-white/45 hover:text-rose-400"
                      >
                        ×
                      </button>
                    </span>
                  ))}
                </div>
              ) : (
                <div className="text-white/40 pt-0.5">
                  Tell her &ldquo;Remember I gym at 6pm&rdquo; to save personal notes.
                </div>
              )}
            </div>
          </div>
        )}

        {/* Messages */}
        <div className="flex-1 overflow-y-auto px-4 py-4 space-y-3.5 no-scrollbar">
          {state.traxi.messages.map((msg) => {
            const isUser = msg.role === 'user'
            return (
              <div key={msg.id} className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}>
                <div className={`flex items-end gap-2 max-w-[88%] ${isUser ? 'flex-row-reverse' : ''}`}>
                  {!isUser && <TraxiAvatar size={28} />}
                  <div
                    className={`rounded-[20px] px-4 py-3 text-[14px] leading-relaxed whitespace-pre-line ${
                      isUser
                        ? 'text-white rounded-br-[6px]'
                        : 'bg-[#181820] border border-white/8 text-white/90 rounded-bl-[6px]'
                    }`}
                    style={isUser ? { backgroundColor: 'var(--accent)' } : undefined}
                  >
                    {renderFormattedText(msg.text)}
                  </div>
                </div>

                {msg.actionSummary && (
                  <div className="mt-1.5 ml-9 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/15 border border-emerald-400/30 text-[11px] font-bold text-emerald-300">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    {msg.actionSummary}
                  </div>
                )}

                {!isUser && msg.suggestions && msg.suggestions.length > 0 && (
                  <div className="mt-2 ml-9 flex flex-wrap gap-1.5 max-w-[85%]">
                    {msg.suggestions.map((s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => sendMessage(s)}
                        className="px-3 py-1.5 rounded-full bg-white/8 hover:bg-white/15 border border-white/10 text-[12px] font-semibold text-white/85 active:scale-95 transition"
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )
          })}

          {thinking && (
            <div className="flex items-end gap-2">
              <TraxiAvatar size={28} pulse />
              <div className="rounded-[20px] rounded-bl-[6px] bg-[#181820] border border-white/8 px-4 py-3 flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-[#7682FF] animate-bounce" />
                <span className="w-2 h-2 rounded-full bg-[#14CEE3] animate-bounce [animation-delay:120ms]" />
                <span className="w-2 h-2 rounded-full bg-[#E45EFF] animate-bounce [animation-delay:240ms]" />
              </div>
            </div>
          )}

          <div ref={endRef} />
        </div>

        {/* Input Bar */}
        <div className="p-3 pb-safe border-t border-white/8 bg-[#121218] shrink-0">
          <form
            onSubmit={(e) => {
              e.preventDefault()
              sendMessage()
            }}
            className="flex items-center gap-2"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={`Ask ${BRAND_ASSETS.assistantName} anything...`}
              className="flex-1 h-12 rounded-full bg-[#1C1C24] border border-white/10 px-4 text-[14.5px] text-white placeholder:text-white/38 outline-none"
            />
            <button
              type="submit"
              disabled={!input.trim() || thinking}
              aria-label="Send message"
              className="w-12 h-12 rounded-full flex items-center justify-center text-white disabled:opacity-35 active:scale-90 transition shrink-0"
              style={{ backgroundColor: 'var(--accent)' }}
            >
              <Send className="w-5 h-5" />
            </button>
          </form>
        </div>
      </div>
    </div>
  )
}
