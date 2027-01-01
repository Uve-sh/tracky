import { CONTRACT_REMINDER_MESSAGE } from '../data/templates'
import { toDateKey } from './date'
import {
  isNativeApp,
  requestNativeNotificationPermission,
  sendNativeTestNotification,
} from './nativeBridge'

export function isNotificationSupported(): boolean {
  return typeof window !== 'undefined' && 'Notification' in window
}

export function getNotificationPermission(): NotificationPermission | 'unsupported' {
  if (!isNotificationSupported()) return 'unsupported'
  return Notification.permission
}

export function isIosDevice(): boolean {
  if (typeof navigator === 'undefined') return false
  const ua = navigator.userAgent || ''
  return /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
}

export function isStandalonePwa(): boolean {
  if (typeof window === 'undefined') return false
  const nav = window.navigator as Navigator & { standalone?: boolean }
  return window.matchMedia('(display-mode: standalone)').matches || nav.standalone === true
}

export async function registerServiceWorker(): Promise<ServiceWorkerRegistration | null> {
  if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return null
  try {
    const reg = await navigator.serviceWorker.register('./sw.js', { scope: './' })
    return reg
  } catch {
    return null
  }
}

export async function requestNotificationPermission(): Promise<NotificationPermission | 'unsupported'> {
  if (isNativeApp()) {
    return requestNativeNotificationPermission()
  }
  if (!isNotificationSupported()) return 'unsupported'
  try {
    const result = await Notification.requestPermission()
    return result
  } catch {
    return Notification.permission
  }
}

export async function showTrackyNotification(
  title: string,
  body: string,
  tag = 'tracky-contract-reminder',
): Promise<boolean> {
  if (isNativeApp()) {
    return sendNativeTestNotification(body)
  }
  if (!isNotificationSupported() || Notification.permission !== 'granted') {
    return false
  }
  try {
    const reg = await navigator.serviceWorker?.getRegistration()
    if (reg && 'showNotification' in reg) {
      await reg.showNotification(title, {
        body,
        icon: './icons/icon-192.png',
        badge: './icons/icon-192.png',
        tag,
        renotify: true,
        data: { url: './' },
      } as NotificationOptions)
      return true
    }
    new Notification(title, {
      body,
      icon: './icons/icon-192.png',
      tag,
    })
    return true
  } catch {
    return false
  }
}

export function shouldFireDailyReminder(
  targetTime: string,
  lastNotifiedDate: string | null,
  now: Date = new Date(),
): boolean {
  const today = toDateKey(now)
  if (lastNotifiedDate === today) return false
  const [targetH, targetM] = targetTime.split(':').map(Number)
  if (Number.isNaN(targetH) || Number.isNaN(targetM)) return false
  const currentH = now.getHours()
  const currentM = now.getMinutes()
  // Fire right on the target minute (or within 2 minutes if tab briefly slept)
  const targetTotal = targetH * 60 + targetM
  const currentTotal = currentH * 60 + currentM
  return currentTotal >= targetTotal && currentTotal <= targetTotal + 2
}

export async function sendContractReminderNow(): Promise<boolean> {
  return showTrackyNotification('Tracky', CONTRACT_REMINDER_MESSAGE, 'tracky-contract-7am')
}

export function getNextReminderCountdown(targetTime: string): string {
  const [targetH, targetM] = targetTime.split(':').map(Number)
  if (Number.isNaN(targetH) || Number.isNaN(targetM)) return ''
  const now = new Date()
  const next = new Date(now)
  next.setHours(targetH, targetM, 0, 0)
  if (next.getTime() <= now.getTime()) {
    next.setDate(next.getDate() + 1)
  }
  const diffMin = Math.round((next.getTime() - now.getTime()) / 60000)
  const hours = Math.floor(diffMin / 60)
  const mins = diffMin % 60
  if (hours === 0) return `in ${mins}m`
  return `in ${hours}h ${mins}m`
}
