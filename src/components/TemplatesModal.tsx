import { useMemo, useState } from 'react'
import { AlarmClock, Bell, ChevronRight, Heart, Hand, ListTodo, Search, Sparkles, X } from 'lucide-react'
import { EMOJI_CHOICES, HABIT_COLOR_LIST, HABIT_TEMPLATES } from '../data/templates'
import { useTracky } from '../state/store'
import type { Habit, HabitColorId, HabitKind, HabitMetric, HabitPriority, HabitTemplate } from '../types/tracky'
import { exportHabitSystemAlarm } from '../utils/calendarAlarm'
import { toDateKey } from '../utils/date'

interface TemplatesModalProps {
  onClose: () => void
  editingHabit?: Habit | null
}

const WEEK_LABELS = ['S', 'M', 'T', 'W', 'T', 'F', 'S']

export function TemplatesModal({ onClose, editingHabit = null }: TemplatesModalProps) {
  const { state, addHabit, updateHabit, triggerTestAlarm } = useTracky()
  const [kindTab, setKindTab] = useState<HabitKind>(editingHabit?.kind || 'good')
  const [search, setSearch] = useState('')
  const [mode, setMode] = useState<'templates' | 'editor'>(editingHabit ? 'editor' : 'templates')

  // Editor state
  const [name, setName] = useState(editingHabit?.name || '')
  const [emoji, setEmoji] = useState(editingHabit?.emoji || '✨')
  const [kind, setKind] = useState<HabitKind>(editingHabit?.kind || 'good')
  const [metric, setMetric] = useState<HabitMetric>(editingHabit?.metric || 'check')
  const [color, setColor] = useState<HabitColorId>(editingHabit?.color || 'teal')
  const [target, setTarget] = useState<string>(String(editingHabit?.target ?? 1))
  const [step, setStep] = useState<string>(String(editingHabit?.step ?? 1))
  const [unit, setUnit] = useState(editingHabit?.unit || 'time')
  const [scheduleDays, setScheduleDays] = useState<number[]>(
    editingHabit?.scheduleDays || [0, 1, 2, 3, 4, 5, 6],
  )
  const [groupId, setGroupId] = useState<string>(editingHabit?.groupId || '')
  const [priority, setPriority] = useState<HabitPriority>(editingHabit?.priority || 'none')
  const [reminderEnabled, setReminderEnabled] = useState<boolean>(
    editingHabit?.reminderEnabled ?? Boolean(editingHabit?.reminderTime),
  )
  const [reminderTime, setReminderTime] = useState(editingHabit?.reminderTime || '08:00')
  const [reminderAsAlarm, setReminderAsAlarm] = useState<boolean>(
    editingHabit?.reminderAsAlarm ?? false,
  )
  const [dueDate, setDueDate] = useState(editingHabit?.dueDate || toDateKey())
  const [notes, setNotes] = useState(editingHabit?.notes || '')

  const openEditorFromTemplate = (tpl?: HabitTemplate) => {
    if (tpl) {
      setName(tpl.name)
      setEmoji(tpl.emoji)
      setKind(tpl.kind)
      setMetric(tpl.metric)
      setColor(tpl.color)
      setTarget(String(tpl.target))
      setStep(String(tpl.step))
      setUnit(tpl.unit)
    } else {
      setName('')
      setEmoji(kindTab === 'health' ? '🏃' : kindTab === 'bad' ? '🚫' : kindTab === 'todo' ? '✅' : '✨')
      setKind(kindTab)
      setMetric('check')
      setColor(kindTab === 'bad' ? 'coral' : kindTab === 'health' ? 'emerald' : 'teal')
      setTarget('1')
      setStep('1')
      setUnit(kindTab === 'todo' ? 'task' : 'time')
    }
    setMode('editor')
  }

  const filteredTemplates = useMemo(() => {
    const q = search.trim().toLowerCase()
    return HABIT_TEMPLATES.filter((t) => {
      if (t.kind !== kindTab) return false
      if (!q) return true
      return t.name.toLowerCase().includes(q) || t.category.toLowerCase().includes(q)
    })
  }, [kindTab, search])

  const groupedTemplates = useMemo(() => {
    const map = new Map<string, HabitTemplate[]>()
    for (const tpl of filteredTemplates) {
      const list = map.get(tpl.category) || []
      list.push(tpl)
      map.set(tpl.category, list)
    }
    return Array.from(map.entries())
  }, [filteredTemplates])

  const toggleDay = (d: number) => {
    setScheduleDays((prev) => {
      if (prev.includes(d)) {
        if (prev.length === 1) return prev
        return prev.filter((x) => x !== d)
      }
      return [...prev, d].sort((a, b) => a - b)
    })
  }

  const handleSave = () => {
    const trimmed = name.trim()
    if (!trimmed) return
    const parsedTarget = metric === 'check' ? 1 : Math.max(0.1, Number(target) || 1)
    const parsedStep = metric === 'check' ? 1 : Math.max(0.1, Number(step) || 1)
    const payload = {
      name: trimmed,
      emoji,
      kind,
      metric,
      color,
      target: parsedTarget,
      step: parsedStep,
      unit: metric === 'timer' ? 'minutes' : unit.trim() || 'time',
      scheduleDays: kind === 'todo' ? [0, 1, 2, 3, 4, 5, 6] : scheduleDays,
      groupId: groupId || undefined,
      priority,
      reminderEnabled,
      reminderTime: reminderEnabled && reminderTime ? reminderTime : undefined,
      reminderAsAlarm: reminderEnabled ? reminderAsAlarm : false,
      dueDate: kind === 'todo' ? dueDate : undefined,
      notes: notes.trim() || undefined,
    }
    if (editingHabit) {
      updateHabit(editingHabit.id, payload)
    } else {
      addHabit(payload)
    }
    onClose()
  }

  const renderTrailingIcon = (k: HabitKind) => {
    if (k === 'health') return <Heart className="w-4 h-4 text-[#FF4E78] fill-[#FF4E78]" />
    if (k === 'bad') return <Hand className="w-4 h-4 text-[#FF5A5F] fill-[#FF5A5F]" />
    if (k === 'todo') return <ListTodo className="w-4 h-4 text-[#1A9CFF]" />
    return null
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-end sm:items-center justify-center animate-fade-in">
      <div className="w-full max-w-[460px] h-[94dvh] sm:h-[86dvh] bg-[#0F0F12] border-t sm:border border-white/12 rounded-t-[30px] sm:rounded-[30px] flex flex-col overflow-hidden animate-sheet-up">
        {/* Header */}
        <div className="pt-4 px-5 pb-3 flex items-center justify-between shrink-0">
          <button
            type="button"
            onClick={mode === 'editor' && !editingHabit ? () => setMode('templates') : onClose}
            className="w-10 h-10 rounded-full bg-white/10 flex items-center justify-center text-white active:scale-95 transition"
          >
            <X className="w-5 h-5" />
          </button>
          <h2 className="text-[18px] font-bold">
            {editingHabit ? 'Edit Habit' : mode === 'editor' ? 'New Habit' : 'Templates'}
          </h2>
          {mode === 'editor' ? (
            <button
              type="button"
              disabled={!name.trim()}
              onClick={handleSave}
              className="px-4 h-10 rounded-full font-bold text-sm text-white disabled:opacity-40 transition active:scale-95"
              style={{ backgroundColor: 'var(--accent)' }}
            >
              Save
            </button>
          ) : (
            <div className="w-10" />
          )}
        </div>

        {mode === 'templates' ? (
          <>
            {/* Segmented Tab Control: Good | Health | Bad | To-do */}
            <div className="px-5 pb-3 shrink-0">
              <div className="grid grid-cols-4 bg-[#1B1B20] p-1 rounded-full border border-white/8">
                {(['good', 'health', 'bad', 'todo'] as HabitKind[]).map((tab) => {
                  const active = kindTab === tab
                  const label = tab === 'todo' ? 'To-do' : tab.charAt(0).toUpperCase() + tab.slice(1)
                  return (
                    <button
                      key={tab}
                      type="button"
                      onClick={() => setKindTab(tab)}
                      className={`h-9 rounded-full text-[13.5px] font-semibold transition ${
                        active ? 'bg-[#36363E] text-white shadow' : 'text-white/55'
                      }`}
                    >
                      {label}
                    </button>
                  )
                })}
              </div>
            </div>

            {/* Templates Scroll Area */}
            <div className="flex-1 overflow-y-auto px-5 pb-4 space-y-5 no-scrollbar">
              {/* Create Custom Habit Row */}
              <button
                type="button"
                onClick={() => openEditorFromTemplate()}
                className="w-full h-16 rounded-[20px] bg-[#1A1A1F] hover:bg-[#222228] border border-white/8 px-4 flex items-center justify-between transition active:scale-[0.985]"
              >
                <div className="flex items-center gap-3.5">
                  <span className="w-9 h-9 rounded-full bg-emerald-500/20 flex items-center justify-center text-emerald-400">
                    <Sparkles className="w-5 h-5" />
                  </span>
                  <span className="text-[16px] font-bold text-white">
                    {kindTab === 'todo' ? 'Create a Custom To-Do' : 'Create a Custom Habit'}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  {renderTrailingIcon(kindTab)}
                  <ChevronRight className="w-5 h-5 text-white/35" />
                </div>
              </button>

              {groupedTemplates.map(([category, items]) => (
                <div key={category}>
                  <h3 className="text-sm font-semibold text-white/45 mb-2.5 px-1">{category}</h3>
                  <div className="rounded-[22px] bg-[#18181D] border border-white/8 divide-y divide-white/6 overflow-hidden">
                    {items.map((tpl) => (
                      <button
                        key={tpl.name}
                        type="button"
                        onClick={() => openEditorFromTemplate(tpl)}
                        className="w-full px-4 py-3.5 flex items-center justify-between hover:bg-white/4 transition active:bg-white/8 text-left"
                      >
                        <div className="flex items-center gap-3.5 min-w-0">
                          <span className="text-xl leading-none shrink-0">{tpl.emoji}</span>
                          <div className="min-w-0">
                            <div className="text-[15.5px] font-semibold text-white truncate">
                              {tpl.name}
                            </div>
                            {tpl.metric !== 'check' && (
                              <div className="text-xs text-white/45">
                                {tpl.target} {tpl.unit}
                              </div>
                            )}
                          </div>
                        </div>
                        <div className="flex items-center gap-2.5 shrink-0">
                          {renderTrailingIcon(tpl.kind)}
                          <ChevronRight className="w-4 h-4 text-white/30" />
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>

            {/* Bottom Search */}
            <div className="p-4 pt-2 pb-safe bg-[#0F0F12] border-t border-white/8 shrink-0">
              <div className="h-12 rounded-full bg-[#1C1C21] border border-white/10 px-4 flex items-center gap-2.5">
                <Search className="w-4.5 h-4.5 text-white/45" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search templates"
                  className="flex-1 bg-transparent text-[15px] text-white placeholder:text-white/38 outline-none"
                />
              </div>
            </div>
          </>
        ) : (
          /* CUSTOM HABIT EDITOR */
          <div className="flex-1 overflow-y-auto px-5 pb-safe space-y-5 no-scrollbar">
            {/* Name + Emoji preview */}
            <div className="rounded-[22px] bg-[#18181D] border border-white/8 p-4 space-y-4">
              <div className="flex items-center gap-3">
                <div className="w-14 h-14 rounded-[18px] bg-white/8 flex items-center justify-center text-3xl shrink-0">
                  {emoji}
                </div>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Habit name (e.g., Read a Book)"
                  className="flex-1 bg-transparent text-lg font-bold text-white placeholder:text-white/30 outline-none"
                  autoFocus
                />
              </div>
              <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-1">
                {EMOJI_CHOICES.map((em) => (
                  <button
                    key={em}
                    type="button"
                    onClick={() => setEmoji(em)}
                    className={`w-10 h-10 rounded-xl flex items-center justify-center text-xl shrink-0 transition ${
                      emoji === em ? 'bg-white/20 ring-2 ring-[#7682FF]' : 'bg-white/5 hover:bg-white/10'
                    }`}
                  >
                    {em}
                  </button>
                ))}
              </div>
            </div>

            {/* Color Picker */}
            <div>
              <label className="text-xs font-semibold uppercase tracking-wider text-white/45 px-1">
                Card Color
              </label>
              <div className="mt-2 grid grid-cols-5 gap-2.5">
                {HABIT_COLOR_LIST.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setColor(c.id)}
                    aria-label={c.label}
                    className={`h-11 rounded-[14px] transition active:scale-95 ${
                      color === c.id ? 'ring-2 ring-white ring-offset-2 ring-offset-[#0F0F12]' : ''
                    }`}
                    style={{ backgroundColor: c.solid }}
                  />
                ))}
              </div>
            </div>

            {/* Kind & Tracking Mode */}
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-[20px] bg-[#18181D] border border-white/8 p-3.5">
                <div className="text-xs font-semibold text-white/45 mb-2">Type</div>
                <select
                  value={kind}
                  onChange={(e) => setKind(e.target.value as HabitKind)}
                  className="w-full bg-[#24242B] text-white text-sm font-semibold rounded-xl px-3 py-2 outline-none"
                >
                  <option value="good">Good Habit</option>
                  <option value="health">Health</option>
                  <option value="bad">Bad (Quit)</option>
                  <option value="todo">One-time To-do</option>
                </select>
              </div>
              <div className="rounded-[20px] bg-[#18181D] border border-white/8 p-3.5">
                <div className="text-xs font-semibold text-white/45 mb-2">Tracking</div>
                <select
                  value={metric}
                  onChange={(e) => {
                    const m = e.target.value as HabitMetric
                    setMetric(m)
                    if (m === 'timer') {
                      setUnit('minutes')
                      if (Number(target) <= 1) setTarget('10')
                    }
                  }}
                  className="w-full bg-[#24242B] text-white text-sm font-semibold rounded-xl px-3 py-2 outline-none"
                >
                  <option value="check">Yes / No</option>
                  <option value="count">Count / Amount</option>
                  <option value="timer">Timer (mins)</option>
                </select>
              </div>
            </div>

            {/* Target & Step for Count/Timer */}
            {metric !== 'check' && (
              <div className="rounded-[20px] bg-[#18181D] border border-white/8 p-4 grid grid-cols-3 gap-3">
                <div>
                  <label className="text-xs text-white/45 font-medium">Goal</label>
                  <input
                    type="number"
                    step="0.25"
                    min="0.1"
                    value={target}
                    onChange={(e) => setTarget(e.target.value)}
                    className="mt-1 w-full bg-[#24242B] rounded-xl px-3 py-2 text-sm font-bold text-white outline-none"
                  />
                </div>
                <div>
                  <label className="text-xs text-white/45 font-medium">Step (+)</label>
                  <input
                    type="number"
                    step="0.25"
                    min="0.1"
                    value={step}
                    onChange={(e) => setStep(e.target.value)}
                    className="mt-1 w-full bg-[#24242B] rounded-xl px-3 py-2 text-sm font-bold text-white outline-none"
                  />
                </div>
                <div>
                  <label className="text-xs text-white/45 font-medium">Unit</label>
                  <input
                    type="text"
                    value={metric === 'timer' ? 'minutes' : unit}
                    disabled={metric === 'timer'}
                    onChange={(e) => setUnit(e.target.value)}
                    className="mt-1 w-full bg-[#24242B] rounded-xl px-3 py-2 text-sm font-bold text-white outline-none disabled:opacity-55"
                  />
                </div>
              </div>
            )}

            {/* Schedule Days OR Due Date */}
            {kind === 'todo' ? (
              <div className="rounded-[20px] bg-[#18181D] border border-white/8 p-4">
                <label className="text-xs font-semibold uppercase tracking-wider text-white/45">
                  Due Date
                </label>
                <input
                  type="date"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  className="mt-2 w-full bg-[#24242B] rounded-xl px-3 py-2.5 text-sm font-semibold text-white outline-none"
                />
              </div>
            ) : (
              <div className="rounded-[20px] bg-[#18181D] border border-white/8 p-4">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-xs font-semibold uppercase tracking-wider text-white/45">
                    Repeat Days
                  </span>
                  <button
                    type="button"
                    onClick={() => setScheduleDays([0, 1, 2, 3, 4, 5, 6])}
                    className="text-xs font-semibold"
                    style={{ color: 'var(--accent)' }}
                  >
                    Every day
                  </button>
                </div>
                <div className="grid grid-cols-7 gap-2">
                  {WEEK_LABELS.map((lbl, idx) => {
                    const active = scheduleDays.includes(idx)
                    return (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => toggleDay(idx)}
                        className="h-10 rounded-full text-sm font-bold transition active:scale-95"
                        style={{
                          backgroundColor: active ? 'var(--accent)' : '#25252C',
                          color: active ? '#FFFFFF' : 'rgba(255,255,255,0.45)',
                        }}
                      >
                        {lbl}
                      </button>
                    )
                  })}
                </div>
              </div>
            )}

            {/* Apple Reminders-style Priority */}
            <div className="rounded-[20px] bg-[#18181D] border border-white/8 p-4">
              <div className="text-xs font-semibold uppercase tracking-wider text-white/45 mb-2.5">
                Priority
              </div>
              <div className="grid grid-cols-4 gap-2">
                {([
                  { id: 'none', label: 'None', badge: '', color: 'rgba(255,255,255,0.6)' },
                  { id: 'low', label: 'Low', badge: '!', color: '#38BDF8' },
                  { id: 'medium', label: 'Med', badge: '!!', color: '#F59E0B' },
                  { id: 'high', label: 'High', badge: '!!!', color: '#FF5A5F' },
                ] as { id: HabitPriority; label: string; badge: string; color: string }[]).map((p) => {
                  const active = priority === p.id
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => setPriority(p.id)}
                      className="h-11 rounded-[14px] text-xs font-bold border transition active:scale-95 flex items-center justify-center gap-1"
                      style={{
                        backgroundColor: active ? 'var(--accent-soft)' : '#24242B',
                        borderColor: active ? 'var(--accent)' : 'rgba(255,255,255,0.06)',
                        color: active ? '#FFFFFF' : p.color,
                      }}
                    >
                      {p.badge && <span style={{ color: p.color }}>{p.badge}</span>}
                      <span>{p.label}</span>
                    </button>
                  )
                })}
              </div>
            </div>

            {/* Group */}
            <div className="rounded-[20px] bg-[#18181D] border border-white/8 p-3.5">
              <div className="text-xs font-semibold text-white/45 mb-2">Group</div>
              <select
                value={groupId}
                onChange={(e) => setGroupId(e.target.value)}
                className="w-full bg-[#24242B] text-white text-sm font-semibold rounded-xl px-3 py-2 outline-none"
              >
                <option value="">None</option>
                {state.groups.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.emoji} {g.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Task Reminder Clock + Alarm Option */}
            <div className="rounded-[20px] bg-[#18181D] border border-white/8 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <Bell className="w-4.5 h-4.5" style={{ color: 'var(--accent)' }} />
                  <div>
                    <div className="text-sm font-bold text-white">Task Reminder (Clock)</div>
                    <div className="text-[11px] text-white/45">Remind me at an exact time</div>
                  </div>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={reminderEnabled}
                  onClick={() => setReminderEnabled((v) => !v)}
                  className="w-12 h-7 rounded-full p-0.5 transition-colors shrink-0"
                  style={{ backgroundColor: reminderEnabled ? 'var(--accent)' : 'rgba(255,255,255,0.16)' }}
                >
                  <div
                    className={`w-6 h-6 rounded-full bg-white shadow transition-transform ${
                      reminderEnabled ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>

              {reminderEnabled && (
                <div className="pt-2 border-t border-white/8 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-white/65">Clock Time</span>
                    <input
                      type="time"
                      value={reminderTime}
                      onChange={(e) => setReminderTime(e.target.value)}
                      className="bg-[#24242B] text-white text-sm font-bold rounded-xl px-3 py-2 outline-none"
                    />
                  </div>

                  <button
                    type="button"
                    onClick={() => setReminderAsAlarm((v) => !v)}
                    className="w-full rounded-[14px] bg-[#24242B] px-3 py-2.5 flex items-center justify-between text-left"
                  >
                    <div className="flex items-center gap-2">
                      <AlarmClock
                        className={`w-4 h-4 ${reminderAsAlarm ? 'text-amber-300' : 'text-white/45'}`}
                      />
                      <div>
                        <div className="text-xs font-bold text-white">Ring as an Alarm</div>
                        <div className="text-[10.5px] text-white/45">
                          Full-screen ringing alarm with snooze
                        </div>
                      </div>
                    </div>
                    <span
                      className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${
                        reminderAsAlarm ? 'bg-amber-400/20 text-amber-300' : 'bg-white/8 text-white/45'
                      }`}
                    >
                      {reminderAsAlarm ? 'ALARM' : 'OFF'}
                    </span>
                  </button>

                  {reminderAsAlarm && (
                    <div className="space-y-2">
                      <button
                        type="button"
                        onClick={() =>
                          triggerTestAlarm({
                            id: editingHabit?.id || 'preview_alarm',
                            name: name.trim() || 'Sample Task',
                            emoji,
                            kind,
                            metric,
                            color,
                            target: Number(target) || 1,
                            step: Number(step) || 1,
                            unit,
                            scheduleDays,
                            priority,
                            reminderEnabled: true,
                            reminderTime,
                            reminderAsAlarm: true,
                            createdAt: toDateKey(),
                            order: 0,
                          })
                        }
                        className="w-full h-9 rounded-full bg-amber-500/20 border border-amber-400/35 text-xs font-bold text-amber-300 active:scale-95 transition"
                      >
                        ⏰ Preview In-App Alarm (Unmute iPhone)
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          exportHabitSystemAlarm({
                            id: editingHabit?.id || `habit_${Date.now()}`,
                            name: name.trim() || 'Tracky Habit',
                            emoji,
                            reminderTime,
                            scheduleDays,
                            priority,
                          })
                        }
                        className="w-full h-9 rounded-full bg-sky-500/20 border border-sky-400/35 text-xs font-bold text-sky-300 active:scale-95 transition"
                      >
                        📅 Add Real iPhone System Alert (.ics)
                      </button>
                    </div>
                  )}
                  {!reminderAsAlarm && (
                    <button
                      type="button"
                      onClick={() =>
                        exportHabitSystemAlarm({
                          id: editingHabit?.id || `habit_${Date.now()}`,
                          name: name.trim() || 'Tracky Habit',
                          emoji,
                          reminderTime,
                          scheduleDays,
                          priority,
                        })
                      }
                      className="w-full h-9 rounded-full bg-sky-500/20 border border-sky-400/35 text-xs font-bold text-sky-300 active:scale-95 transition"
                    >
                      📅 Add Real iPhone System Alert (.ics)
                    </button>
                  )}
                </div>
              )}
            </div>

            {/* Notes */}
            <div className="rounded-[20px] bg-[#18181D] border border-white/8 p-4">
              <label className="text-xs font-semibold uppercase tracking-wider text-white/45">
                Notes (Optional)
              </label>
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Why does this habit matter?"
                className="mt-2 w-full bg-transparent text-sm text-white placeholder:text-white/30 outline-none resize-none"
              />
            </div>

            <button
              type="button"
              disabled={!name.trim()}
              onClick={handleSave}
              className="w-full h-14 rounded-full font-bold text-[17px] text-white disabled:opacity-40 transition active:scale-[0.98] mb-4"
              style={{ backgroundColor: 'var(--accent)' }}
            >
              {editingHabit ? 'Save Changes' : 'Add Habit'}
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
