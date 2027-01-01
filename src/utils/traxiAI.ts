import { GoogleGenAI } from '@google/genai'
import { BRAND_ASSETS } from '../config/brandAssets'
import type { HabitColorId, HabitKind, HabitMetric, TrackyState } from '../types/tracky'
import {
  getBestStreak,
  getDayCompletionPercent,
  getHabitStreak,
  getOverallDailyStreak,
  isHabitScheduledOn,
  toDateKey,
} from './date'
import type { TraxiActions } from './traxiBrain'

const AI_CONFIG_KEY = 'tracky_traxi_ai_config_v1'

export type TraxiModelId = 'gemini-helium' | 'gemini-3.5-flash-lite' | 'gemini-3.1-flash-lite'

export interface TraxiAiConfig {
  apiKey: string
  model: TraxiModelId
}

export function loadTraxiAiConfig(): TraxiAiConfig {
  if (typeof window === 'undefined') return { apiKey: '', model: 'gemini-helium' }
  try {
    const raw = localStorage.getItem(AI_CONFIG_KEY)
    if (!raw) return { apiKey: '', model: 'gemini-helium' }
    const parsed = JSON.parse(raw) as Partial<TraxiAiConfig>
    return {
      apiKey: typeof parsed.apiKey === 'string' ? parsed.apiKey.trim() : '',
      model:
        parsed.model === 'gemini-3.5-flash-lite' || parsed.model === 'gemini-3.1-flash-lite'
          ? parsed.model
          : 'gemini-helium',
    }
  } catch {
    return { apiKey: '', model: 'gemini-helium' }
  }
}

export function saveTraxiAiConfig(cfg: TraxiAiConfig) {
  if (typeof window === 'undefined') return
  localStorage.setItem(
    AI_CONFIG_KEY,
    JSON.stringify({ apiKey: cfg.apiKey.trim(), model: cfg.model }),
  )
}

export function buildTrackyContextPrompt(state: TrackyState): string {
  const today = toDateKey()
  const activeHabits = state.habits.filter((h) => !h.archived)
  const scheduled = activeHabits.filter((h) => isHabitScheduledOn(h, today))
  const done = scheduled.filter((h) => state.logs[h.id]?.[today]?.status === 'completed')
  const pending = scheduled.filter((h) => state.logs[h.id]?.[today]?.status !== 'completed')
  const pct = getDayCompletionPercent(scheduled, state.logs, today)
  const overallStreak = getOverallDailyStreak(activeHabits, state.logs, state.vacations, today)
  const bestStreak = getBestStreak(activeHabits, state.logs, state.vacations, 120)

  const habitLines = activeHabits.map((h) => {
    const entry = state.logs[h.id]?.[today]
    const streak = getHabitStreak(h, state.logs, state.vacations, today)
    const status = entry?.status || 'not_done'
    const progress =
      h.metric === 'check' ? status : `${entry?.value ?? 0}/${h.target} ${h.unit} (${status})`
    return `- [id=${h.id}] ${h.emoji} ${h.name} | kind=${h.kind} | metric=${h.metric} | today=${progress} | streak=${streak}d`
  })

  const challengeLines = state.challenges.map(
    (c) => `- ${c.emoji} ${c.title} (${c.durationDays} days, started ${c.startDate})`,
  )

  const nowStr = new Date().toLocaleString(undefined, {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  })

  return `You are ${BRAND_ASSETS.assistantName}, the warm, smart, conversational AI assistant built inside the habit-tracking app "${BRAND_ASSETS.appName}".
Current local date & time: ${nowStr}.

Personality & Style:
- Talk like a thoughtful, encouraging, down-to-earth friend — natural, sharp, concise (usually 2–5 sentences unless the user asks for detail).
- You can chat naturally about ANYTHING: greetings ("hello how you doing"), life advice, motivation, routines, stress, focus, planning, or casual questions — while smoothly connecting it to the user's real Tracky habits, goals, and signed contract when helpful.
- Never sound robotic or dump lists of commands unprompted.
- When the user asks to perform an app action (tick off, complete, uncheck, skip, log amount, create habit/todo, archive, delete, start challenge, remember/forget a note), ALWAYS use the provided tools so it actually happens in the app, then briefly confirm what you did.
- Always refer to habits by exact name/id from the live snapshot below when updating them.

USER PROFILE:
- Name: ${state.onboarding.name || 'Friend'}
- Recent check-in mood: ${state.onboarding.mood || 'unknown'}
- Sleep: ${state.onboarding.sleepHours || 'unknown'}
- Gets out of bed: ${state.onboarding.wakeTime || 'unknown'}
- Energy rhythm: ${state.onboarding.energyType || 'unknown'}
- Routine feeling: ${state.onboarding.routineFeeling || 'unknown'}
- Goals: ${state.onboarding.goals.length ? state.onboarding.goals.join(', ') : 'none selected'}

PERSONAL CONTRACT:
- Signed: ${state.contract.signed ? `Yes (by ${state.contract.signerName})` : 'No'}
- Daily reminder: ${state.contract.dailyReminderEnabled ? `${state.contract.dailyReminderTime} ("${state.contract.dailyReminderMessage}")` : 'Paused'}
- Promises:
${state.contract.points.map((p, i) => `  ${i + 1}. ${p}`).join('\n')}

LIVE TRACKY PROGRESS TODAY (${today}):
- Completed: ${done.length}/${scheduled.length} (${pct}%)
- Pending today: ${pending.length ? pending.map((h) => h.name).join(', ') : 'None — 100% done!'}
- Overall daily streak: ${overallStreak} days | Best streak (120d): ${bestStreak} days

ALL ACTIVE HABITS:
${habitLines.length ? habitLines.join('\n') : '(No active habits)'}

ACTIVE CHALLENGES:
${challengeLines.length ? challengeLines.join('\n') : '(None)'}

NOTES THE USER ASKED YOU TO REMEMBER:
${state.traxi.facts.length ? state.traxi.facts.map((f) => `- ${f}`).join('\n') : '(None saved yet)'}`
}

const TRAXI_TOOLS = [
  {
    type: 'function' as const,
    name: 'complete_habit',
    description: 'Marks a habit or to-do as completed for today.',
    parameters: {
      type: 'object',
      properties: {
        habit_name_or_id: { type: 'string', description: 'Exact habit ID or habit name to complete.' },
      },
      required: ['habit_name_or_id'],
    },
  },
  {
    type: 'function' as const,
    name: 'complete_all_pending',
    description: 'Marks ALL remaining scheduled habits for today as completed.',
    parameters: { type: 'object', properties: {} },
  },
  {
    type: 'function' as const,
    name: 'uncheck_habit',
    description: "Clears today's logged status for a habit.",
    parameters: {
      type: 'object',
      properties: {
        habit_name_or_id: { type: 'string' },
      },
      required: ['habit_name_or_id'],
    },
  },
  {
    type: 'function' as const,
    name: 'skip_habit',
    description: 'Marks a habit as skipped for today so the streak is preserved.',
    parameters: {
      type: 'object',
      properties: {
        habit_name_or_id: { type: 'string' },
      },
      required: ['habit_name_or_id'],
    },
  },
  {
    type: 'function' as const,
    name: 'log_habit_value',
    description: 'Adds a numeric amount (pages, litres, minutes, steps, km, etc.) to a measurable or timer habit for today.',
    parameters: {
      type: 'object',
      properties: {
        habit_name_or_id: { type: 'string' },
        amount: { type: 'number', description: 'Amount to add (positive number).' },
      },
      required: ['habit_name_or_id', 'amount'],
    },
  },
  {
    type: 'function' as const,
    name: 'create_habit',
    description: 'Creates a new habit or one-time to-do item in Tracky.',
    parameters: {
      type: 'object',
      properties: {
        name: { type: 'string', description: 'Short clear habit title.' },
        emoji: { type: 'string', description: 'Single emoji representing the habit.' },
        kind: { type: 'string', enum: ['good', 'health', 'bad', 'todo'] },
        metric: { type: 'string', enum: ['check', 'count', 'timer'] },
        target: { type: 'number', description: 'Daily target (1 for check, minutes for timer, etc.).' },
        unit: { type: 'string', description: 'Unit label e.g. time, minutes, pages, litres, steps.' },
        color: {
          type: 'string',
          enum: ['teal', 'amber', 'cyan', 'indigo', 'magenta', 'gold', 'emerald', 'coral', 'blue', 'rose'],
        },
      },
      required: ['name'],
    },
  },
  {
    type: 'function' as const,
    name: 'archive_habit',
    description: 'Archives a habit so it is hidden from Today without deleting history.',
    parameters: {
      type: 'object',
      properties: { habit_name_or_id: { type: 'string' } },
      required: ['habit_name_or_id'],
    },
  },
  {
    type: 'function' as const,
    name: 'delete_habit',
    description: 'Permanently deletes a habit or task when the user clearly asks to delete it.',
    parameters: {
      type: 'object',
      properties: { habit_name_or_id: { type: 'string' } },
      required: ['habit_name_or_id'],
    },
  },
  {
    type: 'function' as const,
    name: 'start_challenge',
    description: 'Creates a multi-day streak challenge for a habit.',
    parameters: {
      type: 'object',
      properties: {
        title: { type: 'string' },
        habit_name_or_id: { type: 'string' },
        duration_days: { type: 'number' },
      },
      required: ['habit_name_or_id', 'duration_days'],
    },
  },
  {
    type: 'function' as const,
    name: 'remember_fact',
    description: 'Saves a personal preference, schedule, goal, or note to Traxi permanent memory.',
    parameters: {
      type: 'object',
      properties: { fact: { type: 'string' } },
      required: ['fact'],
    },
  },
  {
    type: 'function' as const,
    name: 'forget_fact',
    description: 'Removes a saved note from Traxi memory matching the text.',
    parameters: {
      type: 'object',
      properties: { query: { type: 'string' } },
      required: ['query'],
    },
  },
]

function findHabit(idOrName: string, state: TrackyState) {
  const q = idOrName.trim().toLowerCase()
  const active = state.habits.filter((h) => !h.archived)
  return (
    active.find((h) => h.id.toLowerCase() === q) ||
    active.find((h) => h.name.toLowerCase() === q) ||
    active.find((h) => h.name.toLowerCase().includes(q) || q.includes(h.name.toLowerCase())) ||
    null
  )
}

function executeTool(
  name: string,
  args: Record<string, unknown>,
  state: TrackyState,
  actions: TraxiActions,
): { result: Record<string, unknown>; summary?: string } {
  const today = toDateKey()

  switch (name) {
    case 'complete_habit': {
      const h = findHabit(String(args.habit_name_or_id || ''), state)
      if (!h) return { result: { ok: false, error: 'Habit not found' } }
      actions.setHabitDayStatus(h.id, today, 'completed')
      return { result: { ok: true, completed: h.name }, summary: `Completed ${h.name}` }
    }
    case 'complete_all_pending': {
      const pending = state.habits.filter(
        (h) => isHabitScheduledOn(h, today) && state.logs[h.id]?.[today]?.status !== 'completed',
      )
      for (const h of pending) actions.setHabitDayStatus(h.id, today, 'completed')
      return {
        result: { ok: true, count: pending.length, names: pending.map((h) => h.name) },
        summary: `Completed ${pending.length} habit${pending.length === 1 ? '' : 's'}`,
      }
    }
    case 'uncheck_habit': {
      const h = findHabit(String(args.habit_name_or_id || ''), state)
      if (!h) return { result: { ok: false, error: 'Habit not found' } }
      actions.setHabitDayStatus(h.id, today, null)
      return { result: { ok: true, unchecked: h.name }, summary: `Unchecked ${h.name}` }
    }
    case 'skip_habit': {
      const h = findHabit(String(args.habit_name_or_id || ''), state)
      if (!h) return { result: { ok: false, error: 'Habit not found' } }
      actions.setHabitDayStatus(h.id, today, 'skipped')
      return { result: { ok: true, skipped: h.name }, summary: `Skipped ${h.name}` }
    }
    case 'log_habit_value': {
      const h = findHabit(String(args.habit_name_or_id || ''), state)
      const amt = Number(args.amount)
      if (!h || Number.isNaN(amt) || amt <= 0) {
        return { result: { ok: false, error: 'Habit not found or invalid amount' } }
      }
      actions.incrementHabitValue(h.id, today, amt)
      return {
        result: { ok: true, habit: h.name, added: amt, unit: h.unit },
        summary: `Logged +${amt} ${h.unit} on ${h.name}`,
      }
    }
    case 'create_habit': {
      const hName = String(args.name || '').trim()
      if (!hName) return { result: { ok: false, error: 'Missing habit name' } }
      const kind = (args.kind as HabitKind) || 'good'
      const metric = (args.metric as HabitMetric) || 'check'
      const target = metric === 'check' ? 1 : Math.max(0.1, Number(args.target) || (metric === 'timer' ? 10 : 1))
      const created = actions.addHabit({
        name: hName,
        emoji: String(args.emoji || (kind === 'bad' ? '🚫' : kind === 'todo' ? '✅' : '✨')),
        kind,
        metric,
        color: (args.color as HabitColorId) || (kind === 'bad' ? 'coral' : kind === 'health' ? 'emerald' : 'teal'),
        target,
        step: metric === 'timer' ? 1 : Math.min(1, target),
        unit: metric === 'timer' ? 'minutes' : String(args.unit || (kind === 'todo' ? 'task' : 'time')),
        scheduleDays: [0, 1, 2, 3, 4, 5, 6],
        dueDate: kind === 'todo' ? today : undefined,
      })
      return { result: { ok: true, created: created.name, id: created.id }, summary: `Created "${created.name}"` }
    }
    case 'archive_habit': {
      const h = findHabit(String(args.habit_name_or_id || ''), state)
      if (!h) return { result: { ok: false, error: 'Habit not found' } }
      actions.archiveHabit(h.id, true)
      return { result: { ok: true, archived: h.name }, summary: `Archived ${h.name}` }
    }
    case 'delete_habit': {
      const h = findHabit(String(args.habit_name_or_id || ''), state)
      if (!h) return { result: { ok: false, error: 'Habit not found' } }
      actions.deleteHabit(h.id)
      return { result: { ok: true, deleted: h.name }, summary: `Deleted ${h.name}` }
    }
    case 'start_challenge': {
      const h = findHabit(String(args.habit_name_or_id || ''), state)
      const days = Math.max(1, Math.min(365, Math.round(Number(args.duration_days) || 7)))
      if (!h) return { result: { ok: false, error: 'Habit not found' } }
      const title = String(args.title || `${days}-Day ${h.name}`)
      actions.addChallenge({
        title,
        emoji: h.emoji,
        habitIds: [h.id],
        durationDays: days,
        startDate: today,
        color: h.color,
      })
      return { result: { ok: true, title, duration_days: days }, summary: `Started ${title}` }
    }
    case 'remember_fact': {
      const fact = String(args.fact || '').trim()
      if (!fact) return { result: { ok: false, error: 'Empty fact' } }
      actions.rememberTraxiFact(fact)
      return { result: { ok: true, saved: fact }, summary: 'Saved to memory' }
    }
    case 'forget_fact': {
      const needle = String(args.query || '').toLowerCase()
      const hit = state.traxi.facts.find((f) => f.toLowerCase().includes(needle))
      if (!hit) return { result: { ok: false, error: 'No matching note' } }
      actions.forgetTraxiFact(hit)
      return { result: { ok: true, removed: hit }, summary: 'Removed note from memory' }
    }
    default:
      return { result: { ok: false, error: `Unknown tool: ${name}` } }
  }
}

export interface TraxiAiResponse {
  text: string
  actionSummary?: string
  interactionId?: string
}

/**
 * Calls the real Gemini Interactions API (`gemini-helium` by default) with
 * full Tracky context + live function calling to control the app!
 */
export async function askTraxiGemini(
  userMessage: string,
  state: TrackyState,
  actions: TraxiActions,
  config: TraxiAiConfig,
): Promise<TraxiAiResponse> {
  const ai = new GoogleGenAI({ apiKey: config.apiKey })
  const systemInstruction = buildTrackyContextPrompt(state)

  // Include recent chat history when starting fresh (or fallback if no previous_interaction_id)
  const historySnippet = state.traxi.messages
    .slice(-10)
    .map((m) => `${m.role === 'user' ? 'User' : 'Traxi'}: ${m.text}`)
    .join('\n')

  const initialInput = state.traxi.lastInteractionId
    ? userMessage
    : historySnippet
      ? `Recent conversation:\n${historySnippet}\n\nUser: ${userMessage}`
      : userMessage

  let interaction
  try {
    interaction = await ai.interactions.create({
      model: config.model,
      system_instruction: systemInstruction,
      input: initialInput,
      tools: TRAXI_TOOLS,
      previous_interaction_id: state.traxi.lastInteractionId || undefined,
      store: true,
    })
  } catch {
    // If previous_interaction_id expired, retry cleanly with local history
    interaction = await ai.interactions.create({
      model: config.model,
      system_instruction: systemInstruction,
      input: historySnippet
        ? `Recent conversation:\n${historySnippet}\n\nUser: ${userMessage}`
        : userMessage,
      tools: TRAXI_TOOLS,
      store: true,
    })
  }

  const summaries: string[] = []
  let rounds = 0

  while (interaction.status === 'requires_action' && rounds < 3) {
    rounds++
    const steps = (interaction.steps || []) as Array<{
      type: string
      id?: string
      name?: string
      arguments?: Record<string, unknown>
    }>
    const calls = steps.filter((s) => s.type === 'function_call' && s.id && s.name)
    if (!calls.length) break

    const toolResults = calls.map((call) => {
      const { result, summary } = executeTool(call.name!, call.arguments || {}, state, actions)
      if (summary) summaries.push(summary)
      return {
        type: 'function_result' as const,
        call_id: call.id!,
        name: call.name!,
        result: JSON.stringify(result),
      }
    })

    interaction = await ai.interactions.create({
      model: config.model,
      system_instruction: systemInstruction,
      tools: TRAXI_TOOLS,
      previous_interaction_id: interaction.id,
      input: toolResults,
      store: true,
    })
  }

  const replyText =
    interaction.output_text?.trim() ||
    (summaries.length ? `Done! ${summaries.join(' · ')}.` : "I'm here — tell me how I can help!")

  return {
    text: replyText,
    actionSummary: summaries.length ? summaries.join(' · ') : undefined,
    interactionId: interaction.id,
  }
}
