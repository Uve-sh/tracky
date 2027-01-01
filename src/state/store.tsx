import React, { createContext, useContext, useEffect, useMemo, useState } from 'react'
import {
  ACCENT_PRESETS,
  CONTRACT_POINTS,
  CONTRACT_REMINDER_MESSAGE,
  CONTRACT_REMINDER_TIME,
  DEFAULT_GROUPS,
  GOAL_TO_HABIT_MAP,
} from '../data/templates'
import type {
  AppSettings,
  Challenge,
  ContractData,
  DayStatus,
  Habit,
  HabitDayEntry,
  HabitGroup,
  OnboardingProfile,
  TrackyState,
  TraxiMessage,
  VacationRange,
} from '../types/tracky'
import { isHabitScheduledOn, toDateKey } from '../utils/date'
import { syncNativeScheduledNotifications } from '../utils/nativeBridge'
import {
  getNotificationPermission,
  registerServiceWorker,
  shouldFireDailyReminder,
  showTrackyNotification,
} from '../utils/notifications'
import { playChime, triggerHaptic } from '../utils/sound'

const STORAGE_KEY = 'tracky_state_v1'

function createId(prefix = 'id'): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`
}

export function createStarterHabits(today = toDateKey()): Habit[] {
  return [
    {
      id: 'starter_wash_face',
      name: 'Wash Your Face',
      emoji: '🧴',
      kind: 'good',
      metric: 'check',
      color: 'teal',
      target: 1,
      step: 1,
      unit: 'time',
      scheduleDays: [0, 1, 2, 3, 4, 5, 6],
      groupId: 'morning',
      createdAt: today,
      order: 0,
    },
    {
      id: 'starter_stretch',
      name: 'Stretch',
      emoji: '🧘',
      kind: 'good',
      metric: 'timer',
      color: 'teal',
      target: 5,
      step: 1,
      unit: 'minutes',
      scheduleDays: [0, 1, 2, 3, 4, 5, 6],
      groupId: 'health',
      createdAt: today,
      order: 1,
    },
    {
      id: 'starter_get_out_of_bed',
      name: 'Get Out of Bed',
      emoji: '☀️',
      kind: 'good',
      metric: 'check',
      color: 'amber',
      target: 1,
      step: 1,
      unit: 'time',
      scheduleDays: [0, 1, 2, 3, 4, 5, 6],
      groupId: 'morning',
      createdAt: today,
      order: 2,
    },
  ]
}

export function getInitialState(): TrackyState {
  const today = toDateKey()
  return {
    onboarding: {
      completed: false,
      name: '',
      mood: '',
      sleepHours: '',
      wakeTime: '',
      energyType: '',
      routineFeeling: '',
      goals: [],
    },
    contract: {
      signed: false,
      signerName: '',
      signatureDataUrl: null,
      signedAt: null,
      points: CONTRACT_POINTS,
      dailyReminderEnabled: true,
      dailyReminderTime: CONTRACT_REMINDER_TIME,
      dailyReminderMessage: CONTRACT_REMINDER_MESSAGE,
      lastNotifiedDate: null,
    },
    habits: createStarterHabits(today),
    logs: {},
    challenges: [],
    groups: DEFAULT_GROUPS,
    vacations: [],
    settings: {
      accentId: 'periwinkle',
      soundsEnabled: true,
      soundVolume: 0.95,
      soundStyle: 'crisp_tick',
      hapticsEnabled: true,
      startOfWeek: 0,
      defaultSort: 'completed_last',
      progressView: false,
      hideCompleted: false,
      hideFailed: false,
      hideSkipped: false,
      lastSyncedAt: new Date().toISOString(),
      notificationsPermission: getNotificationPermission(),
    },
    traxi: {
      messages: [],
      facts: [],
      lastOpenedAt: null,
    },
  }
}

function loadState(): TrackyState {
  if (typeof window === 'undefined') return getInitialState()
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return getInitialState()
    const parsed = JSON.parse(raw) as Partial<TrackyState>
    const base = getInitialState()
    return {
      ...base,
      ...parsed,
      onboarding: { ...base.onboarding, ...(parsed.onboarding || {}) },
      contract: {
        ...base.contract,
        ...(parsed.contract || {}),
        points:
          Array.isArray(parsed.contract?.points) && parsed.contract.points.length > 0
            ? parsed.contract.points
            : CONTRACT_POINTS,
      },
      settings: {
        ...base.settings,
        ...(parsed.settings || {}),
        soundVolume: parsed.settings?.soundVolume ?? base.settings.soundVolume,
        soundStyle: parsed.settings?.soundStyle ?? base.settings.soundStyle,
        notificationsPermission: getNotificationPermission(),
      },
      traxi: {
        messages: Array.isArray(parsed.traxi?.messages) ? parsed.traxi.messages : [],
        facts: Array.isArray(parsed.traxi?.facts) ? parsed.traxi.facts : [],
        lastOpenedAt: parsed.traxi?.lastOpenedAt ?? null,
      },
      habits: Array.isArray(parsed.habits) ? parsed.habits : base.habits,
      logs: parsed.logs || {},
      challenges: Array.isArray(parsed.challenges) ? parsed.challenges : [],
      groups: Array.isArray(parsed.groups) && parsed.groups.length ? parsed.groups : DEFAULT_GROUPS,
      vacations: Array.isArray(parsed.vacations) ? parsed.vacations : [],
    }
  } catch {
    return getInitialState()
  }
}

interface TrackyContextValue {
  state: TrackyState
  activeToast: { id: string; text: string; tone?: 'accent' | 'success' | 'danger' } | null
  showToast: (text: string, tone?: 'accent' | 'success' | 'danger') => void
  completeOnboarding: (
    profile: Omit<OnboardingProfile, 'completed'>,
    contract: Pick<ContractData, 'signatureDataUrl' | 'dailyReminderEnabled' | 'dailyReminderTime' | 'points'>,
  ) => void
  updateContractSignature: (signatureDataUrl: string, signerName: string) => void
  updateContractPoints: (points: string[]) => void
  updateContractReminder: (enabled: boolean, time?: string, message?: string) => void
  markContractNotifiedToday: () => void
  resetOnboarding: () => void
  addTraxiMessage: (msg: Omit<TraxiMessage, 'id' | 'createdAt'>) => void
  setTraxiInteractionId: (id: string | null) => void
  clearTraxiMessages: () => void
  rememberTraxiFact: (fact: string) => void
  forgetTraxiFact: (fact: string) => void
  addHabit: (input: Omit<Habit, 'id' | 'createdAt' | 'order'>) => Habit
  updateHabit: (id: string, patch: Partial<Habit>) => void
  deleteHabit: (id: string) => void
  archiveHabit: (id: string, archived: boolean) => void
  reorderHabits: (orderedIds: string[]) => void
  toggleHabitComplete: (habitId: string, dateKey: string) => void
  incrementHabitValue: (habitId: string, dateKey: string, delta?: number) => void
  setHabitValue: (habitId: string, dateKey: string, value: number) => void
  setHabitDayStatus: (habitId: string, dateKey: string, status: DayStatus | null, note?: string) => void
  addChallenge: (input: Omit<Challenge, 'id'>) => void
  deleteChallenge: (id: string) => void
  addGroup: (input: Omit<HabitGroup, 'id'>) => void
  deleteGroup: (id: string) => void
  addVacation: (input: Omit<VacationRange, 'id'>) => void
  deleteVacation: (id: string) => void
  updateSettings: (patch: Partial<AppSettings>) => void
  updateProfileName: (name: string) => void
  activeAlarm: Habit | null
  triggerTestAlarm: (habit: Habit) => void
  dismissAlarm: () => void
  snoozeAlarm: () => void
  showAchievementModal: boolean
  openAchievementModal: () => void
  closeAchievementModal: () => void
  exportBackupJson: () => string
  importBackupJson: (json: string) => boolean
  clearAllData: () => void
}

const TrackyContext = createContext<TrackyContextValue | null>(null)

export function TrackyProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<TrackyState>(() => loadState())
  const [activeToast, setActiveToast] = useState<{
    id: string
    text: string
    tone?: 'accent' | 'success' | 'danger'
  } | null>(null)
  const [activeAlarm, setActiveAlarm] = useState<Habit | null>(null)
  const [showAchievementModal, setShowAchievementModal] = useState(false)
  const firedTaskRemindersRef = React.useRef<Set<string>>(new Set())
  const snoozedTimersRef = React.useRef<number[]>([])
  const celebratedDayRef = React.useRef<string | null>(null)

  const showToast = (text: string, tone: 'accent' | 'success' | 'danger' = 'accent') => {
    const id = createId('toast')
    setActiveToast({ id, text, tone })
    window.setTimeout(() => {
      setActiveToast((curr) => (curr?.id === id ? null : curr))
    }, 2800)
  }

  // Persist to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
    } catch {
      // Storage full fallback ignored
    }
  }, [state])

  // Apply chosen accent preset globally (always dark AMOLED)
  useEffect(() => {
    const preset = ACCENT_PRESETS.find((p) => p.id === state.settings.accentId) || ACCENT_PRESETS[0]
    document.documentElement.style.setProperty('--accent', preset.hex)
    document.documentElement.style.setProperty('--accent-soft', preset.soft)
    document.documentElement.style.setProperty('--accent-glow', preset.glow)
  }, [state.settings.accentId])

  // Register Service Worker on mount
  useEffect(() => {
    registerServiceWorker()
  }, [])

  // Sync true native iOS/Android repeating local notifications when running as .ipa/.apk
  useEffect(() => {
    syncNativeScheduledNotifications(state.contract, state.habits)
  }, [state.contract, state.habits])

  // Daily 7:00 AM Contract Reminder foreground scheduler
  useEffect(() => {
    if (!state.onboarding.completed || !state.contract.signed || !state.contract.dailyReminderEnabled) {
      return
    }

    const checkReminder = () => {
      const now = new Date()
      if (
        shouldFireDailyReminder(
          state.contract.dailyReminderTime,
          state.contract.lastNotifiedDate,
          now,
        )
      ) {
        const today = toDateKey(now)
        setState((prev) => ({
          ...prev,
          contract: { ...prev.contract, lastNotifiedDate: today },
        }))
        showTrackyNotification(
          'Tracky',
          state.contract.dailyReminderMessage || CONTRACT_REMINDER_MESSAGE,
          'tracky-contract-7am',
        )
        showToast(state.contract.dailyReminderMessage || CONTRACT_REMINDER_MESSAGE, 'accent')
        playChime(
          'complete',
          state.settings.soundsEnabled,
          state.settings.soundVolume,
          state.settings.soundStyle,
        )
      }
    }

    checkReminder()
    const timer = window.setInterval(checkReminder, 20000)
    return () => window.clearInterval(timer)
  }, [
    state.onboarding.completed,
    state.contract.signed,
    state.contract.dailyReminderEnabled,
    state.contract.dailyReminderTime,
    state.contract.dailyReminderMessage,
    state.contract.lastNotifiedDate,
    state.settings.soundsEnabled,
    state.settings.soundVolume,
    state.settings.soundStyle,
  ])

  // Per-task clock reminder & alarm scheduler (checks every 15s)
  useEffect(() => {
    if (!state.onboarding.completed) return
    const checkTaskReminders = () => {
      const now = new Date()
      const today = toDateKey(now)
      const hh = String(now.getHours()).padStart(2, '0')
      const mm = String(now.getMinutes()).padStart(2, '0')
      const currentClock = `${hh}:${mm}`

      for (const h of state.habits) {
        if (!isHabitScheduledOn(h, today)) continue
        if (!(h.reminderEnabled ?? Boolean(h.reminderTime)) || !h.reminderTime) continue
        if (state.logs[h.id]?.[today]?.status === 'completed') continue
        const fireKey = `${h.id}_${today}_${h.reminderTime}`
        if (firedTaskRemindersRef.current.has(fireKey)) continue

        if (h.reminderTime === currentClock) {
          firedTaskRemindersRef.current.add(fireKey)
          if (h.reminderAsAlarm) {
            setActiveAlarm(h)
            showTrackyNotification(`⏰ Alarm: ${h.name}`, `Time for ${h.emoji} ${h.name}`, `alarm-${h.id}`)
          } else {
            showTrackyNotification(`Tracky Reminder`, `${h.emoji} ${h.name}`, `rem-${h.id}`)
            showToast(`Reminder: ${h.emoji} ${h.name}`, 'accent')
            playChime('complete', state.settings.soundsEnabled, state.settings.soundVolume, state.settings.soundStyle)
          }
        }
      }
    }
    checkTaskReminders()
    const timer = window.setInterval(checkTaskReminders, 15000)
    return () => window.clearInterval(timer)
  }, [
    state.onboarding.completed,
    state.habits,
    state.logs,
    state.settings.soundsEnabled,
    state.settings.soundVolume,
    state.settings.soundStyle,
  ])

  // Auto-pop Achievement Share Modal when the user hits 100% of today's scheduled tasks!
  useEffect(() => {
    if (!state.onboarding.completed) return
    const today = toDateKey()
    const scheduled = state.habits.filter((h) => isHabitScheduledOn(h, today))
    if (!scheduled.length) return
    const allDone = scheduled.every((h) => state.logs[h.id]?.[today]?.status === 'completed')
    if (allDone && celebratedDayRef.current !== today) {
      celebratedDayRef.current = today
      const t = window.setTimeout(() => {
        setShowAchievementModal(true)
        playChime('celebrate', state.settings.soundsEnabled, state.settings.soundVolume, state.settings.soundStyle)
      }, 420)
      return () => window.clearTimeout(t)
    }
    if (!allDone && celebratedDayRef.current === today) {
      celebratedDayRef.current = null
    }
  }, [state.onboarding.completed, state.habits, state.logs, state.settings.soundsEnabled, state.settings.soundVolume, state.settings.soundStyle])

  // Cleanup snooze timers on unmount
  useEffect(() => {
    const timers = snoozedTimersRef.current
    return () => timers.forEach((id) => window.clearTimeout(id))
  }, [])

  const value = useMemo<TrackyContextValue>(
    () => ({
      state,
      activeToast,
      showToast,

      completeOnboarding: (profile, contract) => {
        const today = toDateKey()
        const starter = createStarterHabits(today)
        const existingNames = new Set(starter.map((h) => h.name.toLowerCase()))
        const extras: Habit[] = []

        // Add up to 2 relevant habits from user's goals
        for (const goal of profile.goals) {
          const tpl = GOAL_TO_HABIT_MAP[goal]
          if (tpl && tpl.name && !existingNames.has(tpl.name.toLowerCase()) && extras.length < 2) {
            existingNames.add(tpl.name.toLowerCase())
            extras.push({
              id: createId('habit'),
              name: tpl.name,
              emoji: tpl.emoji || '✨',
              kind: tpl.kind || 'good',
              metric: tpl.metric || 'check',
              color: tpl.color || 'indigo',
              target: tpl.target || 1,
              step: tpl.step || 1,
              unit: tpl.unit || 'time',
              scheduleDays: [0, 1, 2, 3, 4, 5, 6],
              groupId: tpl.kind === 'health' ? 'health' : 'mind',
              createdAt: today,
              order: starter.length + extras.length,
            })
          }
        }

        setState((prev) => ({
          ...prev,
          onboarding: { ...profile, completed: true },
          contract: {
            ...prev.contract,
            signed: true,
            signerName: profile.name.trim() || 'Me',
            signatureDataUrl: contract.signatureDataUrl,
            signedAt: new Date().toISOString(),
            points: contract.points?.length ? contract.points : CONTRACT_POINTS,
            dailyReminderEnabled: contract.dailyReminderEnabled,
            dailyReminderTime: contract.dailyReminderTime || CONTRACT_REMINDER_TIME,
            dailyReminderMessage: CONTRACT_REMINDER_MESSAGE,
          },
          habits: prev.onboarding.completed ? prev.habits : [...starter, ...extras],
          settings: {
            ...prev.settings,
            lastSyncedAt: new Date().toISOString(),
            notificationsPermission: getNotificationPermission(),
          },
        }))
        playChime(
          'celebrate',
          state.settings.soundsEnabled,
          state.settings.soundVolume,
          state.settings.soundStyle,
        )
        triggerHaptic('success', state.settings.hapticsEnabled)
        showToast('Contract signed. Welcome to Tracky!', 'success')
      },

      updateContractSignature: (signatureDataUrl, signerName) => {
        setState((prev) => ({
          ...prev,
          contract: {
            ...prev.contract,
            signed: true,
            signerName: signerName.trim() || prev.onboarding.name || 'Me',
            signatureDataUrl,
            signedAt: new Date().toISOString(),
          },
        }))
        playChime(
          'complete',
          state.settings.soundsEnabled,
          state.settings.soundVolume,
          state.settings.soundStyle,
        )
        showToast('Contract signature updated', 'success')
      },

      updateContractPoints: (points) => {
        const cleaned = points.map((p) => p.trim()).filter(Boolean)
        if (!cleaned.length) return
        setState((prev) => ({
          ...prev,
          contract: { ...prev.contract, points: cleaned },
        }))
        showToast('Contract points saved', 'success')
      },

      updateContractReminder: (enabled, time, message) => {
        setState((prev) => ({
          ...prev,
          contract: {
            ...prev.contract,
            dailyReminderEnabled: enabled,
            dailyReminderTime: time ?? prev.contract.dailyReminderTime,
            dailyReminderMessage: message ?? prev.contract.dailyReminderMessage,
          },
        }))
      },

      markContractNotifiedToday: () => {
        setState((prev) => ({
          ...prev,
          contract: { ...prev.contract, lastNotifiedDate: toDateKey() },
        }))
      },

      resetOnboarding: () => {
        setState((prev) => ({
          ...prev,
          onboarding: { ...prev.onboarding, completed: false },
        }))
      },

      addTraxiMessage: (msg) => {
        const full: TraxiMessage = {
          ...msg,
          id: createId('tx'),
          createdAt: new Date().toISOString(),
        }
        setState((prev) => ({
          ...prev,
          traxi: {
            ...prev.traxi,
            lastOpenedAt: new Date().toISOString(),
            messages: [...prev.traxi.messages.slice(-79), full],
          },
        }))
      },

      setTraxiInteractionId: (id) => {
        setState((prev) => ({
          ...prev,
          traxi: { ...prev.traxi, lastInteractionId: id },
        }))
      },

      clearTraxiMessages: () => {
        setState((prev) => ({
          ...prev,
          traxi: { ...prev.traxi, messages: [], lastInteractionId: null },
        }))
        showToast('Traxi chat cleared')
      },

      rememberTraxiFact: (fact) => {
        const cleaned = fact.trim()
        if (!cleaned) return
        setState((prev) => ({
          ...prev,
          traxi: {
            ...prev.traxi,
            facts: prev.traxi.facts.includes(cleaned)
              ? prev.traxi.facts
              : [...prev.traxi.facts.slice(-24), cleaned],
          },
        }))
      },

      forgetTraxiFact: (fact) => {
        setState((prev) => ({
          ...prev,
          traxi: {
            ...prev.traxi,
            facts: prev.traxi.facts.filter((f) => f !== fact),
          },
        }))
      },

      addHabit: (input) => {
        const habit: Habit = {
          ...input,
          id: createId('habit'),
          createdAt: toDateKey(),
          order: state.habits.length,
        }
        setState((prev) => ({
          ...prev,
          habits: [...prev.habits, habit],
          settings: { ...prev.settings, lastSyncedAt: new Date().toISOString() },
        }))
        playChime('tap', state.settings.soundsEnabled, state.settings.soundVolume, state.settings.soundStyle)
        showToast(`Added "${habit.name}"`, 'success')
        return habit
      },

      updateHabit: (id, patch) => {
        setState((prev) => ({
          ...prev,
          habits: prev.habits.map((h) => (h.id === id ? { ...h, ...patch } : h)),
          settings: { ...prev.settings, lastSyncedAt: new Date().toISOString() },
        }))
        showToast('Habit updated')
      },

      deleteHabit: (id) => {
        setState((prev) => {
          const nextLogs = { ...prev.logs }
          delete nextLogs[id]
          return {
            ...prev,
            habits: prev.habits.filter((h) => h.id !== id),
            logs: nextLogs,
            challenges: prev.challenges
              .map((c) => ({ ...c, habitIds: c.habitIds.filter((hid) => hid !== id) }))
              .filter((c) => c.habitIds.length > 0),
          }
        })
        showToast('Habit deleted', 'danger')
      },

      archiveHabit: (id, archived) => {
        setState((prev) => ({
          ...prev,
          habits: prev.habits.map((h) => (h.id === id ? { ...h, archived } : h)),
        }))
        showToast(archived ? 'Moved to Archive' : 'Habit restored')
      },

      reorderHabits: (orderedIds) => {
        setState((prev) => {
          const orderMap = new Map(orderedIds.map((id, idx) => [id, idx]))
          return {
            ...prev,
            habits: prev.habits.map((h) =>
              orderMap.has(h.id) ? { ...h, order: orderMap.get(h.id)! } : h,
            ),
          }
        })
      },

      toggleHabitComplete: (habitId, dateKey) => {
        const habit = state.habits.find((h) => h.id === habitId)
        if (!habit) return
        const existing = state.logs[habitId]?.[dateKey]
        const markingComplete = existing?.status !== 'completed'

        setState((prev) => {
          const habitLog = { ...(prev.logs[habitId] || {}) }
          if (markingComplete) {
            habitLog[dateKey] = {
              status: 'completed',
              value: habit.target,
              note: existing?.note,
              updatedAt: new Date().toISOString(),
            }
          } else {
            delete habitLog[dateKey]
          }
          return {
            ...prev,
            logs: { ...prev.logs, [habitId]: habitLog },
            settings: { ...prev.settings, lastSyncedAt: new Date().toISOString() },
          }
        })

        if (markingComplete) {
          playChime('complete', state.settings.soundsEnabled, state.settings.soundVolume, state.settings.soundStyle)
          triggerHaptic('success', state.settings.hapticsEnabled)
        } else {
          playChime('tap', state.settings.soundsEnabled, state.settings.soundVolume, state.settings.soundStyle)
          triggerHaptic('light', state.settings.hapticsEnabled)
        }
      },

      incrementHabitValue: (habitId, dateKey, delta) => {
        const habit = state.habits.find((h) => h.id === habitId)
        if (!habit) return
        const step = delta ?? habit.step
        const existing = state.logs[habitId]?.[dateKey]
        const current = existing?.value ?? 0
        const nextVal = Math.max(0, Math.round((current + step) * 100) / 100)
        const completed = nextVal >= habit.target

        setState((prev) => {
          const habitLog = { ...(prev.logs[habitId] || {}) }
          if (nextVal <= 0) {
            delete habitLog[dateKey]
          } else {
            habitLog[dateKey] = {
              status: completed ? 'completed' : 'partial',
              value: nextVal,
              note: existing?.note,
              updatedAt: new Date().toISOString(),
            }
          }
          return {
            ...prev,
            logs: { ...prev.logs, [habitId]: habitLog },
            settings: { ...prev.settings, lastSyncedAt: new Date().toISOString() },
          }
        })

        if (completed && existing?.status !== 'completed') {
          playChime('complete', state.settings.soundsEnabled, state.settings.soundVolume, state.settings.soundStyle)
          triggerHaptic('success', state.settings.hapticsEnabled)
        } else {
          playChime('tap', state.settings.soundsEnabled, state.settings.soundVolume, state.settings.soundStyle)
          triggerHaptic('light', state.settings.hapticsEnabled)
        }
      },

      setHabitValue: (habitId, dateKey, value) => {
        const habit = state.habits.find((h) => h.id === habitId)
        if (!habit) return
        const clamped = Math.max(0, Math.round(value * 100) / 100)
        const completed = clamped >= habit.target
        const existing = state.logs[habitId]?.[dateKey]

        setState((prev) => {
          const habitLog = { ...(prev.logs[habitId] || {}) }
          if (clamped <= 0) {
            delete habitLog[dateKey]
          } else {
            habitLog[dateKey] = {
              status: completed ? 'completed' : 'partial',
              value: clamped,
              note: existing?.note,
              updatedAt: new Date().toISOString(),
            }
          }
          return {
            ...prev,
            logs: { ...prev.logs, [habitId]: habitLog },
            settings: { ...prev.settings, lastSyncedAt: new Date().toISOString() },
          }
        })

        if (completed && existing?.status !== 'completed') {
          playChime('complete', state.settings.soundsEnabled, state.settings.soundVolume, state.settings.soundStyle)
          triggerHaptic('success', state.settings.hapticsEnabled)
        }
      },

      setHabitDayStatus: (habitId, dateKey, status, note) => {
        const habit = state.habits.find((h) => h.id === habitId)
        if (!habit) return
        setState((prev) => {
          const habitLog = { ...(prev.logs[habitId] || {}) }
          if (!status) {
            delete habitLog[dateKey]
          } else {
            const entry: HabitDayEntry = {
              status,
              value: status === 'completed' ? habit.target : habitLog[dateKey]?.value || 0,
              note: note !== undefined ? note : habitLog[dateKey]?.note,
              updatedAt: new Date().toISOString(),
            }
            habitLog[dateKey] = entry
          }
          return {
            ...prev,
            logs: { ...prev.logs, [habitId]: habitLog },
            settings: { ...prev.settings, lastSyncedAt: new Date().toISOString() },
          }
        })
        playChime(status === 'completed' ? 'complete' : 'tap', state.settings.soundsEnabled, state.settings.soundVolume, state.settings.soundStyle)
      },

      addChallenge: (input) => {
        const challenge: Challenge = { ...input, id: createId('chal') }
        setState((prev) => ({
          ...prev,
          challenges: [challenge, ...prev.challenges],
        }))
        playChime('celebrate', state.settings.soundsEnabled, state.settings.soundVolume, state.settings.soundStyle)
        showToast(`Challenge "${challenge.title}" started!`, 'success')
      },

      deleteChallenge: (id) => {
        setState((prev) => ({
          ...prev,
          challenges: prev.challenges.filter((c) => c.id !== id),
        }))
        showToast('Challenge removed')
      },

      addGroup: (input) => {
        setState((prev) => ({
          ...prev,
          groups: [...prev.groups, { ...input, id: createId('grp') }],
        }))
        showToast('Group created', 'success')
      },

      deleteGroup: (id) => {
        setState((prev) => ({
          ...prev,
          groups: prev.groups.filter((g) => g.id !== id),
          habits: prev.habits.map((h) => (h.groupId === id ? { ...h, groupId: undefined } : h)),
        }))
        showToast('Group deleted')
      },

      addVacation: (input) => {
        setState((prev) => ({
          ...prev,
          vacations: [...prev.vacations, { ...input, id: createId('vac') }],
        }))
        showToast('Vacation added — streaks protected!', 'success')
      },

      deleteVacation: (id) => {
        setState((prev) => ({
          ...prev,
          vacations: prev.vacations.filter((v) => v.id !== id),
        }))
        showToast('Vacation removed')
      },

      updateSettings: (patch) => {
        setState((prev) => ({
          ...prev,
          settings: { ...prev.settings, ...patch },
        }))
      },

      updateProfileName: (name) => {
        setState((prev) => ({
          ...prev,
          onboarding: { ...prev.onboarding, name },
          contract: { ...prev.contract, signerName: name || prev.contract.signerName },
        }))
      },

      triggerTestAlarm: (habit) => {
        setActiveAlarm(habit)
      },

      dismissAlarm: () => {
        setActiveAlarm(null)
      },

      snoozeAlarm: () => {
        const habit = activeAlarm
        setActiveAlarm(null)
        if (!habit) return
        showToast(`Snoozed "${habit.name}" for 5 minutes`, 'accent')
        const tid = window.setTimeout(() => {
          setActiveAlarm(habit)
        }, 5 * 60 * 1000)
        snoozedTimersRef.current.push(tid)
      },

      activeAlarm,
      showAchievementModal,
      openAchievementModal: () => setShowAchievementModal(true),
      closeAchievementModal: () => setShowAchievementModal(false),

      exportBackupJson: () => JSON.stringify(state, null, 2),

      importBackupJson: (json) => {
        try {
          const parsed = JSON.parse(json) as TrackyState
          if (!parsed || !Array.isArray(parsed.habits)) return false
          const base = getInitialState()
          setState({
            ...base,
            ...parsed,
            onboarding: { ...base.onboarding, ...(parsed.onboarding || {}) },
            contract: { ...base.contract, ...(parsed.contract || {}) },
            settings: { ...base.settings, ...(parsed.settings || {}) },
          })
          showToast('Backup restored!', 'success')
          return true
        } catch {
          showToast('Invalid backup file', 'danger')
          return false
        }
      },

      clearAllData: () => {
        localStorage.removeItem(STORAGE_KEY)
        setState(getInitialState())
      },
    }),
    [state, activeToast, activeAlarm, showAchievementModal],
  )

  return <TrackyContext.Provider value={value}>{children}</TrackyContext.Provider>
}

export function useTracky() {
  const ctx = useContext(TrackyContext)
  if (!ctx) throw new Error('useTracky must be used inside TrackyProvider')
  return ctx
}
