import React from 'react'
import { BRAND_ASSETS } from '../config/brandAssets'

/**
 * Original Tracky companion orb (temporary placeholder until final artwork is placed
 * in `BRAND_ASSETS.heroCharacterUrl`).
 */
export function TrackyMascot({
  mood = 'happy',
  size = 128,
}: {
  mood?: 'happy' | 'love' | 'calm' | 'promise'
  size?: number
}) {
  if (BRAND_ASSETS.heroCharacterUrl) {
    return (
      <img
        src={BRAND_ASSETS.heroCharacterUrl}
        alt={BRAND_ASSETS.appName}
        style={{ width: size, height: size }}
        className="object-contain select-none animate-float-slow drop-shadow-[0_14px_30px_rgba(118,130,255,0.35)]"
      />
    )
  }

  return (
    <div
      className="relative flex items-center justify-center select-none animate-float-slow"
      style={{ width: size, height: size }}
    >
      <div
        className="absolute inset-2 rounded-full blur-2xl opacity-55"
        style={{
          background:
            mood === 'love'
              ? 'radial-gradient(circle, #E45EFF 0%, #7682FF 60%, transparent 100%)'
              : mood === 'promise'
                ? 'radial-gradient(circle, #14CEE3 0%, #7682FF 65%, transparent 100%)'
                : 'radial-gradient(circle, #7682FF 0%, #E45EFF 75%, transparent 100%)',
        }}
      />

      <svg
        viewBox="0 0 120 120"
        className="relative w-full h-full drop-shadow-[0_14px_30px_rgba(118,130,255,0.35)]"
        fill="none"
      >
        <defs>
          <linearGradient id="trackyBodyGrad" x1="18" y1="14" x2="102" y2="108" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#949DFF" />
            <stop offset="52%" stopColor="#7682FF" />
            <stop offset="100%" stopColor="#B94DFF" />
          </linearGradient>
          <linearGradient id="trackyShine" x1="30" y1="20" x2="65" y2="55" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.45" />
            <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
          </linearGradient>
        </defs>

        <rect x="16" y="18" width="88" height="86" rx="34" fill="url(#trackyBodyGrad)" />
        <rect x="24" y="24" width="52" height="28" rx="14" fill="url(#trackyShine)" />
        <circle cx="60" cy="11" r="5" fill="#14CEE3" />
        <path d="M60 16 L60 19" stroke="#14CEE3" strokeWidth="3.5" strokeLinecap="round" />

        {mood === 'love' ? (
          <>
            <path
              d="M42 56c0-4 6-6 8-1 2-5 8-3 8 1 0 5-8 9-8 9s-8-4-8-9z"
              transform="translate(-4, 0) scale(0.95)"
              fill="#FF4E8D"
            />
            <path
              d="M42 56c0-4 6-6 8-1 2-5 8-3 8 1 0 5-8 9-8 9s-8-4-8-9z"
              transform="translate(26, 0) scale(0.95)"
              fill="#FF4E8D"
            />
            <path d="M49 74 Q60 85 71 74" stroke="#FFFFFF" strokeWidth="4.5" strokeLinecap="round" />
          </>
        ) : mood === 'promise' ? (
          <>
            <circle cx="46" cy="56" r="5.5" fill="#0B0B14" />
            <circle cx="74" cy="56" r="5.5" fill="#0B0B14" />
            <circle cx="48" cy="54" r="2" fill="#FFFFFF" />
            <circle cx="76" cy="54" r="2" fill="#FFFFFF" />
            <path
              d="M48 73 L56 81 L74 64"
              stroke="#FFFFFF"
              strokeWidth="5"
              strokeLinecap="round"
              strokeLinejoin="round"
              opacity="0.95"
            />
          </>
        ) : mood === 'calm' ? (
          <>
            <path d="M39 58 Q46 51 53 58" stroke="#0B0B14" strokeWidth="4.5" strokeLinecap="round" />
            <path d="M67 58 Q74 51 81 58" stroke="#0B0B14" strokeWidth="4.5" strokeLinecap="round" />
            <path d="M50 74 Q60 81 70 74" stroke="#FFFFFF" strokeWidth="4" strokeLinecap="round" />
          </>
        ) : (
          <>
            <circle cx="46" cy="56" r="6" fill="#0B0B14" />
            <circle cx="74" cy="56" r="6" fill="#0B0B14" />
            <circle cx="48" cy="53.5" r="2.2" fill="#FFFFFF" />
            <circle cx="76" cy="53.5" r="2.2" fill="#FFFFFF" />
            <ellipse cx="36" cy="67" rx="5" ry="3" fill="#FF7AD9" opacity="0.55" />
            <ellipse cx="84" cy="67" rx="5" ry="3" fill="#FF7AD9" opacity="0.55" />
            <path d="M49 72 Q60 82 71 72" stroke="#FFFFFF" strokeWidth="4.5" strokeLinecap="round" />
          </>
        )}
      </svg>
    </div>
  )
}

/**
 * Traxi's avatar — reads `BRAND_ASSETS.traxiAvatarUrl` so the final bot photo
 * can be dropped in with one line change later.
 */
export function TraxiAvatar({ size = 44, pulse = false }: { size?: number; pulse?: boolean }) {
  if (BRAND_ASSETS.traxiAvatarUrl) {
    return (
      <div
        className={`relative rounded-full overflow-hidden shrink-0 border border-white/25 ${
          pulse ? 'ring-2 ring-[#7682FF]/50' : ''
        }`}
        style={{ width: size, height: size }}
      >
        <img
          src={BRAND_ASSETS.traxiAvatarUrl}
          alt={BRAND_ASSETS.assistantName}
          className="w-full h-full object-cover"
        />
      </div>
    )
  }

  return (
    <div
      className="relative flex items-center justify-center rounded-full shrink-0 overflow-hidden select-none"
      style={{
        width: size,
        height: size,
        background: 'linear-gradient(135deg, #14CEE3 0%, #7682FF 52%, #E45EFF 100%)',
        boxShadow: pulse ? '0 0 22px rgba(118, 130, 255, 0.55)' : undefined,
      }}
    >
      <svg viewBox="0 0 64 64" className="w-[78%] h-[78%]" fill="none">
        <path
          d="M32 6 L37 22 L53 27 L37 32 L32 48 L27 32 L11 27 L27 22 Z"
          fill="#FFFFFF"
          fillOpacity="0.95"
        />
        <circle cx="26" cy="27" r="2.6" fill="#17172A" />
        <circle cx="38" cy="27" r="2.6" fill="#17172A" />
        <path d="M27.5 34 Q32 38 36.5 34" stroke="#17172A" strokeWidth="2.4" strokeLinecap="round" />
        <circle cx="48" cy="14" r="3.5" fill="#FFE66D" />
      </svg>
    </div>
  )
}

export function HexBadge({
  children,
  accent = '#7682ff',
  unlocked = false,
  size = 64,
}: {
  children?: React.ReactNode
  accent?: string
  unlocked?: boolean
  size?: number
}) {
  return (
    <div className="relative flex items-center justify-center shrink-0" style={{ width: size, height: size }}>
      <svg viewBox="0 0 100 100" className="w-full h-full">
        <polygon
          points="50,6 90,28 90,72 50,94 10,72 10,28"
          fill={unlocked ? accent : '#E5E7EB'}
          fillOpacity={unlocked ? 0.2 : 0.14}
          stroke={unlocked ? accent : 'rgba(255,255,255,0.45)'}
          strokeWidth="5"
          strokeLinejoin="round"
        />
        <polygon
          points="50,15 82,33 82,67 50,85 18,67 18,33"
          fill={unlocked ? accent : '#D4D4D8'}
          fillOpacity={unlocked ? 0.95 : 0.9}
          stroke={unlocked ? '#FFFFFF' : '#F4F4F5'}
          strokeWidth="2.5"
          strokeLinejoin="round"
          strokeOpacity="0.65"
        />
      </svg>
      <div className="absolute inset-0 flex items-center justify-center text-xl">{children}</div>
    </div>
  )
}

export function TrackyLogoMark({ size = 28 }: { size?: number }) {
  if (BRAND_ASSETS.logoUrl) {
    return (
      <img
        src={BRAND_ASSETS.logoUrl}
        alt={BRAND_ASSETS.appName}
        width={size}
        height={size}
        className="rounded-[9px] object-contain"
      />
    )
  }

  return (
    <svg width={size} height={size} viewBox="0 0 40 40" fill="none">
      <defs>
        <linearGradient id="tMarkGrad" x1="4" y1="4" x2="36" y2="36" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#7682FF" />
          <stop offset="100%" stopColor="#D94DFF" />
        </linearGradient>
      </defs>
      <rect x="2" y="2" width="36" height="36" rx="11" fill="url(#tMarkGrad)" />
      <path
        d="M12.5 20.5 L18 26 L28 14"
        stroke="#FFFFFF"
        strokeWidth="3.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}
