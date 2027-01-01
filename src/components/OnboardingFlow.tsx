import React, { useMemo, useState } from 'react'
import {
  Bell,
  Check,
  ChevronLeft,
  Flame,
  Pencil,
  Play,
  Plus,
  Sparkles,
  Trash2,
} from 'lucide-react'
import { BRAND_ASSETS } from '../config/brandAssets'
import {
  CONTRACT_POINTS,
  CONTRACT_REMINDER_MESSAGE,
  CONTRACT_REMINDER_TIME,
  ONBOARDING_GOALS,
} from '../data/templates'
import { useTracky } from '../state/store'
import { requestNotificationPermission } from '../utils/notifications'
import { TrackyMascot, TraxiAvatar } from './BrandArt'
import { SignaturePad } from './SignaturePad'

const TOTAL_STEPS = 13

const PREVIEW_CARDS = [
  { name: 'Read a Book', sub: 'Every day, 13/20 pages', streak: 12, pct: 65, solid: '#7682FF', tint: 'rgba(26,28,60,0.9)', icon: '📖', mode: 'plus' },
  { name: 'Drink Water', sub: 'Every day, 1.2/2 litres', streak: 6, pct: 60, solid: '#1A9CFF', tint: 'rgba(10,36,64,0.9)', icon: '💧', mode: 'plus' },
  { name: 'Meditate', sub: 'Every day, 15 minutes', streak: 22, pct: 100, solid: '#D94DFF', tint: '#D94DFF', icon: '🧘', mode: 'plus-white' },
  { name: 'Take Vitamins', sub: 'Every day', streak: 30, pct: 100, solid: '#DFB617', tint: '#DFB617', icon: '💊', mode: 'check' },
  { name: 'Deep Work', sub: 'Every day, 45m/1h 30m', streak: 4, pct: 50, solid: '#14CEE3', tint: 'rgba(12,50,58,0.9)', icon: '🧠', mode: 'plus' },
]

export function OnboardingFlow() {
  const { completeOnboarding, showToast } = useTracky()
  const [step, setStep] = useState(0)

  const [mood, setMood] = useState('')
  const [name, setName] = useState('')
  const [sleepHours, setSleepHours] = useState('')
  const [wakeTime, setWakeTime] = useState('')
  const [energyType, setEnergyType] = useState('')
  const [routineFeeling, setRoutineFeeling] = useState('')
  const [goals, setGoals] = useState<string[]>([])

  // Editable, mandatory contract state
  const [contractPoints, setContractPoints] = useState<string[]>(CONTRACT_POINTS)
  const [checkedPoints, setCheckedPoints] = useState<boolean[]>(CONTRACT_POINTS.map(() => false))
  const [editingIndex, setEditingIndex] = useState<number | null>(null)
  const [editingDraft, setEditingDraft] = useState('')
  const [newPointDraft, setNewPointDraft] = useState('')
  const [signatureDataUrl, setSignatureDataUrl] = useState<string | null>(null)
  const [dailyReminderEnabled, setDailyReminderEnabled] = useState(true)
  const [requestingNotif, setRequestingNotif] = useState(false)

  const progressPct = Math.round(((step + 1) / TOTAL_STEPS) * 100)
  const displayName = name.trim() || 'Friend'
  const allPointsTicked =
    contractPoints.length > 0 && checkedPoints.length === contractPoints.length && checkedPoints.every(Boolean)
  const untickedCount = checkedPoints.filter((v) => !v).length

  const todayFormatted = useMemo(
    () =>
      new Date().toLocaleDateString(undefined, {
        month: 'long',
        day: 'numeric',
        year: 'numeric',
      }),
    [],
  )

  const goNext = () => setStep((s) => Math.min(TOTAL_STEPS - 1, s + 1))
  const goBack = () => setStep((s) => Math.max(0, s - 1))

  const toggleGoal = (g: string) => {
    setGoals((prev) => (prev.includes(g) ? prev.filter((x) => x !== g) : [...prev, g]))
  }

  const startEditPoint = (idx: number) => {
    setEditingIndex(idx)
    setEditingDraft(contractPoints[idx])
  }

  const saveEditPoint = () => {
    if (editingIndex === null) return
    const cleaned = editingDraft.trim()
    if (!cleaned) {
      showToast('Promise text cannot be empty', 'danger')
      return
    }
    setContractPoints((prev) => prev.map((p, i) => (i === editingIndex ? cleaned : p)))
    setEditingIndex(null)
    setEditingDraft('')
  }

  const removePoint = (idx: number) => {
    if (contractPoints.length <= 1) {
      showToast('Keep at least 1 promise in your contract', 'danger')
      return
    }
    setContractPoints((prev) => prev.filter((_, i) => i !== idx))
    setCheckedPoints((prev) => prev.filter((_, i) => i !== idx))
    if (editingIndex === idx) setEditingIndex(null)
  }

  const addPoint = () => {
    const cleaned = newPointDraft.trim()
    if (!cleaned) return
    setContractPoints((prev) => [...prev, cleaned])
    setCheckedPoints((prev) => [...prev, false]) // user must intentionally tick new promise
    setNewPointDraft('')
  }

  const handleEnableNotificationsAndFinish = async () => {
    if (!allPointsTicked) {
      showToast(`Please tick all ${contractPoints.length} promises first`, 'danger')
      return
    }
    if (!signatureDataUrl) {
      showToast('Please sign your contract below first', 'danger')
      return
    }
    setRequestingNotif(true)
    if (dailyReminderEnabled) {
      const perm = await requestNotificationPermission()
      if (perm === 'denied') {
        showToast('Notifications blocked — enable in iPhone Settings later', 'accent')
      }
    }
    setRequestingNotif(false)
    completeOnboarding(
      {
        name: displayName,
        mood,
        sleepHours,
        wakeTime,
        energyType,
        routineFeeling,
        goals,
      },
      {
        signatureDataUrl,
        dailyReminderEnabled,
        dailyReminderTime: CONTRACT_REMINDER_TIME,
        points: contractPoints,
      },
    )
  }

  return (
    <div className="min-h-full w-full bg-black text-white flex flex-col relative overflow-x-hidden">
      {/* Top Progress Bar */}
      <div className="pt-safe px-5 flex items-center gap-3 shrink-0 z-10">
        {step > 0 ? (
          <button
            type="button"
            onClick={goBack}
            aria-label="Back"
            className="w-10 h-10 rounded-full bg-[#1C1C21] border border-white/10 flex items-center justify-center text-white active:scale-95 transition shrink-0"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
        ) : (
          <div className="w-10 h-10 shrink-0" />
        )}
        <div className="flex-1 h-1.5 rounded-full bg-white/12 overflow-hidden">
          <div
            className="h-full rounded-full transition-all duration-500 ease-out"
            style={{ width: `${progressPct}%`, backgroundColor: 'var(--accent)' }}
          />
        </div>
        <span className="text-[11px] font-medium text-white/35 tabular-nums w-9 text-right">
          {step + 1}/{TOTAL_STEPS}
        </span>
      </div>

      {/* Main Step Area */}
      <div className="flex-1 flex flex-col justify-between px-5 pt-6 pb-safe overflow-y-auto no-scrollbar">
        {/* STEP 0: Warm Intro 1 — Gently become your best self */}
        {step === 0 && (
          <div className="flex-1 flex flex-col justify-between animate-fade-in">
            <div className="flex-1 flex flex-col items-center justify-center py-6">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-white/8 border border-white/10 px-3 py-1 mb-6">
                <Sparkles className="w-3.5 h-3.5" style={{ color: 'var(--accent)' }} />
                <span className="text-xs font-semibold tracking-wide text-white/85">
                  {BRAND_ASSETS.appName} · {BRAND_ASSETS.appTagline}
                </span>
              </div>
              <div className="w-64 h-64 rounded-full bg-gradient-to-b from-[#2A2C6B] via-[#1B1845] to-black border border-white/10 flex flex-col items-center justify-center relative overflow-hidden">
                <div className="absolute top-6 left-7 text-white/45 text-xl">✦</div>
                <div className="absolute top-12 right-8 text-[#14CEE3]/70 text-lg">✦</div>
                <div className="absolute bottom-10 left-10 text-[#E45EFF]/60 text-lg">●</div>
                <div className="absolute bottom-8 right-9 w-9 h-9 rounded-full border border-white/20" />
                <TrackyMascot mood="calm" size={146} />
              </div>
              <h1 className="mt-10 text-[32px] leading-[1.15] font-extrabold text-center tracking-tight">
                Gently become your best self
              </h1>
              <p className="mt-3 text-[15px] text-white/55 text-center max-w-[300px] leading-relaxed">
                Progress doesn&apos;t have to be extreme. Small, consistent steps lead to real change.
              </p>
            </div>
            <PrimaryButton onClick={goNext}>Continue</PrimaryButton>
          </div>
        )}

        {/* STEP 1: Intro 2 — Feel calmer and more in control */}
        {step === 1 && (
          <div className="flex-1 flex flex-col justify-between animate-fade-in">
            <div className="text-center mt-2">
              <h1 className="text-[32px] leading-[1.15] font-extrabold tracking-tight">
                Feel calmer and more in control
              </h1>
              <p className="mt-3 text-[15px] text-white/55 max-w-[300px] mx-auto leading-relaxed">
                Create simple routines that help you move through your day with clarity.
              </p>
            </div>

            <div className="my-6 space-y-2.5">
              {PREVIEW_CARDS.map((card, i) => (
                <div
                  key={card.name}
                  className="relative h-[68px] rounded-[20px] overflow-hidden border border-white/10 flex items-center justify-between px-4"
                  style={{ backgroundColor: card.tint, animationDelay: `${i * 70}ms` }}
                >
                  {card.pct < 100 && (
                    <div
                      className="absolute inset-y-0 left-0 rounded-r-[16px]"
                      style={{ width: `${card.pct}%`, backgroundColor: card.solid }}
                    />
                  )}
                  <div className="relative z-10 flex items-center gap-3">
                    <div className="flex flex-col items-start">
                      <span className="text-[10px] font-bold text-white/95 flex items-center gap-0.5 mb-0.5">
                        <Flame className="w-2.5 h-2.5 fill-white" /> {card.streak}
                      </span>
                      <span className="text-xl leading-none">{card.icon}</span>
                    </div>
                    <div>
                      <div className="text-[15px] font-bold text-white leading-tight">{card.name}</div>
                      <div className="text-xs font-medium text-white/85 mt-0.5">{card.sub}</div>
                    </div>
                  </div>
                  <div className="relative z-10">
                    {card.mode === 'check' ? (
                      <div className="w-11 h-11 rounded-full bg-white flex items-center justify-center shadow">
                        <Check className="w-5 h-5" style={{ color: card.solid }} strokeWidth={3} />
                      </div>
                    ) : card.mode === 'plus-white' ? (
                      <div className="w-11 h-11 rounded-full bg-white flex items-center justify-center shadow">
                        <Plus className="w-5 h-5" style={{ color: card.solid }} strokeWidth={3} />
                      </div>
                    ) : (
                      <div
                        className="w-11 h-11 rounded-full bg-black/35 flex items-center justify-center border-[3px]"
                        style={{ borderColor: card.solid }}
                      >
                        <Plus className="w-5 h-5 text-white" strokeWidth={2.6} />
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>

            <PrimaryButton onClick={goNext}>Continue</PrimaryButton>
          </div>
        )}

        {/* STEP 2: Intro 3 */}
        {step === 2 && (
          <div className="flex-1 flex flex-col justify-between animate-fade-in">
            <div className="flex-1 flex flex-col items-center justify-center py-8">
              <TrackyMascot mood="happy" size={156} />
              <h1
                className="mt-8 text-[31px] leading-[1.15] font-extrabold text-center tracking-tight"
                style={{ color: '#E45EFF' }}
              >
                A little better each day
              </h1>
              <p className="mt-3 text-[15px] text-white/60 text-center max-w-[290px] leading-relaxed">
                Let&apos;s build habits that help you feel even better.
              </p>
            </div>
            <PrimaryButton onClick={goNext}>Continue</PrimaryButton>
          </div>
        )}

        {/* STEP 3: NEW warm lead-in introducing Traxi before the first personal question */}
        {step === 3 && (
          <div className="flex-1 flex flex-col justify-between animate-fade-in">
            <div className="flex-1 flex flex-col items-center justify-center text-center py-6">
              <div className="relative mb-7">
                <TraxiAvatar size={116} pulse />
                <div className="absolute -bottom-2 -right-2 px-3 py-1 rounded-full bg-[#191923] border border-white/15 text-[11px] font-bold text-[#14CEE3]">
                  Your Assistant
                </div>
              </div>
              <h1 className="text-[31px] leading-[1.16] font-extrabold tracking-tight">
                Hi, I&apos;m{' '}
                <span style={{ color: '#14CEE3' }}>{BRAND_ASSETS.assistantName}</span>
              </h1>
              <p className="mt-3 text-[15.5px] text-white/60 max-w-[310px] leading-relaxed">
                I&apos;ll help you create habits, tick tasks off, remember your goals, and keep your whole Tracky journey organized.
              </p>

              <div className="mt-6 w-full rounded-[22px] bg-[#131318] border border-white/10 p-4 text-left space-y-2.5">
                {[
                  { emoji: '⚡', text: 'Ask me to tick off habits or log counts in seconds' },
                  { emoji: '🧠', text: 'I remember your whole routine, streaks, and notes' },
                  { emoji: '💛', text: 'No pressure, no judgment — let’s start gently' },
                ].map((item) => (
                  <div key={item.text} className="flex items-center gap-3 text-sm text-white/80 font-medium">
                    <span className="text-lg">{item.emoji}</span>
                    <span>{item.text}</span>
                  </div>
                ))}
              </div>
            </div>
            <PrimaryButton onClick={goNext}>Sounds good, let&apos;s begin</PrimaryButton>
          </div>
        )}

        {/* STEP 4: Softer first check-in question */}
        {step === 4 && (
          <div className="flex-1 flex flex-col justify-between animate-fade-in">
            <div className="mt-4 text-center">
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/6 border border-white/10 mb-4">
                <TraxiAvatar size={22} />
                <span className="text-xs font-semibold text-white/70">Quick 30-second check-in</span>
              </div>
              <h1 className="text-[30px] leading-[1.18] font-extrabold tracking-tight">
                Whenever you&apos;re ready — how&apos;s your day feeling so far?
              </h1>
              <p className="mt-3 text-[15px] text-white/50">
                Take a breath. There&apos;s no wrong answer here.
              </p>
            </div>

            <div className="my-auto space-y-3 py-8">
              {[
                { emoji: '🥰', label: 'Pretty great!' },
                { emoji: '😐', label: 'Steady / Okay' },
                { emoji: '😓', label: 'A bit heavy today' },
              ].map((opt) => (
                <OptionRow
                  key={opt.label}
                  emoji={opt.emoji}
                  label={opt.label}
                  selected={mood === opt.label}
                  onClick={() => {
                    setMood(opt.label)
                    setTimeout(goNext, 180)
                  }}
                />
              ))}
            </div>
            <button
              type="button"
              onClick={goNext}
              className="w-full py-3 text-sm font-semibold text-white/40 hover:text-white/70 transition"
            >
              Skip for now
            </button>
          </div>
        )}

        {/* STEP 5: Name */}
        {step === 5 && (
          <div className="flex-1 flex flex-col justify-between animate-fade-in">
            <div className="mt-4 text-center">
              <h1 className="text-[32px] leading-[1.15] font-extrabold tracking-tight">
                What should we call you?
              </h1>
              <p className="mt-3 text-[15px] text-white/50">
                {BRAND_ASSETS.assistantName} will use this to personalize your journey.
              </p>
            </div>

            <div className="my-auto py-8">
              <input
                type="text"
                maxLength={20}
                value={name}
                onChange={(e) => setName(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && name.trim() && goNext()}
                placeholder="Your name here"
                autoFocus
                className="w-full bg-transparent text-center text-[32px] font-bold text-white placeholder:text-white/18 outline-none caret-[#7682FF]"
              />
              <div className="mt-2 text-right pr-2 text-xs text-white/40 tabular-nums">
                {name.length}/20
              </div>
              <div className="mt-6">
                <PrimaryButton onClick={goNext} disabled={!name.trim()}>
                  Continue
                </PrimaryButton>
              </div>
            </div>
            <div className="h-6" />
          </div>
        )}

        {/* STEP 6: Personalized Welcome */}
        {step === 6 && (
          <div className="flex-1 flex flex-col justify-between animate-fade-in">
            <div className="flex-1 flex flex-col items-center justify-center relative py-6">
              <div className="absolute top-12 left-8 text-2xl opacity-80">🧠</div>
              <div className="absolute top-8 right-12 text-2xl opacity-85">🔥</div>
              <div className="absolute top-28 right-6 text-xl opacity-80">🌱</div>
              <div className="absolute bottom-24 left-8 text-xl opacity-75">✨</div>
              <div className="absolute bottom-28 right-10 text-2xl opacity-80">🧘</div>

              <TrackyMascot mood="love" size={146} />
              <h1 className="mt-8 text-[31px] leading-[1.15] font-extrabold text-center tracking-tight">
                Glad to have you here,
                <span className="block mt-1" style={{ color: '#E45EFF' }}>
                  {displayName} 👋
                </span>
              </h1>
              <p className="mt-3 text-[15px] text-white/55 text-center max-w-[310px] leading-relaxed">
                We&apos;ll create a plan that fits your lifestyle and helps you feel your best — step by step.
              </p>
            </div>
            <PrimaryButton onClick={goNext}>Continue</PrimaryButton>
          </div>
        )}

        {/* STEP 7: Sleep */}
        {step === 7 && (
          <div className="flex-1 flex flex-col justify-between animate-fade-in">
            <div className="mt-4 text-center">
              <h1 className="text-[31px] leading-[1.16] font-extrabold tracking-tight">
                How much sleep do you usually get?
              </h1>
            </div>
            <div className="my-auto space-y-3 py-6">
              {[
                { emoji: '🥱', label: 'Less than 7 hours' },
                { emoji: '😊', label: '7 to 8 hours' },
                { emoji: '😴', label: '8 to 9 hours' },
                { emoji: '😌', label: '9 to 10 hours' },
                { emoji: '🐼', label: 'More than 10 hours' },
              ].map((opt) => (
                <OptionRow
                  key={opt.label}
                  emoji={opt.emoji}
                  label={opt.label}
                  selected={sleepHours === opt.label}
                  onClick={() => {
                    setSleepHours(opt.label)
                    setTimeout(goNext, 180)
                  }}
                />
              ))}
            </div>
            <div className="h-6" />
          </div>
        )}

        {/* STEP 8: Getting out of bed */}
        {step === 8 && (
          <div className="flex-1 flex flex-col justify-between animate-fade-in">
            <div className="mt-4 text-center">
              <h1 className="text-[30px] leading-[1.16] font-extrabold tracking-tight">
                How long does it usually take you to get out of bed?
              </h1>
            </div>
            <div className="my-auto space-y-3 py-6">
              {[
                { emoji: '☕', label: 'I wake up and jump out of bed' },
                { emoji: '😅', label: 'I take up to 10 minutes' },
                { emoji: '🛏️', label: 'I take up to 30 minutes' },
                { emoji: '🐻', label: 'I take over 30 minutes' },
              ].map((opt) => (
                <OptionRow
                  key={opt.label}
                  emoji={opt.emoji}
                  label={opt.label}
                  selected={wakeTime === opt.label}
                  onClick={() => {
                    setWakeTime(opt.label)
                    setTimeout(goNext, 180)
                  }}
                />
              ))}
            </div>
            <div className="h-6" />
          </div>
        )}

        {/* STEP 9: Energy rhythm */}
        {step === 9 && (
          <div className="flex-1 flex flex-col justify-between animate-fade-in">
            <div className="mt-4 text-center">
              <h1 className="text-[30px] leading-[1.16] font-extrabold tracking-tight">
                When do you usually feel most energized?
              </h1>
            </div>
            <div className="my-auto space-y-3 py-6">
              {[
                { emoji: '☀️', label: "I'm a morning person" },
                { emoji: '🦉', label: "I'm a night owl" },
                { emoji: '🌗', label: 'It depends on the day' },
                { emoji: '🎢', label: 'I have ups and downs throughout the day' },
                { emoji: '😴', label: "I'm always low energy" },
              ].map((opt) => (
                <OptionRow
                  key={opt.label}
                  emoji={opt.emoji}
                  label={opt.label}
                  selected={energyType === opt.label}
                  onClick={() => {
                    setEnergyType(opt.label)
                    setTimeout(goNext, 180)
                  }}
                />
              ))}
            </div>
            <div className="h-6" />
          </div>
        )}

        {/* STEP 10: Current routine */}
        {step === 10 && (
          <div className="flex-1 flex flex-col justify-between animate-fade-in">
            <div className="mt-4 text-center">
              <h1 className="text-[30px] leading-[1.16] font-extrabold tracking-tight">
                How do you feel about your current routine?
              </h1>
            </div>
            <div className="my-auto space-y-3 py-6">
              {[
                { emoji: '🥰', label: 'I love it' },
                { emoji: '😐', label: "There's room for improvement" },
                { emoji: '😓', label: 'I want a change' },
              ].map((opt) => (
                <OptionRow
                  key={opt.label}
                  emoji={opt.emoji}
                  label={opt.label}
                  selected={routineFeeling === opt.label}
                  onClick={() => {
                    setRoutineFeeling(opt.label)
                    setTimeout(goNext, 180)
                  }}
                />
              ))}
            </div>
            <div className="h-6" />
          </div>
        )}

        {/* STEP 11: Biggest difference */}
        {step === 11 && (
          <div className="flex-1 flex flex-col justify-between animate-fade-in">
            <div className="mt-2 text-center">
              <h1 className="text-[29px] leading-[1.15] font-extrabold tracking-tight">
                What would make the biggest difference in your life today?
              </h1>
              <p className="mt-2 text-sm text-white/45">Pick as many as you like</p>
            </div>
            <div className="grid grid-cols-2 gap-3 my-5">
              {ONBOARDING_GOALS.map((g) => {
                const active = goals.includes(g)
                return (
                  <button
                    key={g}
                    type="button"
                    onClick={() => toggleGoal(g)}
                    className="min-h-[78px] rounded-[18px] px-3 py-3 text-[15px] font-semibold text-center flex items-center justify-center transition active:scale-95 border"
                    style={{
                      backgroundColor: active ? 'var(--accent)' : '#16161A',
                      borderColor: active ? 'var(--accent)' : 'rgba(255,255,255,0.08)',
                      color: '#FFFFFF',
                    }}
                  >
                    {g}
                  </button>
                )
              })}
            </div>
            <PrimaryButton onClick={goNext}>Continue</PrimaryButton>
          </div>
        )}

        {/* STEP 12: MANDATORY, FULLY EDITABLE Personal Contract */}
        {step === 12 && (
          <div className="flex-1 flex flex-col justify-between animate-fade-in">
            <div>
              <div className="flex flex-col items-center text-center">
                <TrackyMascot mood="promise" size={70} />
                <span className="mt-2 text-[11px] font-bold uppercase tracking-[0.16em] text-[#14CEE3]">
                  Personal Contract
                </span>
                <h1 className="mt-1 text-[27px] leading-[1.15] font-extrabold tracking-tight">
                  Make a promise to yourself
                </h1>
                <p className="mt-1.5 text-[13.5px] text-white/50 max-w-[320px]">
                  Edit, remove, or add your own promises. Tick every point to unlock signing.
                </p>
              </div>

              {/* Editable Contract Card */}
              <div className="mt-4 rounded-[24px] bg-[#121216] border border-white/12 p-4 space-y-2.5 shadow-2xl">
                <div className="flex items-center justify-between text-[11px] font-semibold text-white/40 pb-1.5 border-b border-white/8">
                  <span>TRACKY · {todayFormatted.toUpperCase()}</span>
                  <span className={allPointsTicked ? 'text-emerald-400' : 'text-amber-300/85'}>
                    {allPointsTicked
                      ? 'All ticked ✓'
                      : `${untickedCount} left to tick`}
                  </span>
                </div>

                <div className="space-y-2">
                  {contractPoints.map((point, idx) => {
                    const checked = Boolean(checkedPoints[idx])
                    const isEditing = editingIndex === idx
                    return (
                      <div
                        key={idx}
                        className="rounded-[14px] bg-white/[0.03] border border-white/6 px-2.5 py-2 flex items-center gap-2.5"
                      >
                        <button
                          type="button"
                          onClick={() =>
                            setCheckedPoints((prev) => prev.map((v, i) => (i === idx ? !v : v)))
                          }
                          aria-label={`Tick promise: ${point}`}
                          className="w-6 h-6 rounded-full flex items-center justify-center shrink-0 border transition active:scale-90"
                          style={{
                            backgroundColor: checked ? 'var(--accent)' : 'transparent',
                            borderColor: checked ? 'var(--accent)' : 'rgba(255,255,255,0.34)',
                          }}
                        >
                          {checked && <Check className="w-3.5 h-3.5 text-white" strokeWidth={3} />}
                        </button>

                        {isEditing ? (
                          <div className="flex-1 flex items-center gap-1.5">
                            <input
                              type="text"
                              value={editingDraft}
                              onChange={(e) => setEditingDraft(e.target.value)}
                              onKeyDown={(e) => e.key === 'Enter' && saveEditPoint()}
                              autoFocus
                              className="flex-1 bg-[#24242C] rounded-lg px-2.5 py-1.5 text-sm font-medium text-white outline-none"
                            />
                            <button
                              type="button"
                              onClick={saveEditPoint}
                              className="px-2.5 py-1.5 rounded-lg text-xs font-bold text-white"
                              style={{ backgroundColor: 'var(--accent)' }}
                            >
                              Save
                            </button>
                          </div>
                        ) : (
                          <>
                            <button
                              type="button"
                              onClick={() =>
                                setCheckedPoints((prev) =>
                                  prev.map((v, i) => (i === idx ? !v : v)),
                                )
                              }
                              className={`flex-1 text-left text-[14.5px] font-semibold leading-snug ${
                                checked ? 'text-white' : 'text-white/80'
                              }`}
                            >
                              {point}
                            </button>
                            <button
                              type="button"
                              onClick={() => startEditPoint(idx)}
                              aria-label="Edit promise"
                              className="p-1.5 rounded-lg text-white/35 hover:text-white hover:bg-white/10 transition"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => removePoint(idx)}
                              aria-label="Remove promise"
                              className="p-1.5 rounded-lg text-white/35 hover:text-rose-400 hover:bg-rose-500/10 transition"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </>
                        )}
                      </div>
                    )
                  })}
                </div>

                {/* Add custom point */}
                <div className="flex gap-2 pt-1">
                  <input
                    type="text"
                    value={newPointDraft}
                    onChange={(e) => setNewPointDraft(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && addPoint()}
                    placeholder="Add your own promise..."
                    className="flex-1 h-10 rounded-[12px] bg-[#1B1B22] border border-white/8 px-3 text-sm text-white placeholder:text-white/35 outline-none"
                  />
                  <button
                    type="button"
                    onClick={addPoint}
                    disabled={!newPointDraft.trim()}
                    className="h-10 px-3.5 rounded-[12px] bg-white/12 text-white text-xs font-bold flex items-center gap-1 disabled:opacity-35 active:scale-95 transition shrink-0"
                  >
                    <Plus className="w-4 h-4" /> Add
                  </button>
                </div>

                <div className="pt-2">
                  <SignaturePad
                    initialDataUrl={signatureDataUrl}
                    onChange={setSignatureDataUrl}
                    signerName={displayName}
                    height={138}
                  />
                </div>
              </div>

              {/* 7:00 AM Reminder Toggle */}
              <button
                type="button"
                onClick={() => setDailyReminderEnabled((v) => !v)}
                className="mt-3.5 w-full rounded-[18px] bg-[#141418] border border-white/10 px-4 py-3 flex items-center gap-3 text-left transition active:scale-[0.99]"
              >
                <div
                  className="w-10 h-10 rounded-full flex items-center justify-center shrink-0"
                  style={{ backgroundColor: 'var(--accent-soft)' }}
                >
                  <Bell className="w-5 h-5" style={{ color: 'var(--accent)' }} />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-bold text-white">Daily 7:00 AM Reminder</div>
                  <div className="text-xs text-white/50 truncate mt-0.5">
                    &ldquo;{CONTRACT_REMINDER_MESSAGE}&rdquo;
                  </div>
                </div>
                <div
                  className="w-12 h-7 rounded-full p-0.5 transition-colors shrink-0"
                  style={{
                    backgroundColor: dailyReminderEnabled ? 'var(--accent)' : 'rgba(255,255,255,0.16)',
                  }}
                >
                  <div
                    className={`w-6 h-6 rounded-full bg-white shadow transition-transform ${
                      dailyReminderEnabled ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </div>
              </button>
            </div>

            <div className="mt-4 space-y-1.5">
              {!allPointsTicked && (
                <div className="text-center text-xs font-semibold text-amber-300/85">
                  Tick all {contractPoints.length} promises above to unlock signing
                </div>
              )}
              <PrimaryButton
                onClick={handleEnableNotificationsAndFinish}
                disabled={!allPointsTicked || !signatureDataUrl || requestingNotif}
              >
                {requestingNotif ? (
                  'Setting up reminder...'
                ) : (
                  <span className="flex items-center justify-center gap-2">
                    <Play className="w-4 h-4 fill-current" /> Sign &amp; Start Tracky
                  </span>
                )}
              </PrimaryButton>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

function OptionRow({
  emoji,
  label,
  selected,
  onClick,
}: {
  emoji: string
  label: string
  selected: boolean
  onClick: () => void
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="w-full min-h-[64px] rounded-[20px] px-5 flex items-center gap-3.5 text-left transition active:scale-[0.98] border"
      style={{
        backgroundColor: selected ? 'var(--accent)' : '#16161A',
        borderColor: selected ? 'var(--accent)' : 'rgba(255,255,255,0.06)',
      }}
    >
      <span className="text-xl leading-none">{emoji}</span>
      <span className="text-[16px] font-semibold text-white">{label}</span>
    </button>
  )
}

function PrimaryButton({
  children,
  onClick,
  disabled = false,
}: {
  children: React.ReactNode
  onClick: () => void
  disabled?: boolean
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className="w-full h-14 rounded-full font-bold text-[17px] text-white transition active:scale-[0.98] disabled:opacity-38 disabled:cursor-not-allowed shadow-lg"
      style={{
        backgroundColor: 'var(--accent)',
        boxShadow: disabled ? 'none' : '0 10px 28px -6px var(--accent-glow)',
      }}
    >
      {children}
    </button>
  )
}
