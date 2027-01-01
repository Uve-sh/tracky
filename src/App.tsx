import React, { useState } from 'react'
import { BarChart3, Flag, List, Settings } from 'lucide-react'
import { AchievementShareModal } from './components/AchievementShareModal'
import { AlarmOverlay } from './components/AlarmOverlay'
import { TraxiAvatar } from './components/BrandArt'
import { GoalsTab } from './components/GoalsTab'
import { HabitsTab } from './components/HabitsTab'
import { OnboardingFlow } from './components/OnboardingFlow'
import { SettingsTab } from './components/SettingsTab'
import { StatisticsTab } from './components/StatisticsTab'
import { TraxiDrawer } from './components/TraxiDrawer'
import { BRAND_ASSETS } from './config/brandAssets'
import { TrackyProvider, useTracky } from './state/store'
import type { AppTab } from './types/tracky'
import { getOverallDailyStreak, isHabitScheduledOn, toDateKey } from './utils/date'
import { unlockAudioOnGesture } from './utils/sound'

function TrackyShell() {
  const {
    state,
    activeToast,
    activeAlarm,
    dismissAlarm,
    snoozeAlarm,
    setHabitDayStatus,
    showAchievementModal,
    closeAchievementModal,
    showToast,
  } = useTracky()
  const [tab, setTab] = useState<AppTab>('habits')
  const [traxiOpen, setTraxiOpen] = useState(false)

  const navItems: { id: AppTab; label: string; icon: React.ReactNode }[] = [
    { id: 'habits', label: 'Habits', icon: <List className="w-5 h-5" strokeWidth={2.5} /> },
    { id: 'statistics', label: 'Statistics', icon: <BarChart3 className="w-5 h-5" strokeWidth={2.4} /> },
    { id: 'goals', label: 'Goals', icon: <Flag className="w-5 h-5" strokeWidth={2.4} /> },
    { id: 'settings', label: 'Settings', icon: <Settings className="w-5 h-5" strokeWidth={2.3} /> },
  ]

  return (
    <div
      className="min-h-dvh w-full flex items-center justify-center md:py-6"
      onPointerDown={() => unlockAudioOnGesture()}
    >
      <div className="w-full h-dvh md:h-[min(860px,calc(100dvh-48px))] md:max-w-[430px] md:rounded-[44px] md:border md:border-white/12 md:shadow-[0_30px_90px_-15px_rgba(0,0,0,0.9)] bg-black flex flex-col relative overflow-hidden">
        {!state.onboarding.completed ? (
          <OnboardingFlow />
        ) : (
          <>
            {tab === 'habits' && <HabitsTab />}
            {tab === 'statistics' && <StatisticsTab />}
            {tab === 'goals' && <GoalsTab />}
            {tab === 'settings' && <SettingsTab onNavigateTab={setTab} />}

            {/* Floating Traxi Assistant Trigger Button (accessible on every tab) */}
            <button
              type="button"
              onClick={() => setTraxiOpen(true)}
              aria-label={`Open ${BRAND_ASSETS.assistantName} Assistant`}
              className="absolute right-4 bottom-[96px] z-40 rounded-full p-0.5 active:scale-90 transition shadow-[0_12px_30px_-4px_rgba(118,130,255,0.65)] group"
            >
              <TraxiAvatar size={54} pulse />
              <span className="absolute -top-1 -left-1 px-1.5 py-0.5 rounded-full bg-black border border-white/20 text-[9px] font-extrabold text-[#14CEE3] tracking-wide">
                {BRAND_ASSETS.assistantName}
              </span>
            </button>

            {/* Floating Translucent Pill Tab Bar */}
            <nav
              aria-label="Primary Navigation"
              className="absolute bottom-0 inset-x-0 px-4 pb-safe pointer-events-none z-40"
            >
              <div className="glass-pill rounded-[34px] p-1.5 grid grid-cols-4 gap-1 pointer-events-auto shadow-[0_18px_40px_-8px_rgba(0,0,0,0.85)]">
                {navItems.map((item) => {
                  const active = tab === item.id
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setTab(item.id)}
                      className={`h-[54px] rounded-[28px] flex flex-col items-center justify-center gap-0.5 transition active:scale-95 ${
                        active ? 'bg-white/12' : 'hover:bg-white/5'
                      }`}
                    >
                      <span
                        className="transition-colors"
                        style={{ color: active ? 'var(--accent)' : '#FFFFFF' }}
                      >
                        {item.icon}
                      </span>
                      <span
                        className="text-[11px] font-semibold leading-none mt-0.5 transition-colors"
                        style={{ color: active ? 'var(--accent)' : 'rgba(255,255,255,0.85)' }}
                      >
                        {item.label}
                      </span>
                    </button>
                  )
                })}
              </div>
            </nav>

            {traxiOpen && <TraxiDrawer onClose={() => setTraxiOpen(false)} />}

            {activeAlarm && (
              <AlarmOverlay
                habit={activeAlarm}
                volume={state.settings.soundVolume}
                onComplete={() => {
                  setHabitDayStatus(activeAlarm.id, toDateKey(), 'completed')
                  dismissAlarm()
                }}
                onSnooze={snoozeAlarm}
                onDismiss={dismissAlarm}
              />
            )}

            {showAchievementModal && (() => {
              const today = toDateKey()
              const scheduled = state.habits.filter((h) => isHabitScheduledOn(h, today))
              const completed = scheduled.filter((h) => state.logs[h.id]?.[today]?.status === 'completed')
              const streak = getOverallDailyStreak(state.habits, state.logs, state.vacations, today)
              return (
                <AchievementShareModal
                  userName={state.onboarding.name || 'You'}
                  streakDays={streak}
                  completedHabits={completed.length ? completed : scheduled}
                  totalScheduled={Math.max(1, scheduled.length)}
                  dateLabel={new Date().toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}
                  contractSigned={state.contract.signed}
                  onClose={closeAchievementModal}
                  onToast={showToast}
                />
              )
            })()}
          </>
        )}

        {/* Toast Notification */}
        {activeToast && (
          <div className="fixed md:absolute top-4 inset-x-4 z-[70] flex justify-center pointer-events-none pt-safe">
            <div
              className="px-4 py-2.5 rounded-full text-xs font-bold text-white shadow-2xl border backdrop-blur-xl animate-pop-in"
              style={{
                backgroundColor:
                  activeToast.tone === 'danger'
                    ? 'rgba(220, 38, 38, 0.92)'
                    : activeToast.tone === 'success'
                      ? 'rgba(16, 185, 129, 0.92)'
                      : 'rgba(28, 28, 38, 0.94)',
                borderColor: 'rgba(255,255,255,0.16)',
              }}
            >
              {activeToast.text}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

export function App() {
  return (
    <TrackyProvider>
      <TrackyShell />
    </TrackyProvider>
  )
}

export default App
