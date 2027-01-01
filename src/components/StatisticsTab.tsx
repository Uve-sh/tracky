import { useMemo, useState } from 'react'
import { BarChart3, CheckCircle2, Flame, Hash, X } from 'lucide-react'
import { HABIT_COLORS } from '../data/templates'
import { useTracky } from '../state/store'
import type { StatsRange } from '../types/tracky'
import {
  addDays,
  getBestStreak,
  getHabitStreak,
  isHabitScheduledOn,
  toDateKey,
} from '../utils/date'

const RANGE_OPTIONS: { id: StatsRange; label: string; days: number }[] = [
  { id: '7', label: 'Last 7 Days', days: 7 },
  { id: '28', label: 'Last 28 Days', days: 28 },
  { id: '90', label: 'Last 90 Days', days: 90 },
  { id: 'all', label: 'All Time', days: 120 },
]

export function StatisticsTab() {
  const { state } = useTracky()
  const [range, setRange] = useState<StatsRange>('28')
  const [selectedIds, setSelectedIds] = useState<string[]>([]) // empty = All Habits
  const [showPicker, setShowPicker] = useState(false)

  const activeHabits = useMemo(
    () => state.habits.filter((h) => !h.archived),
    [state.habits],
  )

  const filteredHabits = useMemo(() => {
    if (!selectedIds.length) return activeHabits
    return activeHabits.filter((h) => selectedIds.includes(h.id))
  }, [activeHabits, selectedIds])

  const rangeMeta = RANGE_OPTIONS.find((r) => r.id === range) || RANGE_OPTIONS[1]
  const today = toDateKey()

  const stats = useMemo(() => {
    let totalDue = 0
    let completed = 0
    let skipped = 0
    let failed = 0
    let partial = 0
    let totalMinutes = 0
    let totalUnits = 0

    const heatmap: { dateKey: string; pct: number }[] = []

    for (let i = rangeMeta.days - 1; i >= 0; i--) {
      const k = addDays(today, -i)
      let dayDue = 0
      let dayDone = 0

      for (const h of filteredHabits) {
        if (!isHabitScheduledOn(h, k)) continue
        // Count days from creation onwards (or at least today)
        if (k < h.createdAt && !state.logs[h.id]?.[k]) continue
        dayDue++
        totalDue++
        const entry = state.logs[h.id]?.[k]
        if (entry?.status === 'completed') {
          completed++
          dayDone += 1
        } else if (entry?.status === 'skipped') {
          skipped++
        } else if (entry?.status === 'failed') {
          failed++
        } else if (entry?.status === 'partial') {
          partial++
          dayDone += h.target > 0 ? Math.min(1, entry.value / h.target) : 0
        }
        if (entry?.value) {
          if (h.metric === 'timer') totalMinutes += entry.value
          else totalUnits += entry.value
        }
      }
      heatmap.push({ dateKey: k, pct: dayDue > 0 ? Math.round((dayDone / dayDue) * 100) : -1 })
    }

    const notLogged = Math.max(0, totalDue - completed - skipped - failed - partial)
    const completionPct = totalDue > 0 ? Math.round((completed / totalDue) * 100) : 0

    const currentStreak = filteredHabits.length
      ? Math.max(
          ...filteredHabits.map((h) => getHabitStreak(h, state.logs, state.vacations, today)),
        )
      : 0
    const bestStreak = getBestStreak(filteredHabits, state.logs, state.vacations, rangeMeta.days)

    const avgMinutes = Math.round(totalMinutes / Math.max(1, rangeMeta.days))

    // Last 7 days bar chart data
    const last7 = []
    for (let i = 6; i >= 0; i--) {
      const k = addDays(today, -i)
      let due = 0
      let done = 0
      for (const h of filteredHabits) {
        if (!isHabitScheduledOn(h, k)) continue
        due++
        const entry = state.logs[h.id]?.[k]
        if (entry?.status === 'completed') done += 1
        else if (entry?.status === 'partial' && h.target > 0) {
          done += Math.min(1, entry.value / h.target)
        }
      }
      const d = new Date(`${k}T12:00:00`)
      last7.push({
        key: k,
        label: d.toLocaleDateString(undefined, { weekday: 'narrow' }),
        pct: due > 0 ? Math.round((done / due) * 100) : 0,
      })
    }

    return {
      totalDue,
      completed,
      skipped,
      failed,
      partial,
      notLogged,
      completionPct,
      currentStreak,
      bestStreak,
      totalMinutes: Math.round(totalMinutes),
      avgMinutes,
      totalUnits: Math.round(totalUnits * 10) / 10,
      heatmap,
      last7,
    }
  }, [filteredHabits, rangeMeta.days, state.logs, state.vacations, today])

  const cycleRange = () => {
    const idx = RANGE_OPTIONS.findIndex((r) => r.id === range)
    setRange(RANGE_OPTIONS[(idx + 1) % RANGE_OPTIONS.length].id)
  }

  const toggleHabitFilter = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    )
  }

  const segTotal = Math.max(1, stats.totalDue)
  const completedW = (stats.completed / segTotal) * 100
  const partialW = (stats.partial / segTotal) * 100
  const skippedW = (stats.skipped / segTotal) * 100
  const failedW = (stats.failed / segTotal) * 100
  const missingW = (stats.notLogged / segTotal) * 100

  return (
    <div className="flex-1 flex flex-col min-h-0">
      {/* Header */}
      <div className="pt-safe px-5 pb-3 flex items-center justify-between">
        <h1 className="text-[28px] font-extrabold tracking-tight">Statistics</h1>
        <button
          type="button"
          onClick={cycleRange}
          className="h-10 px-4 rounded-full bg-[#18181D] border border-white/12 text-sm font-semibold text-white/90 active:scale-95 transition"
        >
          {rangeMeta.label}
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-5 pb-28 space-y-5 no-scrollbar">
        {/* Habits horizontal selector */}
        <div>
          <div className="flex items-center justify-between mb-2.5">
            <h2 className="text-sm font-semibold text-white/50">Habits</h2>
            <button
              type="button"
              onClick={() => setShowPicker(true)}
              className="text-sm font-semibold"
              style={{ color: 'var(--accent)' }}
            >
              Choose Habits
            </button>
          </div>
          <div className="flex gap-2.5 overflow-x-auto no-scrollbar -mx-5 px-5 pb-1">
            <button
              type="button"
              onClick={() => setSelectedIds([])}
              className="w-[104px] h-[112px] shrink-0 rounded-[22px] p-3 flex flex-col items-center justify-center gap-2 border transition active:scale-95"
              style={{
                backgroundColor: !selectedIds.length ? 'var(--accent-soft)' : '#141418',
                borderColor: !selectedIds.length ? 'var(--accent)' : 'rgba(255,255,255,0.08)',
              }}
            >
              <div
                className="w-11 h-11 rounded-[14px] flex items-center justify-center"
                style={{ backgroundColor: 'var(--accent)' }}
              >
                <CheckCircle2 className="w-6 h-6 text-white" />
              </div>
              <span className="text-[13px] font-bold text-white leading-tight text-center">
                All Habits
              </span>
            </button>

            {activeHabits.map((h) => {
              const selected = selectedIds.includes(h.id)
              const theme = HABIT_COLORS[h.color] || HABIT_COLORS.teal
              return (
                <button
                  key={h.id}
                  type="button"
                  onClick={() => setSelectedIds(selected && selectedIds.length === 1 ? [] : [h.id])}
                  className="w-[104px] h-[112px] shrink-0 rounded-[22px] p-2.5 flex flex-col items-center justify-center gap-2 border transition active:scale-95"
                  style={{
                    backgroundColor: selected ? theme.bgTint : '#141418',
                    borderColor: selected ? theme.solid : 'rgba(255,255,255,0.08)',
                  }}
                >
                  <div
                    className="w-11 h-11 rounded-[14px] flex items-center justify-center text-2xl"
                    style={{ backgroundColor: theme.bgTint }}
                  >
                    {h.emoji}
                  </div>
                  <span className="text-[12.5px] font-semibold text-white/90 leading-tight text-center line-clamp-2">
                    {h.name}
                  </span>
                </button>
              )
            })}
          </div>
        </div>

        {/* Completion Card */}
        <div>
          <h2 className="text-sm font-semibold text-white/50 mb-2">Completion</h2>
          <div className="rounded-[24px] bg-[#141418] border border-white/8 p-4">
            <div className="flex items-center gap-3.5">
              <div className="w-12 h-12 rounded-[14px] bg-emerald-500/18 flex items-center justify-center text-emerald-400 shrink-0">
                <BarChart3 className="w-6 h-6" />
              </div>
              <div>
                <div className="text-[28px] font-extrabold leading-none tabular-nums">
                  {stats.completionPct}%
                </div>
                <div className="text-sm text-white/50 mt-1 tabular-nums">
                  {stats.completed} of {stats.totalDue} scheduled
                </div>
              </div>
            </div>

            <div className="mt-4 h-2.5 w-full rounded-full bg-white/8 overflow-hidden flex gap-0.5">
              {completedW > 0 && <div className="h-full bg-emerald-400 rounded-l-full" style={{ width: `${completedW}%` }} />}
              {partialW > 0 && <div className="h-full bg-[#14CEE3]" style={{ width: `${partialW}%` }} />}
              {skippedW > 0 && <div className="h-full bg-white/35" style={{ width: `${skippedW}%` }} />}
              {failedW > 0 && <div className="h-full bg-rose-400" style={{ width: `${failedW}%` }} />}
              {missingW > 0 && <div className="h-full bg-amber-500/75" style={{ width: `${missingW}%` }} />}
            </div>

            <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5 text-xs font-medium text-white/60">
              <span className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-emerald-400" /> {stats.completed} completed
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-white/35" /> {stats.skipped} skipped
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-amber-500" /> {stats.notLogged} not logged
              </span>
            </div>
          </div>
        </div>

        {/* Streak Card */}
        <div>
          <h2 className="text-sm font-semibold text-white/50 mb-2">Streak</h2>
          <div className="rounded-[24px] bg-[#141418] border border-white/8 p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3.5">
                <div className="w-12 h-12 rounded-[14px] bg-amber-500/18 flex items-center justify-center text-amber-400 shrink-0">
                  <Flame className="w-6 h-6 fill-amber-400" />
                </div>
                <div>
                  <div className="text-[28px] font-extrabold leading-none tabular-nums">
                    {stats.currentStreak} {stats.currentStreak === 1 ? 'day' : 'days'}
                  </div>
                  <div className="text-sm text-white/50 mt-1">
                    {stats.currentStreak > 0
                      ? `Best streak: ${stats.bestStreak} days`
                      : 'No streak yet — start today'}
                  </div>
                </div>
              </div>
            </div>
            <div className="mt-4 h-2 w-full rounded-full bg-white/8 overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-amber-500 to-orange-400 transition-all duration-500"
                style={{
                  width: `${stats.bestStreak > 0 ? Math.min(100, (stats.currentStreak / stats.bestStreak) * 100) : 0}%`,
                }}
              />
            </div>
          </div>
        </div>

        {/* Amount Card */}
        <div>
          <h2 className="text-sm font-semibold text-white/50 mb-2">Amount</h2>
          <div className="rounded-[24px] bg-[#141418] border border-white/8 p-4 flex items-center gap-3.5">
            <div
              className="w-12 h-12 rounded-[14px] flex items-center justify-center shrink-0"
              style={{ backgroundColor: 'var(--accent-soft)', color: 'var(--accent)' }}
            >
              <Hash className="w-6 h-6" />
            </div>
            <div>
              <div className="text-[26px] font-extrabold leading-none tabular-nums">
                {stats.totalMinutes > 0
                  ? `${stats.totalMinutes} minutes`
                  : `${stats.completed} completions`}
              </div>
              <div className="text-sm text-white/50 mt-1">
                {stats.totalMinutes > 0
                  ? `average ${stats.avgMinutes} min / day`
                  : `${stats.totalUnits} total logged units`}
              </div>
            </div>
          </div>
        </div>

        {/* 7-Day Trend Bar Chart */}
        <div>
          <h2 className="text-sm font-semibold text-white/50 mb-2">7-Day Trend</h2>
          <div className="rounded-[24px] bg-[#141418] border border-white/8 p-4">
            <div className="h-32 flex items-end justify-between gap-2.5 px-1">
              {stats.last7.map((d) => (
                <div key={d.key} className="flex-1 flex flex-col items-center gap-2 h-full justify-end">
                  <span className="text-[10px] font-semibold text-white/45 tabular-nums">
                    {d.pct > 0 ? `${d.pct}%` : ''}
                  </span>
                  <div className="w-full max-w-[28px] h-20 rounded-full bg-white/6 overflow-hidden flex items-end">
                    <div
                      className="w-full rounded-full transition-all duration-500"
                      style={{
                        height: `${Math.max(d.pct, d.pct > 0 ? 12 : 0)}%`,
                        backgroundColor: 'var(--accent)',
                      }}
                    />
                  </div>
                  <span className="text-xs font-semibold text-white/60">{d.label}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Consistency Heatmap */}
        <div>
          <h2 className="text-sm font-semibold text-white/50 mb-2">
            Consistency Map ({rangeMeta.label})
          </h2>
          <div className="rounded-[24px] bg-[#141418] border border-white/8 p-4">
            <div className="grid grid-cols-7 gap-2">
              {stats.heatmap.slice(-28).map((cell) => {
                const bg =
                  cell.pct < 0
                    ? 'rgba(255,255,255,0.04)'
                    : cell.pct === 0
                      ? 'rgba(255,255,255,0.09)'
                      : cell.pct < 50
                        ? 'rgba(118,130,255,0.35)'
                        : cell.pct < 100
                          ? 'rgba(118,130,255,0.68)'
                          : 'var(--accent)'
                return (
                  <div
                    key={cell.dateKey}
                    title={`${cell.dateKey}: ${cell.pct < 0 ? 'None scheduled' : `${cell.pct}%`}`}
                    className="aspect-square rounded-[9px] transition-colors"
                    style={{ backgroundColor: bg }}
                  />
                )
              })}
            </div>
            <div className="mt-3 flex items-center justify-end gap-1.5 text-[11px] text-white/45">
              <span>Less</span>
              <span className="w-3 h-3 rounded bg-white/10" />
              <span className="w-3 h-3 rounded bg-[#7682FF]/35" />
              <span className="w-3 h-3 rounded bg-[#7682FF]/68" />
              <span className="w-3 h-3 rounded" style={{ backgroundColor: 'var(--accent)' }} />
              <span>More</span>
            </div>
          </div>
        </div>
      </div>

      {/* Choose Habits Modal */}
      {showPicker && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-end justify-center animate-fade-in"
          onClick={() => setShowPicker(false)}
        >
          <div
            className="w-full max-w-[460px] rounded-t-[30px] bg-[#141418] border-t border-white/12 p-5 pb-safe max-h-[75dvh] flex flex-col animate-sheet-up"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3">
              <h3 className="text-lg font-bold">Choose Habits</h3>
              <button
                type="button"
                onClick={() => setShowPicker(false)}
                className="w-9 h-9 rounded-full bg-white/10 flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="overflow-y-auto space-y-2 pb-4 no-scrollbar">
              {activeHabits.map((h) => {
                const active = selectedIds.includes(h.id)
                return (
                  <button
                    key={h.id}
                    type="button"
                    onClick={() => toggleHabitFilter(h.id)}
                    className="w-full px-4 py-3 rounded-[16px] bg-[#1C1C22] flex items-center justify-between border"
                    style={{ borderColor: active ? 'var(--accent)' : 'rgba(255,255,255,0.06)' }}
                  >
                    <span className="flex items-center gap-3 font-semibold text-white">
                      <span className="text-xl">{h.emoji}</span>
                      {h.name}
                    </span>
                    <span
                      className="w-5 h-5 rounded-full border-2 flex items-center justify-center"
                      style={{
                        borderColor: active ? 'var(--accent)' : 'rgba(255,255,255,0.25)',
                        backgroundColor: active ? 'var(--accent)' : 'transparent',
                      }}
                    >
                      {active && <span className="w-2 h-2 rounded-full bg-white" />}
                    </span>
                  </button>
                )
              })}
            </div>
            <button
              type="button"
              onClick={() => setShowPicker(false)}
              className="w-full h-13 rounded-full font-bold text-white"
              style={{ backgroundColor: 'var(--accent)' }}
            >
              Apply ({selectedIds.length ? `${selectedIds.length} selected` : 'All'})
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
