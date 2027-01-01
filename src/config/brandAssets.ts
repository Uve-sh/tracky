/**
 * SINGLE PLACE TO SWAP ALL TRACKY & TRAXI BRAND ASSETS LATER.
 *
 * When your final logo, onboarding character illustrations, or Traxi bot photo are ready:
 * 1. Drop the image files into `public/brand/` (e.g., `/brand/tracky-logo.png`, `/brand/traxi-avatar.png`).
 * 2. Set the corresponding path below instead of `null`.
 * Every component (Onboarding, Header, Traxi button, Traxi chat, Settings) updates automatically.
 */
export const BRAND_ASSETS = {
  appName: 'Tracky',
  appTagline: 'tracks your everyday',
  assistantName: 'Traxi',

  // Set these paths (e.g. '/brand/tracky-logo.png') to replace the temporary vector marks:
  logoUrl: null as string | null,
  heroCharacterUrl: null as string | null,
  traxiAvatarUrl: null as string | null,
}
