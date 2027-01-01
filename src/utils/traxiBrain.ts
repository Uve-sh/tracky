import type {
  Challenge,
  DayStatus,
  Habit,
  HabitColorId,
  HabitKind,
  HabitMetric,
  TrackyState,
} from '../types/tracky'
import {
  getBestStreak,
  getDayCompletionPercent,
  getHabitStreak,
  getOverallDailyStreak,
  isHabitScheduledOn,
  toDateKey,
} from './date'

export interface TraxiActions {
  addHabit: (input: Omit<Habit, 'id' | 'createdAt' | 'order'>) => Habit
  deleteHabit: (id: string) => void
  archiveHabit: (id: string, archived: boolean) => void
  setHabitDayStatus: (habitId: string, dateKey: string, status: DayStatus | null, note?: string) => void
  incrementHabitValue: (habitId: string, dateKey: string, delta?: number) => void
  addChallenge: (input: Omit<Challenge, 'id'>) => void
  rememberTraxiFact: (fact: string) => void
  forgetTraxiFact: (fact: string) => void
}

export interface TraxiReply {
  text: string
  actionSummary?: string
  suggestions?: string[]
}

const KEYWORD_META: { match: RegExp; emoji: string; color: HabitColorId; kind: HabitKind; metric?: HabitMetric; unit?: string; target?: number; step?: number }[] = [
  { match: /water|hydrat/i, emoji: '💧', color: 'blue', kind: 'health', metric: 'count', unit: 'litres', target: 2, step: 0.25 },
  { match: /read|book/i, emoji: '📖', color: 'indigo', kind: 'good', metric: 'count', unit: 'pages', target: 20, step: 5 },
  { match: /meditat|breath|calm/i, emoji: '🧘', color: 'magenta', kind: 'good', metric: 'timer', unit: 'minutes', target: 10, step: 1 },
  { match: /run|jog/i, emoji: '🏃', color: 'amber', kind: 'health', metric: 'count', unit: 'km', target: 5, step: 1 },
  { match: /walk|step/i, emoji: '🚶', color: 'emerald', kind: 'health', metric: 'count', unit: 'steps', target: 8000, step: 1000 },
  { match: /gym|workout|lift|exercise|train/i, emoji: '💪', color: 'indigo', kind: 'health', metric: 'timer', unit: 'minutes', target: 45, step: 15 },
  { match: /stretch|yoga/i, emoji: '🧘', color: 'teal', kind: 'health', metric: 'timer', unit: 'minutes', target: 10, step: 1 },
  { match: /sleep|bed/i, emoji: '😴', color: 'indigo', kind: 'health', metric: 'check' },
  { match: /vitamin|pill|med/i, emoji: '💊', color: 'gold', kind: 'health', metric: 'check' },
  { match: /journal|write|diary/i, emoji: '✍️', color: 'indigo', kind: 'good', metric: 'timer', unit: 'minutes', target: 10, step: 5 },
  { match: /study|code|work|focus|deep/i, emoji: '🧠', color: 'cyan', kind: 'good', metric: 'timer', unit: 'minutes', target: 45, step: 15 },
  { match: /no |don't |quit |stop |sugar|snack|smoke|doomscroll|phone/i, emoji: '🚫', color: 'coral', kind: 'bad', metric: 'check' },
  { match: /buy|pay|call|email|file|renew|clean|grocer/i, emoji: '✅', color: 'blue', kind: 'todo', metric: 'check' },
]

function normalize(s: string) {
  return s.toLowerCase().replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim()
}

function findMatchingHabit(query: string, habits: Habit[]): Habit | null {
  const q = normalize(query)
  if (!q) return null
  const active = habits.filter((h) => !h.archived)

  // Exact match first
  const exact = active.find((h) => normalize(h.name) === q)
  if (exact) return exact

  // Substring match
  const sub = active.find((h) => normalize(h.name).includes(q) || q.includes(normalize(h.name)))
  if (sub) return sub

  // Token overlap score
  const qWords = q.split(' ').filter((w) => w.length > 2)
  let best: { h: Habit; score: number } | null = null
  for (const h of active) {
    const hWords = normalize(h.name).split(' ').filter((w) => w.length > 2)
    const overlap = qWords.filter((w) => hWords.some((hw) => hw.includes(w) || w.includes(hw))).length
    if (overlap > 0 && (!best || overlap > best.score)) {
      best = { h, score: overlap }
    }
  }
  return best?.h || null
}

function capitalizeTitle(raw: string): string {
  return raw
    .trim()
    .split(/\s+/)
    .map((w) => (w ? w[0].toUpperCase() + w.slice(1) : ''))
    .join(' ')
}

function inferHabitMeta(name: string, explicitKind?: HabitKind) {
  const found = KEYWORD_META.find((m) => m.match.test(name))
  return {
    emoji: found?.emoji || (explicitKind === 'bad' ? '🚫' : explicitKind === 'todo' ? '✅' : '✨'),
    color: found?.color || (explicitKind === 'bad' ? 'coral' : explicitKind === 'health' ? 'emerald' : 'teal'),
    kind: explicitKind || found?.kind || 'good',
    metric: found?.metric || 'check',
    unit: found?.unit || 'time',
    target: found?.target || 1,
    step: found?.step || 1,
  }
}

export function buildTraxiGreeting(state: TrackyState): TraxiReply {
  const name = state.onboarding.name || 'friend'
  const today = toDateKey()
  const scheduled = state.habits.filter((h) => isHabitScheduledOn(h, today))
  const done = scheduled.filter((h) => state.logs[h.id]?.[today]?.status === 'completed')
  const remaining = scheduled.length - done.length
  const pct = getDayCompletionPercent(scheduled, state.logs, today)

  const line =
    remaining === 0 && scheduled.length > 0
      ? `You crushed all ${scheduled.length} habits today (${pct}%)! Ask me to add a new goal or start a challenge.`
      : `Today you've completed ${done.length}/${scheduled.length} habits (${pct}%). ${remaining} left — want me to tick one off or help plan your day?`

  return {
    text: `Hey ${name}! I'm Traxi — I remember your whole Tracky progress, contract, and goals.\n\n${line}`,
    suggestions: [
      'What did I miss today?',
      'Tick off my next habit',
      "How's my streak?",
      'Add a habit Read 20 pages',
    ],
  }
}

export function processTraxiInput(
  rawInput: string,
  state: TrackyState,
  actions: TraxiActions,
): TraxiReply {
  const text = rawInput.trim()
  const lower = text.toLowerCase()
  const today = toDateKey()
  const name = state.onboarding.name || 'friend'
  const activeHabits = state.habits.filter((h) => !h.archived)
  const scheduledToday = activeHabits.filter((h) => isHabitScheduledOn(h, today))
  const doneToday = scheduledToday.filter((h) => state.logs[h.id]?.[today]?.status === 'completed')
  const pendingToday = scheduledToday.filter((h) => state.logs[h.id]?.[today]?.status !== 'completed')
  const overallStreak = getOverallDailyStreak(activeHabits, state.logs, state.vacations, today)
  const bestStreak = getBestStreak(activeHabits, state.logs, state.vacations, 120)
  const todayPct = getDayCompletionPercent(scheduledToday, state.logs, today)

  // 1. MEMORY: Remember / Forget / Recall
  const rememberMatch = text.match(/^(?:please\s+)?remember(?:\s+that)?\s+(.+)$/i)
  if (rememberMatch) {
    const fact = rememberMatch[1].trim()
    actions.rememberTraxiFact(fact)
    return {
      text: `Got it, ${name}! I'll remember: "${fact}"`,
      actionSummary: `Saved to Traxi's memory`,
      suggestions: ['What do you remember?', 'What did I miss today?'],
    }
  }

  const forgetMatch = text.match(/^forget(?:\s+about)?\s+(.+)$/i)
  if (forgetMatch) {
    const needle = forgetMatch[1].trim().toLowerCase()
    const target = state.traxi.facts.find((f) => f.toLowerCase().includes(needle))
    if (target) {
      actions.forgetTraxiFact(target)
      return {
        text: `Done — I forgot "${target}".`,
        actionSummary: 'Removed from memory',
        suggestions: ['What do you remember?'],
      }
    }
    return { text: `I couldn't find a saved note matching "${forgetMatch[1]}".` }
  }

  if (/what do you remember|my notes|my memory|what do you know about me/.test(lower)) {
    const profileBits = [
      `Name: ${name}`,
      state.onboarding.mood ? `Check-in mood: ${state.onboarding.mood}` : null,
      state.onboarding.sleepHours ? `Sleep: ${state.onboarding.sleepHours}` : null,
      state.onboarding.energyType ? `Energy rhythm: ${state.onboarding.energyType}` : null,
      state.onboarding.goals.length ? `Goals: ${state.onboarding.goals.join(', ')}` : null,
      `Contract: ${state.contract.signed ? 'Signed' : 'Not signed'} (${state.contract.points.length} promises, daily reminder at ${state.contract.dailyReminderTime})`,
    ].filter(Boolean)

    const factBlock = state.traxi.facts.length
      ? `\n\nNotes you asked me to remember:\n${state.traxi.facts.map((f) => `• ${f}`).join('\n')}`
      : `\n\nTip: say "Remember that I work out at 6pm" and I'll keep it forever.`

    return {
      text: `Here's everything I remember about you:\n${profileBits.map((b) => `• ${b}`).join('\n')}${factBlock}`,
      suggestions: ['Check my contract', "How's my streak?", 'What did I miss today?'],
    }
  }

  // 2. AUTOMATION: Complete ALL pending habits
  if (/(tick|check|mark|complete|finish)\s+(all|everything|every habit)/.test(lower)) {
    if (!pendingToday.length) {
      return {
        text: `Every scheduled habit for today is already ticked off, ${name}! 🎉`,
        suggestions: ["How's my streak?", 'Start a 7 day challenge'],
      }
    }
    for (const h of pendingToday) {
      actions.setHabitDayStatus(h.id, today, 'completed')
    }
    return {
      text: `Boom! I ticked off all ${pendingToday.length} remaining habits for today:\n${pendingToday.map((h) => `• ${h.emoji} ${h.name}`).join('\n')}\n\nYou're at 100%!`,
      actionSummary: `Completed ${pendingToday.length} habits`,
      suggestions: ["How's my streak?", 'Check my contract'],
    }
  }

  // 3. AUTOMATION: Tick off "next" pending habit
  if (/(tick|check|mark|complete|finish)\s+(off\s+)?(my\s+)?next/.test(lower)) {
    const next = pendingToday[0]
    if (!next) {
      return {
        text: `Nothing left to tick off today — you hit 100%! Want to add a quick habit or task?`,
        suggestions: ['Add a todo Review tomorrow', "How's my streak?"],
      }
    }
    actions.setHabitDayStatus(next.id, today, 'completed')
    return {
      text: `Done! I ticked off ${next.emoji} **${next.name}** for today. ${pendingToday.length - 1} left.`,
      actionSummary: `Completed ${next.name}`,
      suggestions: pendingToday.length > 1 ? ['Tick off my next habit', 'What did I miss today?'] : ["How's my streak?"],
    }
  }

  // 4. AUTOMATION: Increment measurable habit ("add 5 pages to read", "log 0.5 water")
  const incMatch = text.match(/^(?:add|log)\s+(\d+(?:\.\d+)?)\s*(?:pages?|litres?|liters?|l|ml|km|mins?|minutes?|steps?|glasses?|times?)?\s*(?:to|of|for)?\s+(.+)$/i)
  if (incMatch && !/^add\s+(?:a\s+)?(?:habit|task|todo|to-do)/i.test(text)) {
    const amt = Number(incMatch[1])
    const habit = findMatchingHabit(incMatch[2], activeHabits)
    if (habit && !Number.isNaN(amt) && amt > 0) {
      actions.incrementHabitValue(habit.id, today, amt)
      const prevVal = state.logs[habit.id]?.[today]?.value || 0
      const nextVal = Math.round((prevVal + amt) * 100) / 100
      return {
        text: `Logged +${amt} ${habit.unit} on ${habit.emoji} **${habit.name}** (${nextVal}/${habit.target} ${habit.unit}).`,
        actionSummary: `Logged +${amt} on ${habit.name}`,
        suggestions: ['What did I miss today?', "How's my streak?"],
      }
    }
  }

  // 5. AUTOMATION: Start a challenge
  const chalMatch = text.match(/challenge.*?(?:for\s+)?(\d+)\s*days?\s*(?:for|of|on)?\s*(.+)?$/i) || text.match(/(\d+)[\s-]day\s+challenge\s*(?:for|of|on)?\s*(.+)?$/i)
  if (chalMatch) {
    const days = Math.max(1, Math.min(365, Number(chalMatch[1]) || 7))
    const h = chalMatch[2] ? findMatchingHabit(chalMatch[2], activeHabits) : activeHabits[0]
    if (h) {
      actions.addChallenge({
        title: `${days}-Day ${h.name}`,
        emoji: h.emoji,
        habitIds: [h.id],
        durationDays: days,
        startDate: today,
        color: h.color,
      })
      return {
        text: `Challenge launched! **${days}-Day ${h.name}** ${h.emoji} starts today. Check the Goals tab to track your badge.`,
        actionSummary: `Created ${days}-day challenge`,
        suggestions: ['What did I miss today?', "How's my streak?"],
      }
    }
  }

  // 6. AUTOMATION: Create a new habit or to-do
  const createMatch = text.match(/^(?:please\s+)?(?:add|create|make|new|start\s+tracking)\s+(?:a\s+|an\s+)?(?:(good|health|bad|todo|to-do|task)\s+)?(?:habit\s+|task\s+|to-do\s+|todo\s+)?(.+)$/i)
  if (
    createMatch &&
    !/challenge/i.test(text) &&
    !/^add\s+\d+/i.test(text) &&
    !/remember/i.test(text)
  ) {
    const rawKind = createMatch[1]?.toLowerCase()
    const explicitKind: HabitKind | undefined =
      rawKind === 'todo' || rawKind === 'to-do' || rawKind === 'task'
        ? 'todo'
        : rawKind === 'health' || rawKind === 'bad' || rawKind === 'good'
          ? rawKind
          : undefined

    let rawName = createMatch[2].trim().replace(/^(?:called|named)\s+/i, '')
    let customTarget: number | undefined
    let customUnit: string | undefined
    let customMetric: HabitMetric | undefined

    // Parse inline target like "Meditate 15 minutes" or "Read 20 pages" or "Drink 2 litres water"
    const numMatch = rawName.match(/(\d+(?:\.\d+)?)\s*(minutes?|mins?|min|pages?|litres?|liters?|l|km|steps?|hours?|hrs?)/i)
    if (numMatch) {
      customTarget = Number(numMatch[1])
      const u = numMatch[2].toLowerCase()
      if (u.startsWith('min')) {
        customMetric = 'timer'
        customUnit = 'minutes'
      } else if (u.startsWith('page')) {
        customMetric = 'count'
        customUnit = 'pages'
      } else if (u === 'l' || u.startsWith('lit')) {
        customMetric = 'count'
        customUnit = 'litres'
      } else if (u === 'km') {
        customMetric = 'count'
        customUnit = 'km'
      } else if (u.startsWith('step')) {
        customMetric = 'count'
        customUnit = 'steps'
      } else if (u.startsWith('h')) {
        customMetric = 'count'
        customUnit = 'hours'
      }
      rawName = rawName.replace(numMatch[0], '').replace(/\s+/g, ' ').trim() || capitalizeTitle(numMatch[2])
    }

    const cleanName = capitalizeTitle(rawName.replace(/[.,!]+$/, ''))
    if (cleanName.length >= 2) {
      const meta = inferHabitMeta(cleanName, explicitKind)
      const created = actions.addHabit({
        name: cleanName,
        emoji: meta.emoji,
        kind: meta.kind,
        metric: customMetric || meta.metric,
        color: meta.color,
        target: customTarget || meta.target,
        step: customTarget ? (customMetric === 'timer' ? 1 : meta.step) : meta.step,
        unit: customUnit || meta.unit,
        scheduleDays: [0, 1, 2, 3, 4, 5, 6],
        dueDate: meta.kind === 'todo' ? today : undefined,
      })
      return {
        text: `Added ${created.emoji} **${created.name}** (${created.metric === 'check' ? 'Daily check-off' : `${created.target} ${created.unit}`}). Want me to tick it off or adjust it?`,
        actionSummary: `Created "${created.name}"`,
        suggestions: [`Tick off ${created.name}`, 'What did I miss today?'],
      }
    }
  }

  // 7. AUTOMATION: Archive or Delete habit
  const archMatch = text.match(/^(?:archive|pause|hide)\s+(?:my\s+)?(?:habit\s+)?(.+)$/i)
  if (archMatch) {
    const h = findMatchingHabit(archMatch[1], activeHabits)
    if (h) {
      actions.archiveHabit(h.id, true)
      return {
        text: `Moved ${h.emoji} **${h.name}** to Archived Habits. You can restore it anytime under Settings.`,
        actionSummary: `Archived ${h.name}`,
        suggestions: ['What did I miss today?'],
      }
    }
  }

  const delMatch = text.match(/^(?:delete|remove)\s+(?:my\s+)?(?:habit\s+|task\s+)?(.+)$/i)
  if (delMatch) {
    const h = findMatchingHabit(delMatch[1], activeHabits)
    if (h) {
      actions.deleteHabit(h.id)
      return {
        text: `Deleted ${h.emoji} **${h.name}**.`,
        actionSummary: `Deleted ${h.name}`,
        suggestions: ['What did I miss today?'],
      }
    }
  }

  // 8. AUTOMATION: Skip / Fail / Uncheck habit
  const skipMatch = text.match(/^skip\s+(?:my\s+)?(.+)$/i)
  if (skipMatch) {
    const h = findMatchingHabit(skipMatch[1], activeHabits)
    if (h) {
      actions.setHabitDayStatus(h.id, today, 'skipped')
      return {
        text: `Marked ${h.emoji} **${h.name}** as skipped today — streak safe.`,
        actionSummary: `Skipped ${h.name}`,
        suggestions: ['What did I miss today?'],
      }
    }
  }

  const uncheckMatch = text.match(/^(?:uncheck|untick|undo|unmark|reset)\s+(?:my\s+)?(.+)$/i)
  if (uncheckMatch) {
    const h = findMatchingHabit(uncheckMatch[1], activeHabits)
    if (h) {
      actions.setHabitDayStatus(h.id, today, null)
      return {
        text: `Cleared today's check-off for ${h.emoji} **${h.name}**.`,
        actionSummary: `Unchecked ${h.name}`,
        suggestions: ['What did I miss today?'],
      }
    }
  }

  // 9. AUTOMATION: Tick / Complete specific habit
  const completeMatch = text.match(/^(?:tick\s+off|tick|check\s+off|check|mark|complete|finish|did|done\s+with|i\s+finished|i\s+did)\s+(?:my\s+)?(.+?)(?:\s+done|\s+today|\s+complete)?$/i)
  if (completeMatch) {
    const h = findMatchingHabit(completeMatch[1], activeHabits)
    if (h) {
      actions.setHabitDayStatus(h.id, today, 'completed')
      const newStreak = getHabitStreak(h, { ...state.logs, [h.id]: { ...(state.logs[h.id] || {}), [today]: { status: 'completed', value: h.target, updatedAt: new Date().toISOString() } } }, state.vacations, today)
      return {
        text: `Ticked off ${h.emoji} **${h.name}**! That's a **${newStreak}-day streak** 🔥`,
        actionSummary: `Completed ${h.name}`,
        suggestions: pendingToday.length > 1 ? ['Tick off my next habit', 'What did I miss today?'] : ["How's my streak?"],
      }
    }
    return {
      text: `I couldn't find a habit matching "${completeMatch[1]}". Your active habits are: ${activeHabits.map((h) => h.name).join(', ')}.`,
      suggestions: ['What did I miss today?', `Add habit ${capitalizeTitle(completeMatch[1])}`],
    }
  }

  // 10. Status / Missed / Streak / Contract / Help
  if (/miss|left|pending|today|status|summary|progress|plan|what should i do/.test(lower)) {
    if (!scheduledToday.length) {
      return {
        text: `You have no habits scheduled today! Want me to add one?`,
        suggestions: ['Add a habit Meditate 10 min', 'Add a habit Drink Water 2 litres'],
      }
    }
    const doneStr = doneToday.length
      ? `Done (${doneToday.length}): ${doneToday.map((h) => `${h.emoji} ${h.name}`).join(', ')}`
      : 'Done: none yet'
    const pendStr = pendingToday.length
      ? `Left (${pendingToday.length}):\n${pendingToday.map((h) => `• ${h.emoji} ${h.name}`).join('\n')}`
      : 'All habits complete for today! 🎉'
    return {
      text: `Today's snapshot (${todayPct}%):\n\n${doneStr}\n\n${pendStr}`,
      suggestions: pendingToday.length
        ? [`Tick off ${pendingToday[0].name}`, 'Tick off all habits', "How's my streak?"]
        : ["How's my streak?", 'Start a 7 day challenge'],
    }
  }

  if (/streak|stat|score|best|how am i doing/.test(lower)) {
    const topHabit = [...activeHabits]
      .map((h) => ({ h, s: getHabitStreak(h, state.logs, state.vacations, today) }))
      .sort((a, b) => b.s - a.s)[0]

    return {
      text: `Your Tracky stats:\n• Overall daily streak: **${overallStreak} days**\n• Best streak (120d): **${bestStreak} days**\n• Today: **${todayPct}%** (${doneToday.length}/${scheduledToday.length})\n• Top habit: ${topHabit ? `${topHabit.h.emoji} **${topHabit.h.name}** (${topHabit.s}d)` : 'None yet'}`,
      suggestions: ['What did I miss today?', 'Tick off my next habit', 'Check my contract'],
    }
  }

  if (/contract|promise|sign|7\s*am|reminder/.test(lower)) {
    return {
      text: `Your Personal Contract (${state.contract.signed ? `Signed by ${state.contract.signerName}` : 'Not signed'}):\n${state.contract.points.map((p) => `• ${p}`).join('\n')}\n\nDaily reminder: **${state.contract.dailyReminderEnabled ? `ON at ${state.contract.dailyReminderTime}` : 'Paused'}** — "${state.contract.dailyReminderMessage}"`,
      suggestions: ['What did I miss today?', "How's my streak?"],
    }
  }

  if (/^(hi|hey|hello|yo|sup|good morning|good afternoon|good evening|how are you|how you doing|hru|what'?s up|wassup)/.test(lower)) {
    const hour = new Date().getHours()
    const greet = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening'
    const moodNote =
      state.onboarding.mood?.toLowerCase().includes('heavy')
        ? " I know today's felt a bit heavy, so we can keep things gentle."
        : ''
    const nextLine = pendingToday.length
      ? `You've got **${pendingToday.length} habit${pendingToday.length === 1 ? '' : 's'}** left today — starting with ${pendingToday[0].emoji} **${pendingToday[0].name}** if you feel up to it.`
      : `You already cleared all your habits today (${todayPct}%) — seriously well done!`
    return {
      text: `${greet}, ${name}! I'm doing great and ready to help you.${moodNote}\n\n${nextLine} How are you feeling right now?`,
      suggestions: pendingToday.length
        ? ['Give me some advice', `Tick off ${pendingToday[0].name}`, "What's left for me today?"]
        : ['Give me some advice', "How's my streak?"],
    }
  }

  if (/advice|tip|suggest|recommend|guide me|help me grow|what should i focus/.test(lower)) {
    const goalText = state.onboarding.goals[0]
    const energy = state.onboarding.energyType || ''
    const promise = state.contract.points[0] || 'take better care of myself'
    const first = pendingToday[0]
    const energyTip = /morning/i.test(energy)
      ? 'Since you do best in the morning, try tackling your hardest habit early before distractions kick in.'
      : /night/i.test(energy)
        ? 'Since your energy peaks later, keep mornings super light (just water & movement) and save deep focus for later.'
        : 'Anchor just one tiny habit to something you already do every day (like right after brushing your teeth).'

    return {
      text: `Here's my honest take for you, ${name}:\n\n1. **Start tiny** — ${first ? `just finish ${first.emoji} **${first.name}** first so momentum kicks in.` : "keep protecting the streak you've built today."}\n2. **Work with your energy** — ${energyTip}\n3. **Honor your promise** — remember you signed *"${promise}"*${goalText ? ` to get closer to **${goalText}**` : ''}.\n\nWant me to help break one of your goals into a small daily habit?`,
      suggestions: first ? [`Tick off ${first.name}`, 'Add a habit Deep Work 25 min', 'Check my contract'] : ['Add a habit Read 15 min', 'Start a 7 day challenge'],
    }
  }

  if (/what'?s there for me|what is there for me|what can you do|who are you|about you|your features/.test(lower)) {
    return {
      text: `I'm **Traxi**, your personal companion inside Tracky! Right now I can:\n• **Chat & give advice** tailored to your goals, mood, sleep, and contract\n• **Tick off, skip, uncheck, or log** habits for you\n• **Create new habits, to-dos, and streak challenges**\n• **Remember anything** you tell me about your routine\n\nFor full ChatGPT-level open-ended conversation on any topic, tap the **AI gear icon** at the top right and connect a free Gemini API key!`,
      suggestions: ['Give me some advice', "What's left for me today?", 'Tick off my next habit'],
    }
  }

  if (/thank|thanks|thx|appreciate|love you|awesome|nice|cool|great/.test(lower)) {
    return {
      text: `Always got your back, ${name}! ${pendingToday.length ? `Let me know whenever you want to knock out ${pendingToday[0].emoji} **${pendingToday[0].name}** or just talk.` : 'Enjoy the rest of your day — you earned it.'}`,
      suggestions: pendingToday.length ? ["What's left for me today?", 'Give me some advice'] : ["How's my streak?"],
    }
  }

  if (/motivat|encourage|stuck|lazy|tired|stressed|anxious|overwhelm|sad|bad day|help me/.test(lower)) {
    const first = pendingToday[0]
    return {
      text: `Hey, take a slow breath, ${name}. Tough days happen — remember you signed: *"${state.contract.points[state.contract.points.length - 1] || 'I will give myself grace while growing'}."*\n\nYou don't need to finish everything today. ${first ? `Even just doing **${first.name}** (or skipping the rest guilt-free) counts as showing up for yourself.` : 'You already handled today. Rest up!'}\n\nWhat's weighing on you right now?`,
      suggestions: first ? [`Tick off ${first.name}`, 'Skip ' + first.name, 'Give me some advice'] : ["How's my streak?"],
    }
  }

  // Fallback: direct smart match for bare habit name!
  const bareHabit = findMatchingHabit(text, activeHabits)
  if (bareHabit && text.split(' ').length <= 4) {
    const st = getHabitStreak(bareHabit, state.logs, state.vacations, today)
    const entry = state.logs[bareHabit.id]?.[today]
    return {
      text: `${bareHabit.emoji} **${bareHabit.name}** — ${entry?.status === 'completed' ? 'Completed today ✅' : 'Not done yet'} · Streak: **${st}d**. Want me to tick it off, skip it, or start a challenge?`,
      suggestions: [`Tick off ${bareHabit.name}`, `Skip ${bareHabit.name}`, `Start 7 day challenge for ${bareHabit.name}`],
    }
  }

  return {
    text: `I'm right here, ${name}! Here's what I can automate for you:\n• **Tick off Stretch** / **Tick off all habits**\n• **Add habit Meditate 10 min**\n• **Log 5 pages to Read**\n• **Start a 7 day challenge for Stretch**\n• **Remember I gym at 6pm**\n• **What did I miss today?** / **Check my contract**`,
    suggestions: ['What did I miss today?', 'Tick off my next habit', 'What do you remember?'],
  }
}
