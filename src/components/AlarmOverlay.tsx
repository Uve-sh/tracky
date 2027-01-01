import { useEffect } from 'react'
import { AlarmClock, Check, Clock, X } from 'lucide-react'
import { HABIT_COLORS } from '../data/templates'
import type { Habit } from '../types/tracky'
import { startAlarmSound, stopAlarmSound } from '../utils/sound'

interface AlarmOverlayProps {
  habit: Habit
  volume: number
  onComplete: () => void
  onSnooze: () => void
  onDismiss: () => void
}

export function AlarmOverlay({
  habit,
  volume,
  onComplete,
  onSnooze,
  onDismiss,
}: AlarmOverlayProps) {
  const theme = HABIT_COLORS[habit.color] || HABIT_COLORS.indigo

  useEffect(() => {
    startAlarmSound(volume)
    return () => {
      stopAlarmSound()
    }
  }, [volume])

  const nowStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })

  return (
    <div className="fixed inset-0 z-[80] bg-black/96 backdrop-blur-2xl flex flex-col items-center justify-between p-6 pt-safe pb-safe animate-fade-in">
      <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.2em] text-amber-300 mt-4">
        <AlarmClock className="w-4 h-4 animate-bounce" />
        Tracky Task Alarm
      </div>

      <div className="flex flex-col items-center text-center">
        <div className="relative w-44 h-44 flex items-center justify-center">
          <div
            className="absolute inset-0 rounded-full opacity-30 animate-ping"
            style={{ backgroundColor: theme.solid }}
          />
          <div
            className="absolute inset-3 rounded-full border-2 opacity-65 animate-pulse"
            style={{ borderColor: theme.solid }}
          />
          <div
            className="relative w-28 h-28 rounded-full flex items-center justify-center text-5xl shadow-2xl"
            style={{ backgroundColor: theme.solid }}
          >
            {habit.emoji}
          </div>
        </div>

        <div className="mt-6 text-5xl font-extrabold tabular-nums tracking-tight text-white">
          {habit.reminderTime || nowStr}
        </div>
        <h2 className="mt-3 text-2xl font-extrabold text-white">{habit.name}</h2>
        <p className="mt-1.5 text-sm text-white/55">
          {habit.priority === 'high'
            ? '!!! High priority task'
            : habit.priority === 'medium'
              ? '!! Medium priority task'
              : 'Time to show up for yourself.'}
        </p>
      </div>

      <div className="w-full max-w-[360px] space-y-3">
        <button
          type="button"
          onClick={() => {
            stopAlarmSound()
            onComplete()
          }}
          className="w-full h-14 rounded-full font-bold text-base text-white flex items-center justify-center gap-2 active:scale-[0.98] transition shadow-xl"
          style={{ backgroundColor: theme.solid }}
        >
          <Check className="w-5 h-5" strokeWidth={3} /> Complete Now
        </button>

        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => {
              stopAlarmSound()
              onSnooze()
            }}
            className="h-13 rounded-full bg-white/10 border border-white/15 font-bold text-sm text-white flex items-center justify-center gap-1.5 active:scale-95 transition"
          >
            <Clock className="w-4 h-4" /> Snooze 5m
          </button>
          <button
            type="button"
            onClick={() => {
              stopAlarmSound()
              onDismiss()
            }}
            className="h-13 rounded-full bg-white/6 border border-white/10 font-bold text-sm text-white/70 flex items-center justify-center gap-1.5 active:scale-95 transition"
          >
            <X className="w-4 h-4" /> Dismiss
          </button>
        </div>
      </div>
    </div>
  )
}
