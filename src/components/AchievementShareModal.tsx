import { useEffect, useState } from 'react'
import { Camera, Check, Copy, Download, Flame, MessageCircle, Share2, Sparkles, X } from 'lucide-react'
import { BRAND_ASSETS } from '../config/brandAssets'
import type { Habit } from '../types/tracky'

interface AchievementShareModalProps {
  userName: string
  streakDays: number
  completedHabits: Habit[]
  totalScheduled: number
  dateLabel: string
  contractSigned: boolean
  onClose: () => void
  onToast: (msg: string, tone?: 'accent' | 'success' | 'danger') => void
}

async function generateAchievementPng(
  userName: string,
  streakDays: number,
  completedHabits: Habit[],
  totalScheduled: number,
  dateLabel: string,
  contractSigned: boolean,
): Promise<Blob | null> {
  const w = 1080
  const h = 1350
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')
  if (!ctx) return null

  // Deep AMOLED gradient backdrop
  const bg = ctx.createLinearGradient(0, 0, w, h)
  bg.addColorStop(0, '#0D0E1F')
  bg.addColorStop(0.5, '#050508')
  bg.addColorStop(1, '#1A0B26')
  ctx.fillStyle = bg
  ctx.fillRect(0, 0, w, h)

  // Glowing radial orbs
  const orb1 = ctx.createRadialGradient(260, 280, 20, 260, 280, 420)
  orb1.addColorStop(0, 'rgba(118, 130, 255, 0.38)')
  orb1.addColorStop(1, 'rgba(118, 130, 255, 0)')
  ctx.fillStyle = orb1
  ctx.fillRect(0, 0, w, h)

  const orb2 = ctx.createRadialGradient(840, 1020, 20, 840, 1020, 420)
  orb2.addColorStop(0, 'rgba(228, 94, 255, 0.30)')
  orb2.addColorStop(1, 'rgba(228, 94, 255, 0)')
  ctx.fillStyle = orb2
  ctx.fillRect(0, 0, w, h)

  // Inner card border
  const pad = 74
  ctx.strokeStyle = 'rgba(255,255,255,0.14)'
  ctx.lineWidth = 3
  ctx.fillStyle = 'rgba(18,18,26,0.82)'
  roundRect(ctx, pad, pad, w - pad * 2, h - pad * 2, 56)
  ctx.fill()
  ctx.stroke()

  // Brand tag
  ctx.textAlign = 'center'
  ctx.fillStyle = '#14CEE3'
  ctx.font = '700 28px Inter, -apple-system, sans-serif'
  ctx.fillText(`${BRAND_ASSETS.appName.toUpperCase()} · ${dateLabel.toUpperCase()}`, w / 2, 182)

  // Big ring badge
  const cx = w / 2
  const cy = 410
  ctx.beginPath()
  ctx.arc(cx, cy, 135, 0, Math.PI * 2)
  const ringGrad = ctx.createLinearGradient(cx - 135, cy - 135, cx + 135, cy + 135)
  ringGrad.addColorStop(0, '#7682FF')
  ringGrad.addColorStop(0.5, '#14CEE3')
  ringGrad.addColorStop(1, '#E45EFF')
  ctx.strokeStyle = ringGrad
  ctx.lineWidth = 22
  ctx.stroke()

  ctx.fillStyle = '#FFFFFF'
  ctx.font = '800 94px Inter, -apple-system, sans-serif'
  ctx.fillText('100%', cx, cy + 28)

  // Title
  ctx.fillStyle = '#FFFFFF'
  ctx.font = '800 60px Inter, -apple-system, sans-serif'
  ctx.fillText('Day Complete! 🎉', cx, 645)

  ctx.fillStyle = 'rgba(255,255,255,0.68)'
  ctx.font = '600 34px Inter, -apple-system, sans-serif'
  ctx.fillText(
    `${userName || 'Champion'} crushed ${completedHabits.length}/${totalScheduled} habits`,
    cx,
    706,
  )

  // Streak pill
  roundRect(ctx, cx - 180, 750, 360, 76, 38)
  ctx.fillStyle = 'rgba(245, 158, 11, 0.2)'
  ctx.fill()
  ctx.strokeStyle = 'rgba(251, 191, 36, 0.55)'
  ctx.lineWidth = 2
  ctx.stroke()
  ctx.fillStyle = '#FCD34D'
  ctx.font = '800 34px Inter, -apple-system, sans-serif'
  ctx.fillText(`🔥 ${streakDays > 0 ? streakDays : 1}-Day Streak`, cx, 800)

  // Completed habits list (up to 5)
  ctx.textAlign = 'left'
  const listStartY = 890
  const displayHabits = completedHabits.slice(0, 5)
  displayHabits.forEach((hab, i) => {
    const y = listStartY + i * 68
    roundRect(ctx, 145, y - 38, w - 290, 56, 20)
    ctx.fillStyle = 'rgba(255,255,255,0.06)'
    ctx.fill()
    ctx.fillStyle = '#FFFFFF'
    ctx.font = '600 28px Inter, -apple-system, sans-serif'
    ctx.fillText(`${hab.emoji}  ${hab.name}`, 175, y)
    ctx.textAlign = 'right'
    ctx.fillStyle = '#34D399'
    ctx.font = '800 28px Inter, -apple-system, sans-serif'
    ctx.fillText('✓', w - 175, y)
    ctx.textAlign = 'left'
  })

  if (completedHabits.length > 5) {
    ctx.textAlign = 'center'
    ctx.fillStyle = 'rgba(255,255,255,0.45)'
    ctx.font = '600 24px Inter, -apple-system, sans-serif'
    ctx.fillText(`+ ${completedHabits.length - 5} more completed`, cx, listStartY + 5 * 68 - 4)
  }

  // Footer promise stamp
  ctx.textAlign = 'center'
  ctx.fillStyle = 'rgba(255,255,255,0.42)'
  ctx.font = '600 24px Inter, -apple-system, sans-serif'
  ctx.fillText(
    contractSigned
      ? `Honoring my signed contract · ${BRAND_ASSETS.appName}`
      : `Tracked with ${BRAND_ASSETS.appName} — ${BRAND_ASSETS.appTagline}`,
    cx,
    h - 118,
  )

  return new Promise((resolve) => canvas.toBlob((blob) => resolve(blob), 'image/png'))
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.lineTo(x + w - r, y)
  ctx.quadraticCurveTo(x + w, y, x + w, y + r)
  ctx.lineTo(x + w, y + h - r)
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h)
  ctx.lineTo(x + r, y + h)
  ctx.quadraticCurveTo(x, y + h, x, y + h - r)
  ctx.lineTo(x, y + r)
  ctx.quadraticCurveTo(x, y, x + r, y)
  ctx.closePath()
}

export function AchievementShareModal({
  userName,
  streakDays,
  completedHabits,
  totalScheduled,
  dateLabel,
  contractSigned,
  onClose,
  onToast,
}: AchievementShareModalProps) {
  const [pngUrl, setPngUrl] = useState<string | null>(null)
  const [pngBlob, setPngBlob] = useState<Blob | null>(null)

  const shareText = `I just completed 100% of my day on ${BRAND_ASSETS.appName}! (${completedHabits.length}/${totalScheduled} habits · ${Math.max(1, streakDays)}-day streak 🔥)${contractSigned ? ' Honoring the contract I signed.' : ''} #Tracky #Habits`

  useEffect(() => {
    let active = true
    generateAchievementPng(
      userName,
      streakDays,
      completedHabits,
      totalScheduled,
      dateLabel,
      contractSigned,
    ).then((blob) => {
      if (!active || !blob) return
      setPngBlob(blob)
      setPngUrl(URL.createObjectURL(blob))
    })
    return () => {
      active = false
    }
  }, [userName, streakDays, completedHabits, totalScheduled, dateLabel, contractSigned])

  useEffect(() => {
    return () => {
      if (pngUrl) URL.revokeObjectURL(pngUrl)
    }
  }, [pngUrl])

  const shareNative = async (platformLabel = 'apps') => {
    try {
      if (pngBlob && typeof navigator !== 'undefined' && navigator.share) {
        const file = new File([pngBlob], `tracky-achievement-${Date.now()}.png`, {
          type: 'image/png',
        })
        const canShareFiles =
          typeof navigator.canShare === 'function' && navigator.canShare({ files: [file] })
        if (canShareFiles) {
          await navigator.share({
            title: `${BRAND_ASSETS.appName} Achievement`,
            text: shareText,
            files: [file],
          })
          return
        }
        await navigator.share({ title: `${BRAND_ASSETS.appName} Achievement`, text: shareText })
        return
      }
    } catch (err) {
      if ((err as { name?: string })?.name === 'AbortError') return
    }
    // Fallback: download image + copy caption
    downloadPng()
    navigator.clipboard?.writeText(shareText).catch(() => {})
    onToast(`Image saved & caption copied — share to ${platformLabel}!`, 'success')
  }

  const downloadPng = () => {
    if (!pngUrl) return
    const a = document.createElement('a')
    a.href = pngUrl
    a.download = `tracky-achievement-${Date.now()}.png`
    a.click()
    onToast('Achievement card saved!', 'success')
  }

  const shareWhatsApp = () => {
    const encoded = encodeURIComponent(shareText)
    window.open(`https://wa.me/?text=${encoded}`, '_blank', 'noopener,noreferrer')
  }

  const shareX = () => {
    const encoded = encodeURIComponent(shareText)
    window.open(`https://twitter.com/intent/tweet?text=${encoded}`, '_blank', 'noopener,noreferrer')
  }

  return (
    <div
      className="fixed inset-0 z-[75] bg-black/88 backdrop-blur-xl flex items-center justify-center p-4 animate-fade-in"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[410px] max-h-[92dvh] overflow-y-auto no-scrollbar rounded-[32px] bg-[#101016] border border-white/14 p-5 space-y-4 animate-pop-in shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#14CEE3]">
            <Sparkles className="w-4 h-4" />
            100% Complete
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="w-9 h-9 rounded-full bg-white/10 flex items-center justify-center text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="text-center">
          <h2 className="text-[22px] font-extrabold leading-tight text-white">
            Share your achievement with your community
          </h2>
          <p className="mt-1 text-xs text-white/55">
            Your achievement card is generated automatically and ready to post.
          </p>
        </div>

        {/* Animated Achievement Card Preview */}
        <div className="relative rounded-[26px] p-[2px] overflow-hidden">
          <div
            className="absolute inset-[-60%] animate-spin-slow opacity-90"
            style={{
              background:
                'conic-gradient(from 0deg, #7682FF, #14CEE3, #E45EFF, #F59E0B, #7682FF)',
            }}
          />
          <div className="relative rounded-[24px] bg-[#0C0C14] p-5 text-center space-y-3 overflow-hidden">
            <div className="text-[10.5px] font-bold uppercase tracking-[0.18em] text-[#14CEE3]">
              {BRAND_ASSETS.appName} · {dateLabel}
            </div>

            <div className="relative mx-auto w-24 h-24 rounded-full flex items-center justify-center">
              <div className="absolute inset-0 rounded-full bg-gradient-to-tr from-[#7682FF] via-[#14CEE3] to-[#E45EFF] animate-pulse opacity-80 blur-md" />
              <div className="relative w-24 h-24 rounded-full border-4 border-[#14CEE3] bg-[#121322] flex flex-col items-center justify-center">
                <span className="text-2xl font-extrabold text-white">100%</span>
                <span className="text-[10px] font-bold text-emerald-400">DONE</span>
              </div>
            </div>

            <div>
              <div className="text-xl font-extrabold text-white">
                {userName || 'You'} crushed today! 🎉
              </div>
              <div className="text-xs text-white/60 mt-0.5">
                {completedHabits.length}/{totalScheduled} habits completed
              </div>
            </div>

            <div className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-amber-500/20 border border-amber-400/40 text-amber-300 text-xs font-extrabold">
              <Flame className="w-3.5 h-3.5 fill-amber-300" />
              {Math.max(1, streakDays)}-day streak
            </div>

            <div className="space-y-1.5 text-left pt-1">
              {completedHabits.slice(0, 4).map((h) => (
                <div
                  key={h.id}
                  className="px-3 py-1.5 rounded-[12px] bg-white/[0.06] flex items-center justify-between text-xs font-semibold text-white/90"
                >
                  <span className="truncate">
                    {h.emoji} {h.name}
                  </span>
                  <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" strokeWidth={3} />
                </div>
              ))}
              {completedHabits.length > 4 && (
                <div className="text-center text-[11px] text-white/45">
                  +{completedHabits.length - 4} more completed
                </div>
              )}
            </div>
          </div>
        </div>

        {/* One-tap Share Buttons */}
        <button
          type="button"
          onClick={() => shareNative('your apps')}
          className="w-full h-13 rounded-full font-bold text-[15.5px] text-white flex items-center justify-center gap-2 active:scale-[0.98] transition shadow-lg"
          style={{
            backgroundColor: 'var(--accent)',
            boxShadow: '0 8px 24px -6px var(--accent-glow)',
          }}
        >
          <Share2 className="w-4.5 h-4.5" /> Share Card Image
        </button>

        <div className="grid grid-cols-3 gap-2">
          <button
            type="button"
            onClick={() => shareNative('Instagram')}
            className="h-11 rounded-[14px] bg-gradient-to-tr from-[#F58529]/25 via-[#DD2A7B]/25 to-[#8134AF]/25 border border-white/12 text-xs font-bold text-white flex items-center justify-center gap-1.5 active:scale-95 transition"
          >
            <Camera className="w-4 h-4" /> Instagram
          </button>
          <button
            type="button"
            onClick={shareWhatsApp}
            className="h-11 rounded-[14px] bg-emerald-500/20 border border-emerald-400/30 text-xs font-bold text-emerald-200 flex items-center justify-center gap-1.5 active:scale-95 transition"
          >
            <MessageCircle className="w-4 h-4" /> WhatsApp
          </button>
          <button
            type="button"
            onClick={shareX}
            className="h-11 rounded-[14px] bg-white/10 border border-white/15 text-xs font-bold text-white flex items-center justify-center gap-1.5 active:scale-95 transition"
          >
            𝕏 Post
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={downloadPng}
            className="h-10 rounded-full bg-white/8 text-xs font-semibold text-white/85 flex items-center justify-center gap-1.5 active:scale-95 transition"
          >
            <Download className="w-3.5 h-3.5" /> Save PNG
          </button>
          <button
            type="button"
            onClick={() => {
              navigator.clipboard?.writeText(shareText).catch(() => {})
              onToast('Caption copied!', 'success')
            }}
            className="h-10 rounded-full bg-white/8 text-xs font-semibold text-white/85 flex items-center justify-center gap-1.5 active:scale-95 transition"
          >
            <Copy className="w-3.5 h-3.5" /> Copy Text
          </button>
        </div>
      </div>
    </div>
  )
}
