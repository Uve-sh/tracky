import { CONTRACT_REMINDER_MESSAGE } from '../data/templates'
import type { Habit } from '../types/tracky'

const DAY_CODES = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA']

function pad2(n: number) {
  return String(n).padStart(2, '0')
}

function formatLocalIcsDate(date: Date, timeHHMM: string): string {
  const [h, m] = timeHHMM.split(':').map((x) => Number(x) || 0)
  return `${date.getFullYear()}${pad2(date.getMonth() + 1)}${pad2(date.getDate())}T${pad2(h)}${pad2(m)}00`
}

function formatEndIcsDate(date: Date, timeHHMM: string, durationMins = 10): string {
  const [h, m] = timeHHMM.split(':').map((x) => Number(x) || 0)
  const end = new Date(date.getFullYear(), date.getMonth(), date.getDate(), h, m + durationMins, 0)
  return `${end.getFullYear()}${pad2(end.getMonth() + 1)}${pad2(end.getDate())}T${pad2(end.getHours())}${pad2(end.getMinutes())}00`
}

function escapeIcsText(s: string): string {
  return s.replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/,/g, '\\,').replace(/;/g, '\\;')
}

function downloadIcsFile(filename: string, icsContent: string) {
  const blob = new Blob([icsContent], { type: 'text/calendar;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  window.setTimeout(() => URL.revokeObjectURL(url), 1500)
}

/**
 * Generates a real iOS/Android compatible .ics event with native VALARM sound/banner triggers.
 * Opening this file on iPhone registers a TRUE system-level alert inside Apple Calendar
 * that wakes the device even when Tracky PWA is completely closed or locked.
 */
export function exportHabitSystemAlarm(habit: Pick<Habit, 'id' | 'name' | 'emoji' | 'reminderTime' | 'scheduleDays' | 'priority'>) {
  const time = habit.reminderTime || '08:00'
  const now = new Date()
  const start = formatLocalIcsDate(now, time)
  const end = formatEndIcsDate(now, time, 10)
  const days = habit.scheduleDays?.length ? habit.scheduleDays : [0, 1, 2, 3, 4, 5, 6]
  const byDay = days.map((d) => DAY_CODES[d] || 'MO').join(',')
  const rrule = days.length === 7 ? 'FREQ=DAILY' : `FREQ=WEEKLY;BYDAY=${byDay}`
  const prioPrefix = habit.priority === 'high' ? '!!! ' : habit.priority === 'medium' ? '!! ' : habit.priority === 'low' ? '! ' : ''
  const title = escapeIcsText(`${prioPrefix}${habit.emoji} ${habit.name}`)
  const uid = `tracky-${habit.id}-${Date.now()}@tracky.app`

  const ics = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Tracky//Habit Alarms//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${uid}`,
    `DTSTAMP:${formatLocalIcsDate(now, `${pad2(now.getHours())}:${pad2(now.getMinutes())}`)}Z`,
    `DTSTART:${start}`,
    `DTEND:${end}`,
    `RRULE:${rrule}`,
    `SUMMARY:${title}`,
    'DESCRIPTION:Scheduled from Tracky — tap to open and check off your habit.',
    'BEGIN:VALARM',
    'ACTION:DISPLAY',
    `DESCRIPTION:${title}`,
    'TRIGGER:PT0M',
    'END:VALARM',
    'BEGIN:VALARM',
    'ACTION:AUDIO',
    'TRIGGER:PT0M',
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n')

  downloadIcsFile(`tracky-${habit.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.ics`, ics)
}

export function exportContractSystemAlarm(timeHHMM = '07:00', message = CONTRACT_REMINDER_MESSAGE) {
  const now = new Date()
  const start = formatLocalIcsDate(now, timeHHMM)
  const end = formatEndIcsDate(now, timeHHMM, 5)
  const title = escapeIcsText(`Tracky: ${message}`)

  const ics = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Tracky//Contract Reminder//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:tracky-contract-7am@tracky.app`,
    `DTSTAMP:${formatLocalIcsDate(now, `${pad2(now.getHours())}:${pad2(now.getMinutes())}`)}Z`,
    `DTSTART:${start}`,
    `DTEND:${end}`,
    'RRULE:FREQ=DAILY',
    `SUMMARY:${title}`,
    'DESCRIPTION:Daily reminder for the personal contract you signed in Tracky.',
    'BEGIN:VALARM',
    'ACTION:DISPLAY',
    `DESCRIPTION:${title}`,
    'TRIGGER:PT0M',
    'END:VALARM',
    'BEGIN:VALARM',
    'ACTION:AUDIO',
    'TRIGGER:PT0M',
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n')

  downloadIcsFile('tracky-daily-7am-contract.ics', ics)
}

/**
 * Generates an unmistakable PCM WAV alarm ringtone as a Blob URL so it plays
 * reliably through HTML5 <audio> on iPhone Safari/PWA (even when Web Audio oscillators misbehave).
 */
let cachedAlarmWavUrl: string | null = null

export function getAlarmWavUrl(): string {
  if (cachedAlarmWavUrl) return cachedAlarmWavUrl
  const sampleRate = 22050
  const durationSec = 1.2
  const numSamples = Math.floor(sampleRate * durationSec)
  const buffer = new ArrayBuffer(44 + numSamples * 2)
  const view = new DataView(buffer)

  const writeStr = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) view.setUint8(offset + i, str.charCodeAt(i))
  }

  writeStr(0, 'RIFF')
  view.setUint32(4, 36 + numSamples * 2, true)
  writeStr(8, 'WAVE')
  writeStr(12, 'fmt ')
  view.setUint32(16, 16, true)
  view.setUint16(20, 1, true) // PCM
  view.setUint16(22, 1, true) // mono
  view.setUint32(24, sampleRate, true)
  view.setUint32(28, sampleRate * 2, true)
  view.setUint16(32, 2, true)
  view.setUint16(34, 16, true)
  writeStr(36, 'data')
  view.setUint32(40, numSamples * 2, true)

  for (let i = 0; i < numSamples; i++) {
    const t = i / sampleRate
    // Crisp 4-beep alarm pattern (classic phone alarm rhythm)
    const beepIdx = Math.floor(t / 0.18)
    const localT = t % 0.18
    const active = beepIdx < 4 && localT < 0.13
    const env = active ? Math.min(1, localT / 0.01) * Math.min(1, (0.13 - localT) / 0.02) : 0
    const freq = beepIdx === 3 ? 1174.66 : 932.33
    const sample =
      env *
      (0.65 * Math.sin(2 * Math.PI * freq * t) + 0.35 * Math.sin(2 * Math.PI * (freq * 2) * t))
    view.setInt16(44 + i * 2, Math.max(-1, Math.min(1, sample)) * 32000, true)
  }

  const blob = new Blob([buffer], { type: 'audio/wav' })
  cachedAlarmWavUrl = URL.createObjectURL(blob)
  return cachedAlarmWavUrl
}
