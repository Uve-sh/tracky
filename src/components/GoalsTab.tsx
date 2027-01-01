import { useMemo, useState } from 'react'
import { Flame, Trash2, X } from 'lucide-react'
import { HABIT_COLORS, HABIT_COLOR_LIST } from '../data/templates'
import { useTracky } from '../state/store'
import type { HabitColorId } from '../types/tracky'
import {
  getChallengeProgress,
  getDayCompletionPercent,
  getOverallDailyStreak,
  toDateKey,
} from '../utils/date'
import { HexBadge } from './BrandArt'

export function GoalsTab() {
  const { state, addChallenge, deleteChallenge } = useTracky()
  const [showCreate, setShowCreate] = useState(false)
  const [title, setTitle] = useState('')
  const [durationDays, setDurationDays] = useState(7)
  const [selectedHabitIds, setSelectedHabitIds] = useState<string[]>([])
  const [color, setColor] = useState<HabitColorId>('indigo')

  const today = toDateKey()
  const activeHabits = useMemo(() => state.habits.filter((h) => !h.archived), [state.habits])
  const todayPct = getDayCompletionPercent(activeHabits, state.logs, today)
  const overallStreak = getOverallDailyStreak(activeHabits, state.logs, state.vacations, today)

  const handleCreate = () => {
    const ids = selectedHabitIds.length ? selectedHabitIds : activeHabits.slice(0, 1).map((h) => h.id)
    if (!ids.length) return
    const firstHabit = activeHabits.find((h) => h.id === ids[0])
    addChallenge({
      title: title.trim() || `${firstHabit?.name || 'Habit'} Challenge`,
      emoji: firstHabit?.emoji || '🏆',
      habitIds: ids,
      durationDays: Math.max(1, durationDays),
      startDate: today,
      color,
    })
    setTitle('')
    setDurationDays(7)
    setSelectedHabitIds([])
    setShowCreate(false)
  }

  const startSuggested = (habitId: string, name: string, emoji: string, col: HabitColorId) => {
    addChallenge({
      title: name,
      emoji,
      habitIds: [habitId],
      durationDays: 3,
      startDate: today,
      color: col,
    })
  }

  return (
    <div className="flex-1 flex flex-col min-h-0">
      <div className="pt-safe px-5 pb-3 text-center">
        <h1 className="text-[20px] font-bold tracking-tight">Goals</h1>
      </div>

      <div className="flex-1 overflow-y-auto px-5 pb-28 space-y-6 no-scrollbar">
        {/* Top Streak Hero */}
        <div className="pt-2 flex flex-col items-center text-center">
          <div className="flex items-center gap-2">
            <Flame
              className={`w-16 h-16 transition ${
                overallStreak > 0
                  ? 'text-amber-400 fill-amber-400 drop-shadow-[0_0_24px_rgba(251,191,36,0.45)]'
                  : 'text-white/18'
              }`}
              strokeWidth={1.8}
            />
            <span
              className={`text-[64px] font-extrabold leading-none tabular-nums ${
                overallStreak > 0 ? 'text-white' : 'text-white/22'
              }`}
            >
              {overallStreak}
            </span>
          </div>
          <h2 className="mt-4 text-[24px] leading-tight font-extrabold max-w-[290px]">
            {overallStreak > 0
              ? `You're on a ${overallStreak}-day streak!`
              : 'Complete habits to ignite a streak'}
          </h2>
        </div>

        {/* Today Progress Bar */}
        <div>
          <div className="flex items-center justify-between text-[15px] font-semibold mb-2">
            <span className="text-white/60">Today</span>
            <span className="text-white/85 tabular-nums">{todayPct}%</span>
          </div>
          <div className="h-2.5 w-full rounded-full bg-white/10 overflow-hidden">
            <div
              className="h-full rounded-full transition-all duration-500"
              style={{ width: `${todayPct}%`, backgroundColor: 'var(--accent)' }}
            />
          </div>
        </div>

        {/* Challenges Section */}
        <div>
          <h3 className="text-[18px] font-bold text-white/65 mb-3">Challenges</h3>

          {/* Active Challenges */}
          {state.challenges.length > 0 && (
            <div className="space-y-3 mb-4">
              {state.challenges.map((ch) => {
                const prog = getChallengeProgress(ch.habitIds, ch.startDate, ch.durationDays, state.logs)
                const theme = HABIT_COLORS[ch.color] || HABIT_COLORS.indigo
                return (
                  <div
                    key={ch.id}
                    className="rounded-[24px] bg-[#16161B] border border-white/10 p-4 flex items-center gap-3.5"
                  >
                    <HexBadge accent={theme.solid} unlocked={prog.isComplete} size={60}>
                      <span>{ch.emoji}</span>
                    </HexBadge>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[16px] font-bold truncate">{ch.title}</span>
                        <span className="text-xs font-bold tabular-nums text-white/65 shrink-0">
                          {prog.completedDays}/{ch.durationDays} days
                        </span>
                      </div>
                      <div className="mt-2 h-2 rounded-full bg-white/10 overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all duration-500"
                          style={{ width: `${prog.percent}%`, backgroundColor: theme.solid }}
                        />
                      </div>
                      <div className="mt-1.5 text-xs text-white/45">
                        {prog.isComplete ? 'Badge earned! 🎉' : `${prog.percent}% complete`}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => deleteChallenge(ch.id)}
                      aria-label="Delete challenge"
                      className="w-8 h-8 rounded-full bg-white/6 flex items-center justify-center text-white/45 hover:text-rose-400"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                )
              })}
            </div>
          )}

          {/* Challenge Yourself Card */}
          <div className="rounded-[28px] bg-[#16161A] border border-white/8 p-7 flex flex-col items-center text-center">
            <div className="flex items-center justify-center gap-1 mb-5 opacity-45">
              <HexBadge size={54} />
              <div className="-mx-2 z-10 -translate-y-2">
                <HexBadge size={74} />
              </div>
              <HexBadge size={54} />
            </div>
            <h4 className="text-[24px] font-extrabold">Challenge Yourself</h4>
            <p className="mt-2 text-[15px] text-white/50 max-w-[270px] leading-relaxed">
              Pick habits and a number of days. Complete every scheduled day to earn the badge.
            </p>
            <button
              type="button"
              onClick={() => {
                setSelectedHabitIds(activeHabits.slice(0, 1).map((h) => h.id))
                setShowCreate(true)
              }}
              className="mt-6 h-13 px-9 rounded-full font-bold text-[16px] text-white active:scale-95 transition shadow-lg"
              style={{
                backgroundColor: 'var(--accent)',
                boxShadow: '0 8px 24px -6px var(--accent-glow)',
              }}
            >
              Create Challenge
            </button>
          </div>
        </div>

        {/* Suggested for You */}
        <div>
          <h3 className="text-[18px] font-bold text-white/65 mb-3">Suggested for You</h3>
          <div className="flex gap-3 overflow-x-auto no-scrollbar -mx-5 px-5 pb-2">
            {activeHabits.slice(0, 6).map((h) => (
              <div
                key={h.id}
                className="w-[168px] shrink-0 rounded-[24px] bg-[#141418] border border-white/8 p-4 flex flex-col items-center text-center"
              >
                <HexBadge size={68}>
                  <span className="text-2xl">{h.emoji}</span>
                </HexBadge>
                <div className="mt-3 text-[16px] font-bold text-white leading-snug line-clamp-2 min-h-[42px] flex items-center">
                  {h.name}
                </div>
                <div className="text-xs font-medium text-white/45 mt-1">3 days</div>
                <button
                  type="button"
                  onClick={() => startSuggested(h.id, h.name, h.emoji, h.color)}
                  className="mt-4 w-full h-11 rounded-full bg-[#242640] text-[15px] font-bold active:scale-95 transition"
                  style={{ color: 'var(--accent)' }}
                >
                  Start
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Create Challenge Modal */}
      {showCreate && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-end justify-center animate-fade-in"
          onClick={() => setShowCreate(false)}
        >
          <div
            className="w-full max-w-[460px] rounded-t-[30px] bg-[#121216] border-t border-white/12 p-5 pb-safe max-h-[85dvh] flex flex-col animate-sheet-up space-y-4 overflow-y-auto no-scrollbar"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-xl font-extrabold">Create Challenge</h3>
              <button
                type="button"
                onClick={() => setShowCreate(false)}
                className="w-9 h-9 rounded-full bg-white/10 flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="rounded-[18px] bg-[#1A1A20] border border-white/8 px-4 py-3">
              <label className="text-xs text-white/45 font-semibold">Challenge Name</label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., 21-Day Morning Reset"
                className="mt-1 w-full bg-transparent text-base font-bold text-white outline-none placeholder:text-white/25"
              />
            </div>

            <div>
              <label className="text-xs font-semibold uppercase tracking-wider text-white/45">
                Duration
              </label>
              <div className="mt-2 grid grid-cols-4 gap-2">
                {[3, 7, 14, 30].map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setDurationDays(d)}
                    className="h-11 rounded-[14px] font-bold text-sm transition"
                    style={{
                      backgroundColor: durationDays === d ? 'var(--accent)' : '#1C1C22',
                      color: durationDays === d ? '#FFFFFF' : 'rgba(255,255,255,0.65)',
                    }}
                  >
                    {d} days
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold uppercase tracking-wider text-white/45">
                Badge Color
              </label>
              <div className="mt-2 flex gap-2 overflow-x-auto no-scrollbar pb-1">
                {HABIT_COLOR_LIST.slice(0, 7).map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setColor(c.id)}
                    className={`w-10 h-10 rounded-full shrink-0 ${
                      color === c.id ? 'ring-2 ring-white ring-offset-2 ring-offset-[#121216]' : ''
                    }`}
                    style={{ backgroundColor: c.solid }}
                  />
                ))}
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold uppercase tracking-wider text-white/45">
                Select Habits
              </label>
              <div className="mt-2 space-y-2">
                {activeHabits.map((h) => {
                  const active = selectedHabitIds.includes(h.id)
                  return (
                    <button
                      key={h.id}
                      type="button"
                      onClick={() =>
                        setSelectedHabitIds((prev) =>
                          prev.includes(h.id) ? prev.filter((x) => x !== h.id) : [...prev, h.id],
                        )
                      }
                      className="w-full px-4 py-3 rounded-[16px] bg-[#1A1A20] border flex items-center justify-between"
                      style={{ borderColor: active ? 'var(--accent)' : 'rgba(255,255,255,0.06)' }}
                    >
                      <span className="flex items-center gap-2.5 text-sm font-semibold">
                        <span className="text-lg">{h.emoji}</span>
                        {h.name}
                      </span>
                      <span
                        className="w-5 h-5 rounded-full border-2"
                        style={{
                          borderColor: active ? 'var(--accent)' : 'rgba(255,255,255,0.28)',
                          backgroundColor: active ? 'var(--accent)' : 'transparent',
                        }}
                      />
                    </button>
                  )
                })}
              </div>
            </div>

            <button
              type="button"
              onClick={handleCreate}
              className="w-full h-14 rounded-full font-bold text-base text-white active:scale-[0.98] transition"
              style={{ backgroundColor: 'var(--accent)' }}
            >
              Start Challenge
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
