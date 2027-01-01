import { Capacitor } from '@capacitor/core'
import { Haptics, ImpactStyle, NotificationType } from '@capacitor/haptics'
import { LocalNotifications } from '@capacitor/local-notifications'
import type { ContractData, Habit } from '../types/tracky'

const CONTRACT_NOTIF_ID = 70001

function stableHabitNotifId(habitId: string, dayIndex: number): number {
  let hash = 0
  for (let i = 0; i < habitId.length; i++) {
    hash = (hash * 31 + habitId.charCodeAt(i)) % 80000
  }
  return 10000 + Math.abs(hash) * 10 + dayIndex
}

export function isNativeApp(): boolean {
  try {
    return Capacitor.isNativePlatform()
  } catch {
    return false
  }
}

export async function requestNativeNotificationPermission(): Promise<'granted' | 'denied' | 'default'> {
  if (!isNativeApp()) return 'default'
  try {
    const status = await LocalNotifications.requestPermissions()
    if (status.display === 'granted') return 'granted'
    if (status.display === 'denied') return 'denied'
    return 'default'
  } catch {
    return 'default'
  }
}

/**
 * Syncs ALL repeating native iOS/Android scheduled notifications on-device:
 * - Daily 7:00 AM contract reminder ("You signed a contract, Don't forget!")
 * - Every enabled habit's exact clock time & repeating weekday schedule
 * Works 100% offline even when Tracky is closed or locked!
 */
export async function syncNativeScheduledNotifications(
  contract: ContractData,
  habits: Habit[],
): Promise<void> {
  if (!isNativeApp()) return
  try {
    const perm = await LocalNotifications.checkPermissions()
    if (perm.display !== 'granted') return

    // Cancel previously scheduled Tracky notifications cleanly
    const pending = await LocalNotifications.getPending()
    if (pending.notifications.length > 0) {
      await LocalNotifications.cancel({ notifications: pending.notifications })
    }

    const toSchedule: Parameters<typeof LocalNotifications.schedule>[0]['notifications'] = []

    // 1. Daily 7:00 AM Contract Reminder
    if (contract.signed && contract.dailyReminderEnabled && contract.dailyReminderTime) {
      const [h, m] = contract.dailyReminderTime.split(':').map((n) => Number(n) || 0)
      toSchedule.push({
        id: CONTRACT_NOTIF_ID,
        title: 'Tracky — Daily Promise',
        body: contract.dailyReminderMessage || "You signed a contract, Don't forget!",
        sound: 'default',
        schedule: {
          on: { hour: h, minute: m },
          repeats: true,
          allowWhileIdle: true,
        },
      })
    }

    // 2. Per-task repeating clock reminders / alarms
    for (const habit of habits) {
      if (habit.archived) continue
      const enabled = habit.reminderEnabled ?? Boolean(habit.reminderTime)
      if (!enabled || !habit.reminderTime) continue

      const [hour, minute] = habit.reminderTime.split(':').map((n) => Number(n) || 0)
      const prioTag =
        habit.priority === 'high'
          ? '!!! High Priority · '
          : habit.priority === 'medium'
            ? '!! Medium · '
            : ''
      const title = habit.reminderAsAlarm
        ? `⏰ Alarm: ${habit.emoji} ${habit.name}`
        : `${habit.emoji} ${habit.name}`
      const body = `${prioTag}Time for your Tracky habit!`

      const days = habit.scheduleDays?.length ? habit.scheduleDays : [0, 1, 2, 3, 4, 5, 6]
      if (days.length === 7) {
        toSchedule.push({
          id: stableHabitNotifId(habit.id, 9),
          title,
          body,
          sound: 'default',
          schedule: {
            on: { hour, minute },
            repeats: true,
            allowWhileIdle: true,
          },
        })
      } else {
        for (const d of days) {
          // Capacitor weekday: 1=Sunday .. 7=Saturday
          toSchedule.push({
            id: stableHabitNotifId(habit.id, d),
            title,
            body,
            sound: 'default',
            schedule: {
              on: { weekday: d + 1, hour, minute },
              repeats: true,
              allowWhileIdle: true,
            },
          })
        }
      }
    }

    if (toSchedule.length > 0) {
      // iOS keeps up to 64 pending local notifications
      await LocalNotifications.schedule({ notifications: toSchedule.slice(0, 60) })
    }
  } catch {
    // Never crash UI on notification sync edge cases
  }
}

export async function sendNativeTestNotification(body: string): Promise<boolean> {
  if (!isNativeApp()) return false
  try {
    const perm = await requestNativeNotificationPermission()
    if (perm !== 'granted') return false
    await LocalNotifications.schedule({
      notifications: [
        {
          id: 99999,
          title: 'Tracky — Daily Promise',
          body,
          sound: 'default',
          schedule: { at: new Date(Date.now() + 2000), allowWhileIdle: true },
        },
      ],
    })
    return true
  } catch {
    return false
  }
}

export async function triggerNativeHaptic(kind: 'light' | 'medium' | 'success'): Promise<void> {
  if (!isNativeApp()) return
  try {
    if (kind === 'success') {
      await Haptics.notification({ type: NotificationType.Success })
    } else if (kind === 'medium') {
      await Haptics.impact({ style: ImpactStyle.Medium })
    } else {
      await Haptics.impact({ style: ImpactStyle.Light })
    }
  } catch {
    // ignore
  }
}
