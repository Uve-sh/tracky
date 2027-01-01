import { useEffect, useState } from 'react'
import { Check, Pause, Play, RotateCcw, X } from 'lucide-react'
import { HABIT_COLORS } from '../data/templates'
import type { Habit } from '../types/tracky'
import { playChime } from '../utils/sound'

interface HabitTimerModalProps {
  habit: Habit
  initialMinutes: number
  soundsEnabled: boolean
  onSaveMinutes: (minutes: number) => void
  onClose: () => void
}

export function HabitTimerModal({
  habit,
  initialMinutes,
  soundsEnabled,
  onSaveMinutes,
  onClose,
}: HabitTimerModalProps) {
  const theme = HABIT_COLORS[habit.color] || HABIT_COLORS.teal
  const targetSec = Math.max(60, Math.round(habit.target * 60))
  const [elapsedSec, setElapsedSec] = useState(Math.round(initialMinutes * 60))
  const [running, setRunning] = useState(true)

  useEffect(() => {
    if (!running) return
    const id = window.setInterval(() => {
      setElapsedSec((prev) => {
        const next = prev + 1
        if (next === targetSec) {
          playChime('timer', soundsEnabled)
        }
        return next
      })
    }, 1000)
    return () => window.clearInterval(id)
  }, [running, targetSec, soundsEnabled])

  const remainingSec = Math.max(0, targetSec - elapsedSec)
  const pct = Math.min(100, (elapsedSec / targetSec) * 100)
  const r = 104
  const c = 2 * Math.PI * r
  const offset = c * (1 - pct / 100)

  const formatTime = (sec: number) => {
    const m = Math.floor(sec / 60)
    const s = sec % 60
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
  }

  const handleSave = () => {
    const mins = Math.round((elapsedSec / 60) * 100) / 100
    onSaveMinutes(mins)
    onClose()
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/92 backdrop-blur-xl flex flex-col justify-between p-6 pt-safe pb-safe animate-fade-in">
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={onClose}
          className="w-11 h-11 rounded-full bg-white/10 flex items-center justify-center text-white active:scale-95 transition"
        >
          <X className="w-5 h-5" />
        </button>
        <div className="text-center">
          <div className="text-xs font-semibold uppercase tracking-widest text-white/45">
            Timer Session
          </div>
          <div className="text-base font-bold text-white flex items-center justify-center gap-1.5">
            <span>{habit.emoji}</span> {habit.name}
          </div>
        </div>
        <div className="w-11" />
      </div>

      <div className="flex-1 flex flex-col items-center justify-center">
        <div className="relative w-64 h-64 flex items-center justify-center">
          <svg className="w-64 h-64 -rotate-90" viewBox="0 0 240 240">
            <circle cx="120" cy="120" r={r} fill="none" stroke="rgba(255,255,255,0.1)" strokeWidth="14" />
            <circle
              cx="120"
              cy="120"
              r={r}
              fill="none"
              stroke={theme.solid}
              strokeWidth="14"
              strokeLinecap="round"
              strokeDasharray={c}
              strokeDashoffset={offset}
              className="transition-all duration-300"
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-5xl font-extrabold tabular-nums tracking-tight">
              {formatTime(remainingSec > 0 ? remainingSec : elapsedSec)}
            </span>
            <span className="mt-2 text-xs font-semibold uppercase tracking-wider text-white/50">
              {remainingSec > 0 ? `${Math.round(pct)}% done` : 'Goal reached!'}
            </span>
          </div>
        </div>

        <div className="mt-10 flex items-center gap-5">
          <button
            type="button"
            onClick={() => setElapsedSec(0)}
            className="w-14 h-14 rounded-full bg-white/10 flex items-center justify-center text-white active:scale-95 transition"
            aria-label="Reset timer"
          >
            <RotateCcw className="w-5 h-5" />
          </button>
          <button
            type="button"
            onClick={() => setRunning((r) => !r)}
            className="w-20 h-20 rounded-full flex items-center justify-center text-white shadow-2xl active:scale-95 transition"
            style={{ backgroundColor: theme.solid }}
            aria-label={running ? 'Pause' : 'Resume'}
          >
            {running ? <Pause className="w-8 h-8 fill-white" /> : <Play className="w-8 h-8 fill-white ml-1" />}
          </button>
          <button
            type="button"
            onClick={() => {
              onSaveMinutes(habit.target)
              onClose()
            }}
            className="w-14 h-14 rounded-full bg-white text-black flex items-center justify-center active:scale-95 transition"
            aria-label="Complete habit"
          >
            <Check className="w-6 h-6" strokeWidth={3} />
          </button>
        </div>
      </div>

      <button
        type="button"
        onClick={handleSave}
        className="w-full h-14 rounded-full font-bold text-base text-white active:scale-[0.98] transition"
        style={{ backgroundColor: 'var(--accent)' }}
      >
        Save Progress ({formatTime(elapsedSec)})
      </button>
    </div>
  )
}
