import { AlarmClock, Bell, Check, Flame, Play, Plus, SkipForward, X } from 'lucide-react'
import { HABIT_COLORS } from '../data/templates'
import type { Habit, HabitDayEntry } from '../types/tracky'
import { formatProgressValue, getScheduleLabel } from '../utils/date'

interface HabitCardProps {
  habit: Habit
  entry?: HabitDayEntry
  streak: number
  progressView?: boolean
  reorderMode?: boolean
  onPrimaryAction: () => void
  onOpenOptions: () => void
  onMoveUp?: () => void
  onMoveDown?: () => void
  isFirst?: boolean
  isLast?: boolean
}

export function HabitCard({
  habit,
  entry,
  streak,
  progressView = false,
  reorderMode = false,
  onPrimaryAction,
  onOpenOptions,
  onMoveUp,
  onMoveDown,
  isFirst,
  isLast,
}: HabitCardProps) {
  const theme = HABIT_COLORS[habit.color] || HABIT_COLORS.teal
  const isCompleted = entry?.status === 'completed'
  const isSkipped = entry?.status === 'skipped'
  const isFailed = entry?.status === 'failed'
  const value = entry?.value ?? 0
  const pct = habit.target > 0 ? Math.min(100, Math.round((value / habit.target) * 100)) : isCompleted ? 100 : 0

  const subtitleBase = getScheduleLabel(habit)
  const subtitle =
    habit.metric === 'check'
      ? isSkipped
        ? `${subtitleBase} · Skipped`
        : isFailed
          ? `${subtitleBase} · Failed`
          : subtitleBase
      : `${subtitleBase}, ${formatProgressValue(value, habit.target, habit.unit)}`

  // SVG progress ring geometry for count/timer action buttons
  const ringRadius = 21
  const ringCirc = 2 * Math.PI * ringRadius
  const ringOffset = ringCirc * (1 - pct / 100)

  return (
    <div
      onClick={reorderMode ? undefined : onOpenOptions}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (!reorderMode && (e.key === 'Enter' || e.key === ' ')) {
          e.preventDefault()
          onOpenOptions()
        }
      }}
      className={`relative w-full min-h-[84px] rounded-[22px] overflow-hidden border transition-all duration-300 select-none ${
        reorderMode ? '' : 'cursor-pointer active:scale-[0.985]'
      }`}
      style={{
        backgroundColor: isCompleted
          ? theme.solid
          : isFailed
            ? 'rgba(72, 18, 24, 0.72)'
            : isSkipped
              ? 'rgba(30, 30, 36, 0.78)'
              : theme.bgTint,
        borderColor: isCompleted
          ? theme.solid
          : isFailed
            ? 'rgba(255, 90, 95, 0.55)'
            : isSkipped
              ? 'rgba(255, 255, 255, 0.14)'
              : theme.borderTint,
      }}
    >
      {/* Left-to-right partial fill bar (like Read a Book 13/20 pages) */}
      {!isCompleted && !isFailed && !isSkipped && pct > 0 && (
        <div
          className="absolute inset-y-0 left-0 transition-all duration-500 ease-out rounded-r-[18px]"
          style={{ width: `${pct}%`, backgroundColor: theme.solid, opacity: 0.92 }}
        />
      )}

      <div className="relative z-10 px-4 py-3.5 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3.5 min-w-0 flex-1">
          {/* Emoji + optional top-left streak badge */}
          <div className="relative w-10 h-10 flex items-center justify-center shrink-0">
            {streak > 0 && (
              <span
                className={`absolute -top-2.5 -left-2 flex items-center gap-0.5 text-[11px] font-extrabold tabular-nums ${
                  isCompleted ? 'text-white' : 'text-white/90'
                }`}
              >
                <Flame
                  className={`w-3 h-3 ${isCompleted ? 'fill-white text-white' : 'fill-amber-400 text-amber-400'}`}
                />
                {streak}
              </span>
            )}
            <span className="text-[28px] leading-none">{habit.emoji}</span>
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5 min-w-0">
              {habit.priority && habit.priority !== 'none' && (
                <span
                  className="text-[12px] font-black tracking-tighter shrink-0"
                  style={{
                    color: isCompleted
                      ? '#FFFFFF'
                      : habit.priority === 'high'
                        ? '#FF5A5F'
                        : habit.priority === 'medium'
                          ? '#F59E0B'
                          : '#38BDF8',
                  }}
                >
                  {habit.priority === 'high' ? '!!!' : habit.priority === 'medium' ? '!!' : '!'}
                </span>
              )}
              <span
                className={`text-[18px] font-bold leading-tight truncate ${
                  isSkipped ? 'text-white/60 line-through' : 'text-white'
                }`}
              >
                {habit.name}
              </span>
            </div>
            <div
              className={`text-[13.5px] font-medium mt-0.5 flex items-center gap-2 truncate ${
                isCompleted ? 'text-white/90' : 'text-white/68'
              }`}
            >
              <span className="truncate">{subtitle}</span>
              {habit.reminderTime && (habit.reminderEnabled ?? true) && (
                <span
                  className={`inline-flex items-center gap-0.5 text-[11px] font-bold shrink-0 px-1.5 py-0.5 rounded-full ${
                    isCompleted ? 'bg-white/20 text-white' : 'bg-white/10 text-white/80'
                  }`}
                >
                  {habit.reminderAsAlarm ? (
                    <AlarmClock className="w-2.5 h-2.5" />
                  ) : (
                    <Bell className="w-2.5 h-2.5" />
                  )}
                  {habit.reminderTime}
                </span>
              )}
            </div>

            {progressView && habit.metric !== 'check' && (
              <div className="mt-2 h-1.5 w-full rounded-full bg-black/25 overflow-hidden">
                <div
                  className="h-full rounded-full bg-white/90 transition-all duration-300"
                  style={{ width: `${pct}%` }}
                />
              </div>
            )}
          </div>
        </div>

        {/* Right Action Button or Reorder Controls */}
        {reorderMode ? (
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              disabled={isFirst}
              onClick={(e) => {
                e.stopPropagation()
                onMoveUp?.()
              }}
              className="w-9 h-9 rounded-full bg-white/12 text-white font-bold disabled:opacity-25 active:scale-95 transition"
              aria-label="Move up"
            >
              ↑
            </button>
            <button
              type="button"
              disabled={isLast}
              onClick={(e) => {
                e.stopPropagation()
                onMoveDown?.()
              }}
              className="w-9 h-9 rounded-full bg-white/12 text-white font-bold disabled:opacity-25 active:scale-95 transition"
              aria-label="Move down"
            >
              ↓
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation()
              onPrimaryAction()
            }}
            aria-label={isCompleted ? `Undo ${habit.name}` : `Complete ${habit.name}`}
            className="relative w-12 h-12 rounded-full flex items-center justify-center shrink-0 transition active:scale-90"
          >
            {isCompleted ? (
              <div className="w-12 h-12 rounded-full bg-white flex items-center justify-center shadow-md animate-check-bounce">
                <Check className="w-6 h-6" style={{ color: theme.solid }} strokeWidth={3.2} />
              </div>
            ) : isFailed ? (
              <div className="w-12 h-12 rounded-full bg-[#FF5A5F]/20 border-[3px] border-[#FF5A5F] flex items-center justify-center">
                <X className="w-6 h-6 text-[#FF5A5F]" strokeWidth={2.8} />
              </div>
            ) : isSkipped ? (
              <div className="w-12 h-12 rounded-full bg-white/10 border-[3px] border-white/30 flex items-center justify-center">
                <SkipForward className="w-5 h-5 text-white/75" strokeWidth={2.4} />
              </div>
            ) : (
              <>
                <svg className="absolute inset-0 w-12 h-12 -rotate-90" viewBox="0 0 48 48">
                  <circle
                    cx="24"
                    cy="24"
                    r={ringRadius}
                    fill="rgba(0,0,0,0.32)"
                    stroke={theme.solid}
                    strokeOpacity={pct > 0 ? 0.3 : 0.45}
                    strokeWidth="4.5"
                  />
                  {pct > 0 && (
                    <circle
                      cx="24"
                      cy="24"
                      r={ringRadius}
                      fill="none"
                      stroke="#FFFFFF"
                      strokeWidth="4.5"
                      strokeLinecap="round"
                      strokeDasharray={ringCirc}
                      strokeDashoffset={ringOffset}
                      className="transition-all duration-300"
                    />
                  )}
                </svg>
                {habit.metric === 'timer' ? (
                  <Play className="relative z-10 w-5 h-5 text-white fill-white ml-0.5" />
                ) : (
                  <Plus className="relative z-10 w-6 h-6 text-white" strokeWidth={2.8} />
                )}
              </>
            )}
          </button>
        )}
      </div>
    </div>
  )
}
