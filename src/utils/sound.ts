let audioCtx: AudioContext | null = null
let masterGain: GainNode | null = null
let compressor: DynamicsCompressorNode | null = null

function getAudioChain(): { ctx: AudioContext; out: AudioNode } | null {
  if (typeof window === 'undefined') return null
  const Ctx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
  if (!Ctx) return null
  if (!audioCtx) {
    audioCtx = new Ctx()
    compressor = audioCtx.createDynamicsCompressor()
    compressor.threshold.setValueAtTime(-12, audioCtx.currentTime)
    compressor.knee.setValueAtTime(16, audioCtx.currentTime)
    compressor.ratio.setValueAtTime(6, audioCtx.currentTime)
    compressor.attack.setValueAtTime(0.002, audioCtx.currentTime)
    compressor.release.setValueAtTime(0.12, audioCtx.currentTime)

    masterGain = audioCtx.createGain()
    masterGain.gain.setValueAtTime(1.0, audioCtx.currentTime)

    compressor.connect(masterGain)
    masterGain.connect(audioCtx.destination)
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {})
  }
  return { ctx: audioCtx, out: compressor || audioCtx.destination }
}

/**
 * Louder, punchier completion tick sound (crisp transient snap + bright confirmation pop).
 * Falls back cleanly to a boosted harmonic chime if the user prefers `loud_chime`.
 */
export function playChime(
  type: 'complete' | 'tap' | 'celebrate' | 'timer',
  enabled: boolean,
  volume = 0.95,
  style: 'crisp_tick' | 'loud_chime' = 'crisp_tick',
) {
  if (!enabled) return
  try {
    const chain = getAudioChain()
    if (!chain) return
    const { ctx, out } = chain
    const now = ctx.currentTime
    const vol = Math.max(0.15, Math.min(1.2, volume))

    const tone = (
      freqStart: number,
      freqEnd: number,
      startOffset: number,
      duration: number,
      gainPeak: number,
      wave: OscillatorType = 'triangle',
    ) => {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = wave
      osc.frequency.setValueAtTime(freqStart, now + startOffset)
      if (freqEnd !== freqStart) {
        osc.frequency.exponentialRampToValueAtTime(freqEnd, now + startOffset + duration)
      }
      gain.gain.setValueAtTime(0.0001, now + startOffset)
      gain.gain.linearRampToValueAtTime(gainPeak * vol, now + startOffset + 0.004)
      gain.gain.exponentialRampToValueAtTime(0.0001, now + startOffset + duration)
      osc.connect(gain)
      gain.connect(out)
      osc.start(now + startOffset)
      osc.stop(now + startOffset + duration + 0.02)
    }

    const noiseSnap = (startOffset: number, duration: number, peak: number) => {
      const bufferSize = Math.floor(ctx.sampleRate * duration)
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate)
      const data = buffer.getChannelData(0)
      for (let i = 0; i < bufferSize; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.25))
      }
      const noise = ctx.createBufferSource()
      noise.buffer = buffer

      const filter = ctx.createBiquadFilter()
      filter.type = 'bandpass'
      filter.frequency.setValueAtTime(2400, now + startOffset)
      filter.Q.setValueAtTime(1.8, now + startOffset)

      const gain = ctx.createGain()
      gain.gain.setValueAtTime(peak * vol, now + startOffset)
      gain.gain.exponentialRampToValueAtTime(0.0001, now + startOffset + duration)

      noise.connect(filter)
      filter.connect(gain)
      gain.connect(out)
      noise.start(now + startOffset)
      noise.stop(now + startOffset + duration + 0.01)
    }

    if (type === 'tap') {
      noiseSnap(0, 0.022, 0.22)
      tone(680, 420, 0, 0.06, 0.14, 'triangle')
      return
    }

    if (type === 'complete') {
      if (style === 'crisp_tick') {
        // Punchy physical tick click + satisfying bright confirmation pop
        noiseSnap(0, 0.032, 0.55)
        tone(1450, 520, 0, 0.045, 0.42, 'square')
        tone(740, 1180, 0.028, 0.13, 0.34, 'triangle')
        tone(1174.66, 1174.66, 0.065, 0.26, 0.28, 'sine')
      } else {
        // Louder version of the original Tracky harmonic chime
        tone(587.33, 587.33, 0, 0.22, 0.42, 'triangle')
        tone(880, 880, 0.075, 0.34, 0.46, 'triangle')
        tone(1174.66, 1174.66, 0.12, 0.28, 0.22, 'sine')
      }
      return
    }

    if (type === 'celebrate' || type === 'timer') {
      noiseSnap(0, 0.03, 0.35)
      tone(523.25, 523.25, 0, 0.18, 0.34, 'triangle')
      tone(659.25, 659.25, 0.09, 0.2, 0.36, 'triangle')
      tone(783.99, 783.99, 0.18, 0.24, 0.38, 'triangle')
      tone(1046.5, 1046.5, 0.28, 0.42, 0.42, 'sine')
    }
  } catch {
    // Ignore audio errors on restricted environments
  }
}

export function triggerHaptic(kind: 'light' | 'medium' | 'success', enabled: boolean) {
  if (!enabled) return
  if (isNativeApp()) {
    triggerNativeHaptic(kind)
    return
  }
  if (typeof navigator === 'undefined' || !('vibrate' in navigator)) return
  try {
    if (kind === 'light') navigator.vibrate(12)
    else if (kind === 'medium') navigator.vibrate(25)
    else navigator.vibrate([18, 35, 32])
  } catch {
    // iOS Safari may ignore vibrate
  }
}

import { getAlarmWavUrl } from './calendarAlarm'
import { isNativeApp, triggerNativeHaptic } from './nativeBridge'

let alarmInterval: number | null = null
let alarmAudioEl: HTMLAudioElement | null = null

export function unlockAudioOnGesture() {
  try {
    getAudioChain()
    if (!alarmAudioEl && typeof Audio !== 'undefined') {
      alarmAudioEl = new Audio(getAlarmWavUrl())
      alarmAudioEl.loop = true
      alarmAudioEl.preload = 'auto'
    }
  } catch {
    // ignore
  }
}

export function startAlarmSound(volume = 1.0) {
  stopAlarmSound()
  // 1. Reliable HTML5 <audio> WAV loop (works much better on iOS Safari!)
  try {
    if (!alarmAudioEl && typeof Audio !== 'undefined') {
      alarmAudioEl = new Audio(getAlarmWavUrl())
      alarmAudioEl.loop = true
      alarmAudioEl.preload = 'auto'
    }
    if (alarmAudioEl) {
      alarmAudioEl.volume = Math.max(0.4, Math.min(1.0, volume))
      alarmAudioEl.currentTime = 0
      alarmAudioEl.play().catch(() => {})
    }
  } catch {
    // fallback to Web Audio below
  }

  // 2. Companion Web Audio ring + vibration
  const ring = () => {
    try {
      const chain = getAudioChain()
      if (!chain) return
      const { ctx, out } = chain
      const now = ctx.currentTime
      const vol = Math.max(0.4, Math.min(1.2, volume))
      ;[0, 0.22, 0.44].forEach((offset, idx) => {
        const osc = ctx.createOscillator()
        const gain = ctx.createGain()
        osc.type = 'triangle'
        osc.frequency.setValueAtTime(idx === 2 ? 1046.5 : 880, now + offset)
        gain.gain.setValueAtTime(0.0001, now + offset)
        gain.gain.linearRampToValueAtTime(0.48 * vol, now + offset + 0.015)
        gain.gain.exponentialRampToValueAtTime(0.0001, now + offset + 0.19)
        osc.connect(gain)
        gain.connect(out)
        osc.start(now + offset)
        osc.stop(now + offset + 0.21)
      })
      if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
        navigator.vibrate([220, 100, 220, 100, 320])
      }
    } catch {
      // ignore restricted audio contexts
    }
  }
  ring()
  alarmInterval = window.setInterval(ring, 1500)
}

export function stopAlarmSound() {
  if (alarmAudioEl) {
    try {
      alarmAudioEl.pause()
      alarmAudioEl.currentTime = 0
    } catch {
      // ignore
    }
  }
  if (alarmInterval !== null) {
    window.clearInterval(alarmInterval)
    alarmInterval = null
  }
}
