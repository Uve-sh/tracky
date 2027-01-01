import React, { useEffect, useMemo, useRef, useState } from 'react'
import {
  Archive,
  Check,
  ChevronRight,
  Copy,
  Edit3,
  ListFilter,
  ListOrdered,
  MoreHorizontal,
  Plus,
  Search,
  Share2,
  SkipForward,
  Trash2,
  Users,
  X,
  XCircle,
} from 'lucide-react'
import { useTracky } from '../state/store'
import type { Habit, SortOption } from '../types/tracky'
import {
  buildDateStrip,
  formatHeaderDate,
  getDayNumber,
  getHabitStreak,
  getShortWeekday,
  isDateInVacation,
  isHabitScheduledOn,
  toDateKey,
} from '../utils/date'
import { HabitCard } from './HabitCard'
import { HabitTimerModal } from './HabitTimerModal'
import { TemplatesModal } from './TemplatesModal'

const SORT_LABELS: Record<SortOption, string> = {
  completed_last: 'Completed Last',
  priority: 'Priority (High First)',
  manual: 'Manual Order',
  name: 'Name (A–Z)',
  streak: 'Highest Streak',
  color: 'Color',
}

const PRIORITY_RANK = { high: 3, medium: 2, low: 1, none: 0 }

export function HabitsTab() {
  const {
    state,
    updateSettings,
    toggleHabitComplete,
    incrementHabitValue,
    setHabitValue,
    setHabitDayStatus,
    archiveHabit,
    deleteHabit,
    reorderHabits,
    openAchievementModal,
    showToast,
  } = useTracky()

  const todayKey = toDateKey()
  const [selectedDate, setSelectedDate] = useState(todayKey)
  const [search, setSearch] = useState('')
  const [showTemplates, setShowTemplates] = useState(false)
  const [editingHabit, setEditingHabit] = useState<Habit | null>(null)
  const [optionsHabit, setOptionsHabit] = useState<Habit | null>(null)
  const [timerHabit, setTimerHabit] = useState<Habit | null>(null)
  const [showMoreMenu, setShowMoreMenu] = useState(false)
  const [showFilterMenu, setShowFilterMenu] = useState(false)
  const [showShareModal, setShowShareModal] = useState(false)
  const [reorderMode, setReorderMode] = useState(false)

  const stripRef = useRef<HTMLDivElement | null>(null)
  const activeDayRef = useRef<HTMLButtonElement | null>(null)
  const dateStrip = useMemo(() => buildDateStrip(todayKey, 14, 14), [todayKey])

  useEffect(() => {
    activeDayRef.current?.scrollIntoView({ behavior: 'auto', inline: 'center', block: 'nearest' })
  }, [])

  const onVacation = isDateInVacation(selectedDate, state.vacations)

  const visibleHabits = useMemo(() => {
    const q = search.trim().toLowerCase()
    const filtered = state.habits.filter((h) => {
      if (!isHabitScheduledOn(h, selectedDate)) return false
      if (q && !h.name.toLowerCase().includes(q)) return false
      const status = state.logs[h.id]?.[selectedDate]?.status
      if (state.settings.hideCompleted && status === 'completed') return false
      if (state.settings.hideFailed && status === 'failed') return false
      if (state.settings.hideSkipped && status === 'skipped') return false
      return true
    })

    const sorted = [...filtered].sort((a, b) => {
      if (reorderMode || state.settings.defaultSort === 'manual') return a.order - b.order
      if (state.settings.defaultSort === 'priority') {
        const diff = PRIORITY_RANK[b.priority || 'none'] - PRIORITY_RANK[a.priority || 'none']
        if (diff !== 0) return diff
        return a.order - b.order
      }
      if (state.settings.defaultSort === 'name') return a.name.localeCompare(b.name)
      if (state.settings.defaultSort === 'color') return a.color.localeCompare(b.color)
      if (state.settings.defaultSort === 'streak') {
        return (
          getHabitStreak(b, state.logs, state.vacations, selectedDate) -
          getHabitStreak(a, state.logs, state.vacations, selectedDate)
        )
      }
      // completed_last
      const aDone = state.logs[a.id]?.[selectedDate]?.status === 'completed' ? 1 : 0
      const bDone = state.logs[b.id]?.[selectedDate]?.status === 'completed' ? 1 : 0
      if (aDone !== bDone) return aDone - bDone
      return a.order - b.order
    })
    return sorted
  }, [
    state.habits,
    state.logs,
    state.settings.defaultSort,
    state.settings.hideCompleted,
    state.settings.hideFailed,
    state.settings.hideSkipped,
    state.vacations,
    selectedDate,
    search,
    reorderMode,
  ])

  const handlePrimaryAction = (habit: Habit) => {
    const entry = state.logs[habit.id]?.[selectedDate]
    if (habit.metric === 'timer') {
      if (entry?.status === 'completed') {
        toggleHabitComplete(habit.id, selectedDate)
      } else {
        setTimerHabit(habit)
      }
      return
    }
    if (habit.metric === 'count') {
      if (entry?.status === 'completed') {
        toggleHabitComplete(habit.id, selectedDate)
      } else {
        incrementHabitValue(habit.id, selectedDate)
      }
      return
    }
    toggleHabitComplete(habit.id, selectedDate)
  }

  const moveHabit = (index: number, delta: -1 | 1) => {
    const nextIdx = index + delta
    if (nextIdx < 0 || nextIdx >= visibleHabits.length) return
    const copy = [...visibleHabits]
    const [moved] = copy.splice(index, 1)
    copy.splice(nextIdx, 0, moved)
    const rest = state.habits
      .filter((h) => !copy.some((c) => c.id === h.id))
      .sort((a, b) => a.order - b.order)
    reorderHabits([...copy.map((h) => h.id), ...rest.map((h) => h.id)])
  }

  const cycleSort = () => {
    const order: SortOption[] = ['completed_last', 'priority', 'manual', 'name', 'streak', 'color']
    const next = order[(order.indexOf(state.settings.defaultSort) + 1) % order.length]
    updateSettings({ defaultSort: next })
  }

  const copyShareSummary = () => {
    const lines = visibleHabits.map((h) => {
      const done = state.logs[h.id]?.[todayKey]?.status === 'completed'
      const streak = getHabitStreak(h, state.logs, state.vacations, todayKey)
      return `${done ? '✅' : '⬜'} ${h.emoji} ${h.name}${streak > 0 ? ` (${streak}d streak)` : ''}`
    })
    const text = `My Tracky habits for ${formatHeaderDate(todayKey)}:\n${lines.join('\n')}`
    navigator.clipboard?.writeText(text).then(
      () => showToast('Habit summary copied!', 'success'),
      () => showToast('Ready to share'),
    )
    setShowShareModal(false)
  }

  const lastSyncedText = state.settings.lastSyncedAt
    ? `Saved locally · ${new Date(state.settings.lastSyncedAt).toLocaleTimeString([], {
        hour: 'numeric',
        minute: '2-digit',
      })}`
    : 'Saved locally on device'

  return (
    <div className="flex-1 flex flex-col min-h-0 relative">
      {/* Top Bar */}
      <div className="pt-safe px-4 pb-2 flex items-center justify-between relative z-30">
        <div className="glass-pill rounded-full h-11 px-1.5 flex items-center gap-0.5">
          <button
            type="button"
            onClick={() => {
              setShowMoreMenu((v) => !v)
              setShowFilterMenu(false)
            }}
            aria-label="More options"
            className="w-9 h-9 rounded-full flex items-center justify-center text-white/90 hover:bg-white/10 active:scale-95 transition"
          >
            <MoreHorizontal className="w-5 h-5" />
          </button>
          <button
            type="button"
            onClick={() => {
              setShowFilterMenu((v) => !v)
              setShowMoreMenu(false)
            }}
            aria-label="Filter and sort"
            className="w-9 h-9 rounded-full flex items-center justify-center text-white/90 hover:bg-white/10 active:scale-95 transition"
          >
            <ListFilter className="w-5 h-5" />
          </button>
        </div>

        <button
          type="button"
          onClick={() => {
            setSelectedDate(todayKey)
            activeDayRef.current?.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' })
          }}
          className="text-[19px] font-bold tracking-tight text-white active:opacity-70 transition"
        >
          {reorderMode ? 'Reordering' : formatHeaderDate(selectedDate)}
        </button>

        {reorderMode ? (
          <button
            type="button"
            onClick={() => setReorderMode(false)}
            className="h-11 px-4 rounded-full font-bold text-sm text-white active:scale-95 transition"
            style={{ backgroundColor: 'var(--accent)' }}
          >
            Done
          </button>
        ) : (
          <button
            type="button"
            onClick={() => {
              setEditingHabit(null)
              setShowTemplates(true)
            }}
            aria-label="Add habit"
            className="w-11 h-11 rounded-full flex items-center justify-center text-white shadow-lg active:scale-90 transition"
            style={{
              backgroundColor: 'var(--accent)',
              boxShadow: '0 6px 20px -4px var(--accent-glow)',
            }}
          >
            <Plus className="w-6 h-6" strokeWidth={2.6} />
          </button>
        )}

        {/* More Menu Popover */}
        {showMoreMenu && (
          <>
            <div className="fixed inset-0 z-20" onClick={() => setShowMoreMenu(false)} />
            <div className="absolute left-4 top-[calc(100%-2px)] z-30 w-60 rounded-[24px] bg-[#18181D] border border-white/12 shadow-2xl overflow-hidden py-1.5 animate-pop-in">
              <button
                type="button"
                onClick={() => {
                  setReorderMode(true)
                  setShowMoreMenu(false)
                }}
                className="w-full px-4 py-3 flex items-center gap-3 text-[15.5px] font-semibold text-white hover:bg-white/6 text-left"
              >
                <ListOrdered className="w-5 h-5 text-white/80" />
                Reorder Habits
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowMoreMenu(false)
                  openAchievementModal()
                }}
                className="w-full px-4 py-3 flex items-center gap-3 text-[15.5px] font-semibold text-white hover:bg-white/6 text-left"
              >
                <Share2 className="w-5 h-5 text-white/80" />
                Share Achievement Card
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowShareModal(true)
                  setShowMoreMenu(false)
                }}
                className="w-full px-4 py-3 flex items-center gap-3 text-[15.5px] font-semibold text-white hover:bg-white/6 text-left"
              >
                <Users className="w-5 h-5 text-white/80" />
                Share Summary Link
              </button>
            </div>
          </>
        )}

        {/* Filter & Sort Popover */}
        {showFilterMenu && (
          <>
            <div className="fixed inset-0 z-20" onClick={() => setShowFilterMenu(false)} />
            <div className="absolute left-4 top-[calc(100%-2px)] z-30 w-64 rounded-[26px] bg-[#18181D] border border-white/12 shadow-2xl overflow-hidden py-2 animate-pop-in divide-y divide-white/6">
              <button
                type="button"
                onClick={cycleSort}
                className="w-full px-4 py-3 flex items-center justify-between hover:bg-white/6 text-left"
              >
                <div className="flex items-center gap-3">
                  <ListFilter className="w-5 h-5 text-white/85" />
                  <div>
                    <div className="text-[15px] font-semibold text-white">Sort</div>
                    <div className="text-xs text-white/45">
                      {SORT_LABELS[state.settings.defaultSort]}
                    </div>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-white/35" />
              </button>

              <button
                type="button"
                onClick={() => updateSettings({ progressView: !state.settings.progressView })}
                className="w-full px-4 py-3 flex items-center justify-between hover:bg-white/6 text-left"
              >
                <div>
                  <div className="text-[15px] font-semibold text-white">Progress View</div>
                  <div className="text-xs text-white/45">
                    {state.settings.progressView ? 'On' : 'Off'}
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-white/35" />
              </button>

              <div className="py-1">
                <ToggleMenuRow
                  label="Hide Completed"
                  checked={state.settings.hideCompleted}
                  icon={<Check className="w-3.5 h-3.5" strokeWidth={3} />}
                  onClick={() => updateSettings({ hideCompleted: !state.settings.hideCompleted })}
                />
                <ToggleMenuRow
                  label="Hide Failed"
                  checked={state.settings.hideFailed}
                  icon={<X className="w-3.5 h-3.5" strokeWidth={3} />}
                  onClick={() => updateSettings({ hideFailed: !state.settings.hideFailed })}
                />
                <ToggleMenuRow
                  label="Hide Skipped"
                  checked={state.settings.hideSkipped}
                  icon={<SkipForward className="w-3.5 h-3.5" />}
                  onClick={() => updateSettings({ hideSkipped: !state.settings.hideSkipped })}
                />
              </div>
            </div>
          </>
        )}
      </div>

      {/* Scrollable Body */}
      <div className="flex-1 overflow-y-auto px-4 pb-28 no-scrollbar">
        {/* Search Bar */}
        <div className="mt-2 h-12 rounded-full bg-[#151519] border border-white/8 px-4 flex items-center gap-2.5">
          <Search className="w-4.5 h-4.5 text-white/45" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search habits"
            className="flex-1 bg-transparent text-[15.5px] text-white placeholder:text-white/40 outline-none"
          />
          {search && (
            <button type="button" onClick={() => setSearch('')} className="text-white/45">
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Horizontal Day Strip */}
        <div ref={stripRef} className="mt-4 -mx-4 px-4 flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
          {dateStrip.map((dateKey) => {
            const active = dateKey === selectedDate
            const isToday = dateKey === todayKey
            return (
              <button
                key={dateKey}
                ref={active ? activeDayRef : undefined}
                type="button"
                onClick={() => setSelectedDate(dateKey)}
                className="w-[54px] shrink-0 rounded-[26px] py-2.5 flex flex-col items-center gap-2 transition active:scale-95"
                style={{
                  backgroundColor: active ? 'var(--accent)' : 'transparent',
                }}
              >
                <span
                  className={`text-[12px] font-semibold ${
                    active ? 'text-white' : isToday ? 'text-white/85' : 'text-white/45'
                  }`}
                >
                  {getShortWeekday(dateKey)}
                </span>
                <span
                  className={`w-9 h-9 rounded-full flex items-center justify-center text-[15px] font-bold tabular-nums ${
                    active ? 'bg-white/25 text-white' : isToday ? 'bg-white/10 text-white' : 'text-white/80'
                  }`}
                >
                  {getDayNumber(dateKey)}
                </span>
              </button>
            )
          })}
        </div>

        {/* Vacation Banner if active */}
        {onVacation && (
          <div className="mt-3 rounded-[18px] bg-emerald-500/15 border border-emerald-400/30 px-4 py-2.5 text-sm font-medium text-emerald-300 flex items-center gap-2">
            <span>🌴</span> Vacation mode active — your streaks are protected today.
          </div>
        )}

        {/* Habit Cards Stack */}
        <div className="mt-4 space-y-3">
          {visibleHabits.length === 0 ? (
            <div className="mt-10 rounded-[24px] bg-[#141418] border border-white/8 p-8 text-center">
              <div className="text-4xl mb-3">🌱</div>
              <div className="text-lg font-bold text-white">No habits shown</div>
              <p className="mt-1.5 text-sm text-white/50">
                {search
                  ? 'No habits match your search.'
                  : 'Tap the + button to add a habit or choose from templates.'}
              </p>
              <button
                type="button"
                onClick={() => {
                  setEditingHabit(null)
                  setShowTemplates(true)
                }}
                className="mt-5 h-11 px-6 rounded-full font-bold text-sm text-white active:scale-95 transition"
                style={{ backgroundColor: 'var(--accent)' }}
              >
                Add Habit
              </button>
            </div>
          ) : (
            visibleHabits.map((habit, idx) => (
              <HabitCard
                key={habit.id}
                habit={habit}
                entry={state.logs[habit.id]?.[selectedDate]}
                streak={getHabitStreak(habit, state.logs, state.vacations, selectedDate)}
                progressView={state.settings.progressView}
                reorderMode={reorderMode}
                isFirst={idx === 0}
                isLast={idx === visibleHabits.length - 1}
                onMoveUp={() => moveHabit(idx, -1)}
                onMoveDown={() => moveHabit(idx, 1)}
                onPrimaryAction={() => handlePrimaryAction(habit)}
                onOpenOptions={() => setOptionsHabit(habit)}
              />
            ))
          )}
        </div>

        {/* Subtle status footer (replaces old Grit Premium banner!) */}
        <div className="mt-6 text-center text-[13px] font-medium text-white/32">
          {lastSyncedText}
        </div>
      </div>

      {/* Templates / Editor Modal */}
      {showTemplates && (
        <TemplatesModal
          editingHabit={editingHabit}
          onClose={() => {
            setShowTemplates(false)
            setEditingHabit(null)
          }}
        />
      )}

      {/* Timer Modal */}
      {timerHabit && (
        <HabitTimerModal
          habit={timerHabit}
          initialMinutes={state.logs[timerHabit.id]?.[selectedDate]?.value || 0}
          soundsEnabled={state.settings.soundsEnabled}
          onSaveMinutes={(mins) => setHabitValue(timerHabit.id, selectedDate, mins)}
          onClose={() => setTimerHabit(null)}
        />
      )}

      {/* Habit Action Sheet */}
      {optionsHabit && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-end justify-center animate-fade-in"
          onClick={() => setOptionsHabit(null)}
        >
          <div
            className="w-full max-w-[460px] rounded-t-[30px] bg-[#141418] border-t border-white/12 p-5 pb-safe space-y-3 animate-sheet-up"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-2">
              <div className="flex items-center gap-3">
                <span className="text-3xl">{optionsHabit.emoji}</span>
                <div>
                  <div className="text-lg font-bold text-white">{optionsHabit.name}</div>
                  <div className="text-xs text-white/50">
                    {formatHeaderDate(selectedDate)} · Streak{' '}
                    {getHabitStreak(optionsHabit, state.logs, state.vacations, selectedDate)}d
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setOptionsHabit(null)}
                className="w-9 h-9 rounded-full bg-white/10 flex items-center justify-center text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-3 gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setHabitDayStatus(optionsHabit.id, selectedDate, 'completed')
                  setOptionsHabit(null)
                }}
                className="rounded-[18px] bg-emerald-500/18 border border-emerald-400/35 py-3 flex flex-col items-center gap-1.5 text-emerald-300 text-xs font-bold active:scale-95 transition"
              >
                <Check className="w-5 h-5" strokeWidth={2.8} />
                Complete
              </button>
              <button
                type="button"
                onClick={() => {
                  setHabitDayStatus(optionsHabit.id, selectedDate, 'skipped')
                  setOptionsHabit(null)
                }}
                className="rounded-[18px] bg-white/8 border border-white/12 py-3 flex flex-col items-center gap-1.5 text-white/80 text-xs font-bold active:scale-95 transition"
              >
                <SkipForward className="w-5 h-5" />
                Skip
              </button>
              <button
                type="button"
                onClick={() => {
                  setHabitDayStatus(optionsHabit.id, selectedDate, 'failed')
                  setOptionsHabit(null)
                }}
                className="rounded-[18px] bg-rose-500/18 border border-rose-400/35 py-3 flex flex-col items-center gap-1.5 text-rose-300 text-xs font-bold active:scale-95 transition"
              >
                <XCircle className="w-5 h-5" />
                Failed
              </button>
            </div>

            {optionsHabit.metric !== 'check' && (
              <button
                type="button"
                onClick={() => {
                  incrementHabitValue(optionsHabit.id, selectedDate)
                  setOptionsHabit(null)
                }}
                className="w-full h-12 rounded-[16px] bg-white/8 font-semibold text-sm text-white active:scale-[0.98] transition"
              >
                + Add {optionsHabit.step} {optionsHabit.unit}
              </button>
            )}

            <div className="rounded-[20px] bg-[#1C1C22] border border-white/8 divide-y divide-white/6 overflow-hidden">
              <button
                type="button"
                onClick={() => {
                  setEditingHabit(optionsHabit)
                  setOptionsHabit(null)
                  setShowTemplates(true)
                }}
                className="w-full px-4 py-3.5 flex items-center gap-3 text-[15px] font-semibold text-white hover:bg-white/5"
              >
                <Edit3 className="w-4.5 h-4.5 text-white/70" />
                Edit Habit
              </button>
              <button
                type="button"
                onClick={() => {
                  archiveHabit(optionsHabit.id, true)
                  setOptionsHabit(null)
                }}
                className="w-full px-4 py-3.5 flex items-center gap-3 text-[15px] font-semibold text-white hover:bg-white/5"
              >
                <Archive className="w-4.5 h-4.5 text-white/70" />
                Archive
              </button>
              <button
                type="button"
                onClick={() => {
                  setHabitDayStatus(optionsHabit.id, selectedDate, null)
                  setOptionsHabit(null)
                }}
                className="w-full px-4 py-3.5 flex items-center gap-3 text-[15px] font-semibold text-white/70 hover:bg-white/5"
              >
                Clear Today&apos;s Log
              </button>
              <button
                type="button"
                onClick={() => {
                  deleteHabit(optionsHabit.id)
                  setOptionsHabit(null)
                }}
                className="w-full px-4 py-3.5 flex items-center gap-3 text-[15px] font-semibold text-rose-400 hover:bg-rose-500/10"
              >
                <Trash2 className="w-4.5 h-4.5" />
                Delete Habit
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Sharing Modal */}
      {showShareModal && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-end sm:items-center justify-center animate-fade-in"
          onClick={() => setShowShareModal(false)}
        >
          <div
            className="w-full max-w-[440px] rounded-t-[30px] sm:rounded-[30px] bg-[#141418] border border-white/12 p-6 pb-safe animate-sheet-up"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setShowShareModal(false)}
              className="w-10 h-10 rounded-full bg-white/10 flex items-center justify-center text-white mb-6"
            >
              <X className="w-5 h-5" />
            </button>
            <div className="flex flex-col items-center text-center">
              <div className="w-16 h-16 rounded-full bg-white/8 flex items-center justify-center mb-4">
                <Users className="w-8 h-8 text-white/70" />
              </div>
              <h2 className="text-2xl font-extrabold">Share Habits</h2>
              <p className="mt-2 text-sm text-white/55 max-w-[290px]">
                Share your daily progress snapshot with a friend to stay accountable together.
              </p>

              <div className="mt-5 text-xs text-white/45 space-y-2 text-left bg-[#1C1C22] border border-white/8 rounded-[20px] p-4 w-full">
                <p>1. Copy your daily Tracky progress card below and send it to a friend.</p>
                <p>2. Live two-way cloud sharing activates once Supabase sync is connected.</p>
              </div>

              <button
                type="button"
                onClick={copyShareSummary}
                className="mt-6 w-full h-14 rounded-full font-bold text-base text-white flex items-center justify-center gap-2 active:scale-[0.98] transition"
                style={{ backgroundColor: 'var(--accent)' }}
              >
                <Copy className="w-4.5 h-4.5" /> Share with Someone
              </button>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText('Join me on Tracky — let’s track our everyday habits together!')
                  showToast('Invite message copied!', 'success')
                  setShowShareModal(false)
                }}
                className="mt-3 w-full h-13 rounded-full font-bold text-base bg-[#232541] text-[#8E98FF] flex items-center justify-center gap-2 active:scale-[0.98] transition"
              >
                <Share2 className="w-4.5 h-4.5" /> Ask Someone to Share
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

function ToggleMenuRow({
  label,
  checked,
  icon,
  onClick,
}: {
  label: string
  checked: boolean
  icon: React.ReactNode
  onClick: () => void
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="w-full px-4 py-2.5 flex items-center justify-between hover:bg-white/6 text-left"
    >
      <div className="flex items-center gap-3">
        <span
          className={`w-6 h-6 rounded-full flex items-center justify-center ${
            checked ? 'bg-[#7682FF] text-white' : 'bg-white text-black'
          }`}
        >
          {icon}
        </span>
        <span className="text-[15px] font-semibold text-white">{label}</span>
      </div>
      {checked && <span className="text-[11px] font-bold text-[#7682FF]">ON</span>}
    </button>
  )
}
