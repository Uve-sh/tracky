export type HabitKind = 'good' | 'health' | 'bad' | 'todo'
export type HabitMetric = 'check' | 'count' | 'timer'
export type DayStatus = 'completed' | 'partial' | 'skipped' | 'failed'
export type SortOption = 'completed_last' | 'priority' | 'manual' | 'name' | 'streak' | 'color'
export type HabitPriority = 'none' | 'low' | 'medium' | 'high'
export type AppTab = 'habits' | 'statistics' | 'goals' | 'settings'
export type StatsRange = '7' | '28' | '90' | 'all'

export type HabitColorId =
  | 'teal'
  | 'amber'
  | 'cyan'
  | 'indigo'
  | 'magenta'
  | 'gold'
  | 'emerald'
  | 'coral'
  | 'blue'
  | 'rose'

export interface HabitColorTheme {
  id: HabitColorId
  label: string
  solid: string
  bgTint: string
  borderTint: string
  ringTrack: string
  textOnSolid: string
}

export interface Habit {
  id: string
  name: string
  emoji: string
  kind: HabitKind
  metric: HabitMetric
  color: HabitColorId
  target: number
  step: number
  unit: string
  scheduleDays: number[] // 0=Sun .. 6=Sat
  scheduleLabel?: string
  groupId?: string
  reminderEnabled?: boolean
  reminderTime?: string // HH:MM (24h clock)
  reminderAsAlarm?: boolean
  priority?: HabitPriority
  notes?: string
  archived?: boolean
  createdAt: string // YYYY-MM-DD
  dueDate?: string // For one-time to-do items
  order: number
}

export interface HabitDayEntry {
  status: DayStatus
  value: number
  note?: string
  updatedAt: string
}

// Record<habitId, Record<dateKey (YYYY-MM-DD), HabitDayEntry>>
export type HabitLogs = Record<string, Record<string, HabitDayEntry>>

export interface Challenge {
  id: string
  title: string
  emoji: string
  habitIds: string[]
  durationDays: number
  startDate: string // YYYY-MM-DD
  color: HabitColorId
  completedAt?: string
}

export interface HabitGroup {
  id: string
  name: string
  emoji: string
  color: HabitColorId
}

export interface VacationRange {
  id: string
  label: string
  startDate: string // YYYY-MM-DD
  endDate: string // YYYY-MM-DD
}

export interface ContractData {
  signed: boolean
  signerName: string
  signatureDataUrl: string | null
  signedAt: string | null // ISO timestamp
  points: string[]
  dailyReminderEnabled: boolean
  dailyReminderTime: string // '07:00'
  dailyReminderMessage: string
  lastNotifiedDate: string | null // YYYY-MM-DD
}

export interface OnboardingProfile {
  completed: boolean
  name: string
  mood: string
  sleepHours: string
  wakeTime: string
  energyType: string
  routineFeeling: string
  goals: string[]
}

export interface AccentPreset {
  id: string
  label: string
  hex: string
  soft: string
  glow: string
}

export interface AppSettings {
  accentId: string
  soundsEnabled: boolean
  soundVolume: number // 0.3 .. 1.0
  soundStyle: 'crisp_tick' | 'loud_chime'
  hapticsEnabled: boolean
  startOfWeek: 0 | 1 // 0=Sun, 1=Mon
  defaultSort: SortOption
  progressView: boolean
  hideCompleted: boolean
  hideFailed: boolean
  hideSkipped: boolean
  lastSyncedAt: string | null
  notificationsPermission: NotificationPermission | 'unsupported'
}

export interface TraxiMessage {
  id: string
  role: 'user' | 'assistant'
  text: string
  createdAt: string
  actionSummary?: string
  suggestions?: string[]
}

export interface TraxiMemory {
  messages: TraxiMessage[]
  facts: string[] // Custom facts the user asks Traxi to remember
  lastOpenedAt: string | null
  lastInteractionId?: string | null
}

export interface TrackyState {
  onboarding: OnboardingProfile
  contract: ContractData
  habits: Habit[]
  logs: HabitLogs
  challenges: Challenge[]
  groups: HabitGroup[]
  vacations: VacationRange[]
  settings: AppSettings
  traxi: TraxiMemory
}

export interface HabitTemplate {
  name: string
  emoji: string
  kind: HabitKind
  metric: HabitMetric
  color: HabitColorId
  target: number
  step: number
  unit: string
  category: string
}
