import type { Habit, HabitLogs, VacationRange } from '../types/tracky'

export function toDateKey(date: Date = new Date()): string {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

export function fromDateKey(key: string): Date {
  const [y, m, d] = key.split('-').map(Number)
  return new Date(y, m - 1, d, 12, 0, 0, 0)
}

export function addDays(key: string, delta: number): string {
  const d = fromDateKey(key)
  d.setDate(d.getDate() + delta)
  return toDateKey(d)
}

export function diffDays(aKey: string, bKey: string): number {
  const a = fromDateKey(aKey).getTime()
  const b = fromDateKey(bKey).getTime()
  return Math.round((b - a) / 86400000)
}

export function formatHeaderDate(dateKey: string): string {
  const today = toDateKey()
  if (dateKey === today) return 'Today'
  if (dateKey === addDays(today, -1)) return 'Yesterday'
  if (dateKey === addDays(today, 1)) return 'Tomorrow'
  const d = fromDateKey(dateKey)
  return d.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })
}

export function getShortWeekday(dateKey: string): string {
  return fromDateKey(dateKey).toLocaleDateString(undefined, { weekday: 'short' })
}

export function getDayNumber(dateKey: string): number {
  return fromDateKey(dateKey).getDate()
}

export function buildDateStrip(centerDateKey: string, before = 10, after = 10): string[] {
  const keys: string[] = []
  for (let i = -before; i <= after; i++) {
    keys.push(addDays(centerDateKey, i))
  }
  return keys
}

export function isDateInVacation(dateKey: string, vacations: VacationRange[]): boolean {
  return vacations.some((v) => dateKey >= v.startDate && dateKey <= v.endDate)
}

export function isHabitScheduledOn(habit: Habit, dateKey: string): boolean {
  if (habit.archived) return false
  if (habit.kind === 'todo') {
    if (habit.dueDate) return habit.dueDate === dateKey
    return dateKey >= habit.createdAt
  }
  const day = fromDateKey(dateKey).getDay()
  return habit.scheduleDays.includes(day)
}

export function getScheduleLabel(habit: Habit): string {
  if (habit.scheduleLabel) return habit.scheduleLabel
  if (habit.kind === 'todo') return habit.dueDate ? `Due ${formatHeaderDate(habit.dueDate)}` : 'One-time task'
  if (habit.scheduleDays.length === 7) return 'Every day'
  if (habit.scheduleDays.length === 5 && [1, 2, 3, 4, 5].every((d) => habit.scheduleDays.includes(d))) {
    return 'Weekdays'
  }
  if (habit.scheduleDays.length === 2 && [0, 6].every((d) => habit.scheduleDays.includes(d))) {
    return 'Weekends'
  }
  const names = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
  return habit.scheduleDays.map((d) => names[d]).join(', ')
}

export function formatProgressValue(value: number, target: number, unit: string): string {
  const cleanNum = (n: number) => (Number.isInteger(n) ? String(n) : n.toFixed(2).replace(/\.?0+$/, ''))
  if (unit === 'minutes' && target >= 60 && value >= 60) {
    const vh = Math.floor(value / 60)
    const vm = Math.round(value % 60)
    const th = Math.floor(target / 60)
    const tm = Math.round(target % 60)
    const vs = vm ? `${vh}h ${vm}m` : `${vh}h`
    const ts = tm ? `${th}h ${tm}m` : `${th}h`
    return `${vs}/${ts}`
  }
  return `${cleanNum(value)}/${cleanNum(target)} ${unit}`
}

export function getHabitStreak(
  habit: Habit,
  logs: HabitLogs,
  vacations: VacationRange[],
  asOfDate: string = toDateKey(),
): number {
  const habitLogs = logs[habit.id] || {}
  let streak = 0
  let cursor = asOfDate

  // Allow today to still be unlogged without breaking yesterday's active streak
  const todayEntry = habitLogs[cursor]
  if (!todayEntry || todayEntry.status === 'partial') {
    if (!isDateInVacation(cursor, vacations)) {
      cursor = addDays(cursor, -1)
    }
  }

  for (let i = 0; i < 365; i++) {
    if (isDateInVacation(cursor, vacations)) {
      cursor = addDays(cursor, -1)
      continue
    }
    if (!isHabitScheduledOn(habit, cursor)) {
      cursor = addDays(cursor, -1)
      continue
    }
    const entry = habitLogs[cursor]
    if (entry?.status === 'completed') {
      streak++
      cursor = addDays(cursor, -1)
      continue
    }
    if (entry?.status === 'skipped') {
      cursor = addDays(cursor, -1)
      continue
    }
    break
  }

  return streak
}

export function getBestStreak(
  habits: Habit[],
  logs: HabitLogs,
  vacations: VacationRange[],
  daysBack = 90,
): number {
  const today = toDateKey()
  let best = 0
  for (const h of habits) {
    let run = 0
    for (let i = daysBack; i >= 0; i--) {
      const k = addDays(today, -i)
      if (isDateInVacation(k, vacations) || !isHabitScheduledOn(h, k)) continue
      const entry = logs[h.id]?.[k]
      if (entry?.status === 'completed') {
        run++
        if (run > best) best = run
      } else if (entry?.status === 'skipped') {
        continue
      } else {
        run = 0
      }
    }
  }
  return best
}

export function getOverallDailyStreak(
  habits: Habit[],
  logs: HabitLogs,
  vacations: VacationRange[],
  asOfDate: string = toDateKey(),
): number {
  const active = habits.filter((h) => !h.archived && h.kind !== 'todo')
  if (!active.length) return 0
  let streak = 0
  let cursor = asOfDate

  for (let i = 0; i < 365; i++) {
    if (isDateInVacation(cursor, vacations)) {
      cursor = addDays(cursor, -1)
      continue
    }
    const scheduled = active.filter((h) => isHabitScheduledOn(h, cursor))
    if (!scheduled.length) {
      cursor = addDays(cursor, -1)
      continue
    }
    const completedCount = scheduled.filter((h) => logs[h.id]?.[cursor]?.status === 'completed').length
    if (completedCount === scheduled.length) {
      streak++
      cursor = addDays(cursor, -1)
    } else if (i === 0) {
      // Today hasn't finished yet
      cursor = addDays(cursor, -1)
    } else {
      break
    }
  }

  return streak
}

export function getDayCompletionPercent(habits: Habit[], logs: HabitLogs, dateKey: string): number {
  const scheduled = habits.filter((h) => isHabitScheduledOn(h, dateKey))
  if (!scheduled.length) return 0
  const totalFraction = scheduled.reduce((acc, h) => {
    const entry = logs[h.id]?.[dateKey]
    if (!entry) return acc
    if (entry.status === 'completed') return acc + 1
    if (entry.status === 'partial' && h.target > 0) return acc + Math.min(1, entry.value / h.target)
    return acc
  }, 0)
  return Math.round((totalFraction / scheduled.length) * 100)
}

export function getChallengeProgress(
  habitIds: string[],
  startDate: string,
  durationDays: number,
  logs: HabitLogs,
): { completedDays: number; percent: number; isComplete: boolean; todayDone: boolean } {
  const today = toDateKey()
  if (!habitIds.length || durationDays <= 0) {
    return { completedDays: 0, percent: 0, isComplete: false, todayDone: false }
  }
  let completedDays = 0
  for (let i = 0; i < durationDays; i++) {
    const k = addDays(startDate, i)
    const allDone = habitIds.every((id) => logs[id]?.[k]?.status === 'completed')
    if (allDone) completedDays++
  }
  const todayDone = habitIds.every((id) => logs[id]?.[today]?.status === 'completed')
  const percent = Math.min(100, Math.round((completedDays / durationDays) * 100))
  return { completedDays, percent, isComplete: completedDays >= durationDays, todayDone }
}
