import type {
  AccentPreset,
  HabitColorId,
  HabitColorTheme,
  HabitGroup,
  HabitTemplate,
} from '../types/tracky'

export const CONTRACT_POINTS: string[] = [
  'I will take better care of myself',
  'I will prioritize my well-being',
  'I will create more balance in my life',
  'I will give myself grace while growing',
]

export const CONTRACT_REMINDER_MESSAGE = "You signed a contract, Don't forget!"
export const CONTRACT_REMINDER_TIME = '07:00'

export const HABIT_COLORS: Record<HabitColorId, HabitColorTheme> = {
  teal: {
    id: 'teal',
    label: 'Teal',
    solid: '#15C4C4',
    bgTint: 'rgba(13, 62, 62, 0.72)',
    borderTint: 'rgba(21, 196, 196, 0.45)',
    ringTrack: 'rgba(21, 196, 196, 0.25)',
    textOnSolid: '#FFFFFF',
  },
  cyan: {
    id: 'cyan',
    label: 'Cyan',
    solid: '#14CEE3',
    bgTint: 'rgba(10, 62, 72, 0.72)',
    borderTint: 'rgba(20, 206, 227, 0.45)',
    ringTrack: 'rgba(20, 206, 227, 0.25)',
    textOnSolid: '#FFFFFF',
  },
  amber: {
    id: 'amber',
    label: 'Amber',
    solid: '#F59632',
    bgTint: 'rgba(72, 42, 12, 0.75)',
    borderTint: 'rgba(245, 150, 50, 0.48)',
    ringTrack: 'rgba(245, 150, 50, 0.28)',
    textOnSolid: '#FFFFFF',
  },
  indigo: {
    id: 'indigo',
    label: 'Periwinkle',
    solid: '#7682FF',
    bgTint: 'rgba(34, 37, 82, 0.76)',
    borderTint: 'rgba(118, 130, 255, 0.48)',
    ringTrack: 'rgba(118, 130, 255, 0.26)',
    textOnSolid: '#FFFFFF',
  },
  blue: {
    id: 'blue',
    label: 'Sky',
    solid: '#1A9CFF',
    bgTint: 'rgba(10, 46, 78, 0.75)',
    borderTint: 'rgba(26, 156, 255, 0.48)',
    ringTrack: 'rgba(26, 156, 255, 0.25)',
    textOnSolid: '#FFFFFF',
  },
  magenta: {
    id: 'magenta',
    label: 'Magenta',
    solid: '#D94DFF',
    bgTint: 'rgba(62, 18, 76, 0.75)',
    borderTint: 'rgba(217, 77, 255, 0.48)',
    ringTrack: 'rgba(217, 77, 255, 0.26)',
    textOnSolid: '#FFFFFF',
  },
  gold: {
    id: 'gold',
    label: 'Gold',
    solid: '#DFB617',
    bgTint: 'rgba(66, 54, 8, 0.76)',
    borderTint: 'rgba(223, 182, 23, 0.48)',
    ringTrack: 'rgba(223, 182, 23, 0.26)',
    textOnSolid: '#FFFFFF',
  },
  emerald: {
    id: 'emerald',
    label: 'Emerald',
    solid: '#22C55E',
    bgTint: 'rgba(14, 58, 34, 0.74)',
    borderTint: 'rgba(34, 197, 94, 0.45)',
    ringTrack: 'rgba(34, 197, 94, 0.26)',
    textOnSolid: '#FFFFFF',
  },
  coral: {
    id: 'coral',
    label: 'Coral',
    solid: '#FF5A5F',
    bgTint: 'rgba(72, 22, 26, 0.76)',
    borderTint: 'rgba(255, 90, 95, 0.48)',
    ringTrack: 'rgba(255, 90, 95, 0.28)',
    textOnSolid: '#FFFFFF',
  },
  rose: {
    id: 'rose',
    label: 'Rose',
    solid: '#F43F8C',
    bgTint: 'rgba(70, 18, 44, 0.76)',
    borderTint: 'rgba(244, 63, 140, 0.45)',
    ringTrack: 'rgba(244, 63, 140, 0.26)',
    textOnSolid: '#FFFFFF',
  },
}

export const HABIT_COLOR_LIST: HabitColorTheme[] = Object.values(HABIT_COLORS)

export const ACCENT_PRESETS: AccentPreset[] = [
  {
    id: 'periwinkle',
    label: 'Periwinkle',
    hex: '#7682ff',
    soft: 'rgba(118, 130, 255, 0.18)',
    glow: 'rgba(118, 130, 255, 0.42)',
  },
  {
    id: 'cyan',
    label: 'Electric Cyan',
    hex: '#14cee3',
    soft: 'rgba(20, 206, 227, 0.18)',
    glow: 'rgba(20, 206, 227, 0.38)',
  },
  {
    id: 'magenta',
    label: 'Violet Pink',
    hex: '#d94dff',
    soft: 'rgba(217, 77, 255, 0.18)',
    glow: 'rgba(217, 77, 255, 0.38)',
  },
  {
    id: 'emerald',
    label: 'Emerald',
    hex: '#22c55e',
    soft: 'rgba(34, 197, 94, 0.18)',
    glow: 'rgba(34, 197, 94, 0.38)',
  },
  {
    id: 'amber',
    label: 'Amber',
    hex: '#f59632',
    soft: 'rgba(245, 150, 50, 0.18)',
    glow: 'rgba(245, 150, 50, 0.38)',
  },
]

export const DEFAULT_GROUPS: HabitGroup[] = [
  { id: 'morning', name: 'Morning', emoji: '🌅', color: 'amber' },
  { id: 'health', name: 'Health & Body', emoji: '💪', color: 'teal' },
  { id: 'mind', name: 'Mind & Focus', emoji: '🧠', color: 'indigo' },
  { id: 'night', name: 'Evening', emoji: '🌙', color: 'magenta' },
]

export const EMOJI_CHOICES = [
  '🧘', '💧', '📖', '☀️', '🧴', '🏃', '💪', '🥗',
  '💊', '🪥', '🛏️', '🚿', '🧠', '✍️', '🎯', '🎧',
  '🚶', '😴', '🙏', '🌿', '🚴', '🏊', '🤸', '🎵',
  '🚫', '📵', '🍬', ' nail', '😤', '🗣️', '🪑', '☕',
  '📝', '💼', '🧹', '🎁', '🔑', '📅', '✨', '🔥',
].map((e) => (e.trim() === 'nail' ? '💅' : e))

export const HABIT_TEMPLATES: HabitTemplate[] = [
  // Good — Most Popular
  { name: 'Make Your Bed', emoji: '🛏️', kind: 'good', metric: 'check', color: 'amber', target: 1, step: 1, unit: 'time', category: 'Most Popular' },
  { name: 'Drink Water', emoji: '💧', kind: 'good', metric: 'count', color: 'blue', target: 2, step: 0.25, unit: 'litres', category: 'Most Popular' },
  { name: 'Take a Cold Shower', emoji: '❄️', kind: 'good', metric: 'check', color: 'cyan', target: 1, step: 1, unit: 'time', category: 'Most Popular' },
  { name: 'Take Vitamins', emoji: '💊', kind: 'good', metric: 'check', color: 'gold', target: 1, step: 1, unit: 'dose', category: 'Most Popular' },
  { name: 'Wake Up on Time', emoji: '☀️', kind: 'good', metric: 'check', color: 'amber', target: 1, step: 1, unit: 'time', category: 'Most Popular' },
  { name: 'Eat a Healthy Meal', emoji: '🥕', kind: 'good', metric: 'count', color: 'emerald', target: 3, step: 1, unit: 'meals', category: 'Most Popular' },
  { name: 'Brush Your Teeth', emoji: '🪥', kind: 'good', metric: 'count', color: 'teal', target: 2, step: 1, unit: 'times', category: 'Most Popular' },
  { name: 'Read a Book', emoji: '📖', kind: 'good', metric: 'count', color: 'indigo', target: 20, step: 5, unit: 'pages', category: 'Most Popular' },
  { name: 'Meditate', emoji: '🧘', kind: 'good', metric: 'timer', color: 'magenta', target: 10, step: 1, unit: 'minutes', category: 'Mindfulness' },
  { name: 'Deep Work', emoji: '🧠', kind: 'good', metric: 'timer', color: 'cyan', target: 60, step: 15, unit: 'minutes', category: 'Productivity' },
  { name: 'Journal', emoji: '✍️', kind: 'good', metric: 'timer', color: 'indigo', target: 10, step: 5, unit: 'minutes', category: 'Mindfulness' },
  { name: 'Wash Your Face', emoji: '🧴', kind: 'good', metric: 'check', color: 'teal', target: 1, step: 1, unit: 'time', category: 'Self Care' },
  { name: 'Stretch', emoji: '🧘', kind: 'good', metric: 'timer', color: 'teal', target: 5, step: 1, unit: 'minutes', category: 'Self Care' },
  { name: 'Get Out of Bed', emoji: '☀️', kind: 'good', metric: 'check', color: 'amber', target: 1, step: 1, unit: 'time', category: 'Morning' },
  { name: 'Evening Reflection', emoji: '🌙', kind: 'good', metric: 'check', color: 'magenta', target: 1, step: 1, unit: 'time', category: 'Evening' },

  // Health — Activity
  { name: 'Steps', emoji: '🚶', kind: 'health', metric: 'count', color: 'emerald', target: 8000, step: 1000, unit: 'steps', category: 'Activity' },
  { name: 'Run', emoji: '🏃', kind: 'health', metric: 'count', color: 'amber', target: 5, step: 1, unit: 'km', category: 'Activity' },
  { name: 'Cycle', emoji: '🚴', kind: 'health', metric: 'timer', color: 'blue', target: 30, step: 10, unit: 'minutes', category: 'Activity' },
  { name: 'Swim', emoji: '🏊', kind: 'health', metric: 'timer', color: 'cyan', target: 30, step: 10, unit: 'minutes', category: 'Activity' },
  { name: 'Yoga', emoji: '🧘', kind: 'health', metric: 'timer', color: 'magenta', target: 20, step: 5, unit: 'minutes', category: 'Activity' },
  { name: 'Dance', emoji: '💃', kind: 'health', metric: 'timer', color: 'rose', target: 15, step: 5, unit: 'minutes', category: 'Activity' },
  { name: 'Pilates', emoji: '🤸', kind: 'health', metric: 'timer', color: 'emerald', target: 20, step: 5, unit: 'minutes', category: 'Activity' },
  { name: 'Strength Training', emoji: '💪', kind: 'health', metric: 'timer', color: 'indigo', target: 45, step: 15, unit: 'minutes', category: 'Activity' },
  { name: 'Sleep 8 Hours', emoji: '😴', kind: 'health', metric: 'count', color: 'indigo', target: 8, step: 0.5, unit: 'hours', category: 'Recovery' },

  // Bad — Body & Mental Wellbeing
  { name: "Don't Snack", emoji: '🚫', kind: 'bad', metric: 'check', color: 'coral', target: 1, step: 1, unit: 'day', category: 'Body' },
  { name: "Don't Bite Your Nails", emoji: '✋', kind: 'bad', metric: 'check', color: 'coral', target: 1, step: 1, unit: 'day', category: 'Body' },
  { name: 'Sit Less', emoji: '🪑', kind: 'bad', metric: 'check', color: 'amber', target: 1, step: 1, unit: 'day', category: 'Body' },
  { name: 'No Doomscrolling', emoji: '📵', kind: 'bad', metric: 'check', color: 'rose', target: 1, step: 1, unit: 'day', category: 'Body' },
  { name: "Don't Swear", emoji: '🤬', kind: 'bad', metric: 'check', color: 'coral', target: 1, step: 1, unit: 'day', category: 'Mental Wellbeing' },
  { name: "Don't Get Angry", emoji: '😠', kind: 'bad', metric: 'check', color: 'coral', target: 1, step: 1, unit: 'day', category: 'Mental Wellbeing' },
  { name: "Don't Complain", emoji: '😤', kind: 'bad', metric: 'check', color: 'rose', target: 1, step: 1, unit: 'day', category: 'Mental Wellbeing' },
  { name: 'No Late Caffeine', emoji: '☕', kind: 'bad', metric: 'check', color: 'amber', target: 1, step: 1, unit: 'day', category: 'Body' },

  // To-do — Most Popular
  { name: 'File Taxes', emoji: '🏛️', kind: 'todo', metric: 'check', color: 'blue', target: 1, step: 1, unit: 'task', category: 'Most Popular' },
  { name: 'Renew Passport', emoji: '🪪', kind: 'todo', metric: 'check', color: 'emerald', target: 1, step: 1, unit: 'task', category: 'Most Popular' },
  { name: 'Plan a Break', emoji: '🏖️', kind: 'todo', metric: 'check', color: 'amber', target: 1, step: 1, unit: 'task', category: 'Most Popular' },
  { name: 'Update Passwords', emoji: '🔑', kind: 'todo', metric: 'check', color: 'gold', target: 1, step: 1, unit: 'task', category: 'Most Popular' },
  { name: 'Print Documents', emoji: '🖨️', kind: 'todo', metric: 'check', color: 'indigo', target: 1, step: 1, unit: 'task', category: 'Most Popular' },
  { name: 'Buy a Gift', emoji: '🎁', kind: 'todo', metric: 'check', color: 'magenta', target: 1, step: 1, unit: 'task', category: 'Most Popular' },
  { name: 'Sign Up for a Gym', emoji: '💪', kind: 'todo', metric: 'check', color: 'gold', target: 1, step: 1, unit: 'task', category: 'Most Popular' },
  { name: 'Schedule a Meeting', emoji: '📅', kind: 'todo', metric: 'check', color: 'amber', target: 1, step: 1, unit: 'task', category: 'Most Popular' },
]

export const ONBOARDING_GOALS = [
  'More energy',
  'Be more organized',
  'Better focus',
  'Stop procrastinating',
  'Enjoy my routine',
  'Exercise more',
  'Sleep better',
  'Feel less anxious',
  'Less phone time',
  'Other',
]

export const GOAL_TO_HABIT_MAP: Record<string, Partial<HabitTemplate>> = {
  'More energy': { name: 'Drink Water', emoji: '💧', kind: 'good', metric: 'count', color: 'blue', target: 2, step: 0.25, unit: 'litres' },
  'Be more organized': { name: 'Plan Tomorrow', emoji: '📝', kind: 'good', metric: 'check', color: 'indigo', target: 1, step: 1, unit: 'time' },
  'Better focus': { name: 'Deep Work', emoji: '🧠', kind: 'good', metric: 'timer', color: 'cyan', target: 45, step: 15, unit: 'minutes' },
  'Stop procrastinating': { name: 'Start Top Task First', emoji: '🎯', kind: 'good', metric: 'check', color: 'amber', target: 1, step: 1, unit: 'time' },
  'Enjoy my routine': { name: 'Read a Book', emoji: '📖', kind: 'good', metric: 'count', color: 'indigo', target: 20, step: 5, unit: 'pages' },
  'Exercise more': { name: 'Walk 8,000 Steps', emoji: '🚶', kind: 'health', metric: 'count', color: 'emerald', target: 8000, step: 1000, unit: 'steps' },
  'Sleep better': { name: 'Lights Out on Time', emoji: '😴', kind: 'health', metric: 'check', color: 'indigo', target: 1, step: 1, unit: 'time' },
  'Feel less anxious': { name: 'Meditate', emoji: '🧘', kind: 'good', metric: 'timer', color: 'magenta', target: 10, step: 1, unit: 'minutes' },
  'Less phone time': { name: 'No Doomscrolling', emoji: '📵', kind: 'bad', metric: 'check', color: 'rose', target: 1, step: 1, unit: 'day' },
}
