import React, { useRef, useState } from 'react'
import {
  ArchiveRestore,
  Award,
  Bell,
  ChevronRight,
  Cloud,
  Download,
  Eye,
  FileSignature,
  Flag,
  Folder,
  HelpCircle,
  Palmtree,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Share,
  SlidersHorizontal,
  Smartphone,
  Trash2,
  Upload,
  Volume2,
  X,
} from 'lucide-react'
import { ACCENT_PRESETS, CONTRACT_REMINDER_MESSAGE } from '../data/templates'
import { useTracky } from '../state/store'
import type { AppTab } from '../types/tracky'
import { getBestStreak, toDateKey } from '../utils/date'
import { exportContractSystemAlarm } from '../utils/calendarAlarm'
import { playChime } from '../utils/sound'
import {
  getNextReminderCountdown,
  getNotificationPermission,
  isIosDevice,
  isStandalonePwa,
  requestNotificationPermission,
  sendContractReminderNow,
} from '../utils/notifications'
import { HexBadge } from './BrandArt'
import { SignaturePad } from './SignaturePad'

type SettingsSheet =
  | null
  | 'contract'
  | 'appearance'
  | 'general'
  | 'sounds'
  | 'sync'
  | 'groups'
  | 'vacations'
  | 'achievements'
  | 'archived'
  | 'help'

export function SettingsTab({ onNavigateTab }: { onNavigateTab: (tab: AppTab) => void }) {
  const {
    state,
    updateSettings,
    updateProfileName,
    updateContractSignature,
    updateContractPoints,
    updateContractReminder,
    resetOnboarding,
    archiveHabit,
    deleteHabit,
    addGroup,
    deleteGroup,
    addVacation,
    deleteVacation,
    exportBackupJson,
    importBackupJson,
    clearAllData,
    showToast,
  } = useTracky()

  const [search, setSearch] = useState('')
  const [sheet, setSheet] = useState<SettingsSheet>(null)
  const [reSigning, setReSigning] = useState(false)
  const [newSig, setNewSig] = useState<string | null>(null)
  const [editingPointIdx, setEditingPointIdx] = useState<number | null>(null)
  const [editingPointDraft, setEditingPointDraft] = useState('')
  const [newPointText, setNewPointText] = useState('')
  const [newGroupName, setNewGroupName] = useState('')
  const [newVacLabel, setNewVacLabel] = useState('')
  const [newVacStart, setNewVacStart] = useState(toDateKey())
  const [newVacEnd, setNewVacEnd] = useState(toDateKey())
  const fileRef = useRef<HTMLInputElement | null>(null)

  const q = search.trim().toLowerCase()
  const matches = (label: string) => !q || label.toLowerCase().includes(q)

  const archivedHabits = state.habits.filter((h) => h.archived)
  const totalCompletions = Object.values(state.logs).reduce(
    (sum, map) => sum + Object.values(map).filter((e) => e.status === 'completed').length,
    0,
  )
  const bestStreak = getBestStreak(state.habits, state.logs, state.vacations, 120)

  const handleTestNotification = async () => {
    let perm = getNotificationPermission()
    if (perm === 'default') {
      perm = await requestNotificationPermission()
      updateSettings({ notificationsPermission: perm })
    }
    if (perm === 'granted') {
      const ok = await sendContractReminderNow()
      showToast(ok ? 'Test notification sent!' : 'Notification triggered in-app', 'success')
    } else if (perm === 'unsupported') {
      showToast('In-app preview: ' + CONTRACT_REMINDER_MESSAGE, 'accent')
    } else {
      showToast('Notifications blocked — allow in browser/iPhone Settings', 'danger')
    }
  }

  const handleExport = () => {
    const json = exportBackupJson()
    const blob = new Blob([json], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `tracky-backup-${toDateKey()}.json`
    a.click()
    URL.revokeObjectURL(url)
    showToast('Backup JSON downloaded', 'success')
  }

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        importBackupJson(reader.result)
      }
    }
    reader.readAsText(file)
    e.target.value = ''
  }

  const signedDateLabel = state.contract.signedAt
    ? new Date(state.contract.signedAt).toLocaleDateString(undefined, {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      })
    : 'Not signed yet'

  return (
    <div className="flex-1 flex flex-col min-h-0">
      <div className="pt-safe px-5 pb-2 text-center">
        <h1 className="text-[20px] font-bold tracking-tight">Settings</h1>
      </div>

      <div className="flex-1 overflow-y-auto px-5 pb-28 space-y-5 no-scrollbar">
        {/* Search */}
        <div className="h-12 rounded-full bg-[#151519] border border-white/8 px-4 flex items-center gap-2.5">
          <Search className="w-4.5 h-4.5 text-white/45" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search"
            className="flex-1 bg-transparent text-[15.5px] text-white placeholder:text-white/40 outline-none"
          />
        </div>

        {/* PROMINENT "MY CONTRACT" CARD (replaces old Grit Premium upsell!) */}
        {matches('contract promise signature 7am reminder') && (
          <button
            type="button"
            onClick={() => {
              setReSigning(false)
              setSheet('contract')
            }}
            className="w-full rounded-[26px] bg-gradient-to-br from-[#1C1D33] via-[#15151C] to-[#121216] border border-[#7682FF]/35 p-5 text-left transition active:scale-[0.985] shadow-lg"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-[#14CEE3]">
                  <FileSignature className="w-3.5 h-3.5" />
                  My Signed Contract
                </div>
                <div className="mt-1.5 text-[21px] font-extrabold text-white">
                  {state.contract.signed
                    ? `Promised by ${state.contract.signerName || state.onboarding.name || 'You'}`
                    : 'Sign Your Contract'}
                </div>
                <div className="mt-1 text-xs text-white/55">
                  {state.contract.signed ? `Signed ${signedDateLabel}` : 'Tap to commit & sign'} ·{' '}
                  {state.contract.dailyReminderEnabled
                    ? `Daily ${state.contract.dailyReminderTime} (${getNextReminderCountdown(state.contract.dailyReminderTime)})`
                    : 'Reminder paused'}
                </div>
              </div>
              <ChevronRight className="w-5 h-5 text-white/45 shrink-0 mt-1" />
            </div>

            {state.contract.signatureDataUrl && (
              <div className="mt-3.5 rounded-[14px] bg-black/45 border border-white/8 px-3 py-2 flex items-center justify-between">
                <img
                  src={state.contract.signatureDataUrl}
                  alt="Your contract signature"
                  className="h-9 max-w-[170px] object-contain opacity-95"
                />
                <span className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-white/8 text-white/70">
                  View
                </span>
              </div>
            )}
          </button>
        )}

        {/* Group 1 */}
        <div className="rounded-[24px] bg-[#141418] border border-white/8 divide-y divide-white/6 overflow-hidden">
          {matches('appearance dark accent theme') && (
            <SettingsRow
              icon={<Eye className="w-4.5 h-4.5 text-white" />}
              iconBg="#6366F1"
              label="Appearance"
              detail="Dark only"
              onClick={() => setSheet('appearance')}
            />
          )}
          {matches('general profile name reminder 7am onboarding') && (
            <SettingsRow
              icon={<SlidersHorizontal className="w-4.5 h-4.5 text-white" />}
              iconBg="#52525B"
              label="General"
              onClick={() => setSheet('general')}
            />
          )}
          {matches('sounds audio chimes haptics') && (
            <SettingsRow
              icon={<Volume2 className="w-4.5 h-4.5 text-white" />}
              iconBg="#EF4444"
              label="Sounds"
              detail={state.settings.soundsEnabled ? 'On' : 'Off'}
              onClick={() => setSheet('sounds')}
            />
          )}
          {matches('data sync backup export import cloud') && (
            <SettingsRow
              icon={<Cloud className="w-4.5 h-4.5 text-white" />}
              iconBg="#0EA5E9"
              label="Data & Sync"
              onClick={() => setSheet('sync')}
            />
          )}
        </div>

        {/* Data Section */}
        <div>
          <h2 className="text-sm font-semibold text-white/50 mb-2 px-1">Data</h2>
          <div className="rounded-[24px] bg-[#141418] border border-white/8 divide-y divide-white/6 overflow-hidden">
            {matches('groups categories') && (
              <SettingsRow
                icon={<Folder className="w-4.5 h-4.5 text-white" />}
                iconBg="#6366F1"
                label="Groups"
                detail={`${state.groups.length}`}
                onClick={() => setSheet('groups')}
              />
            )}
            {matches('vacations pause streak') && (
              <SettingsRow
                icon={<Palmtree className="w-4.5 h-4.5 text-white" />}
                iconBg="#22C55E"
                label="Vacations"
                detail={state.vacations.length ? `${state.vacations.length}` : undefined}
                onClick={() => setSheet('vacations')}
              />
            )}
            {matches('achievements badges') && (
              <SettingsRow
                icon={<Award className="w-4.5 h-4.5 text-white" />}
                iconBg="#F59E0B"
                label="Achievements"
                onClick={() => setSheet('achievements')}
              />
            )}
            {matches('goals challenges') && (
              <SettingsRow
                icon={<Flag className="w-4.5 h-4.5 text-white" />}
                iconBg="#F43F5E"
                label="Goals"
                onClick={() => onNavigateTab('goals')}
              />
            )}
            {matches('archived habits restore') && (
              <SettingsRow
                icon={<ArchiveRestore className="w-4.5 h-4.5 text-white" />}
                iconBg="#D946EF"
                label="Archived Habits"
                detail={archivedHabits.length ? `${archivedHabits.length}` : undefined}
                onClick={() => setSheet('archived')}
              />
            )}
          </div>
        </div>

        {/* Help & Support / Install on iPhone */}
        <div className="rounded-[24px] bg-[#141418] border border-white/8 overflow-hidden">
          {matches('help support install iphone pwa') && (
            <SettingsRow
              icon={<HelpCircle className="w-4.5 h-4.5 text-white" />}
              iconBg="#06B6D4"
              label="Help & Install on iPhone"
              onClick={() => setSheet('help')}
            />
          )}
        </div>

        <div className="text-center text-xs text-white/30 pt-1">
          Tracky v1.0 · All features unlocked
        </div>
      </div>

      {/* SHEET MODALS */}
      {sheet && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-end justify-center animate-fade-in"
          onClick={() => setSheet(null)}
        >
          <div
            className="w-full max-w-[460px] rounded-t-[30px] bg-[#111115] border-t border-white/12 p-5 pb-safe max-h-[88dvh] overflow-y-auto no-scrollbar animate-sheet-up space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-1">
              <h3 className="text-xl font-extrabold capitalize">
                {sheet === 'contract'
                  ? 'My Contract'
                  : sheet === 'sync'
                    ? 'Data & Sync'
                    : sheet === 'help'
                      ? 'Install on iPhone & Help'
                      : sheet}
              </h3>
              <button
                type="button"
                onClick={() => setSheet(null)}
                className="w-9 h-9 rounded-full bg-white/10 flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* CONTRACT SHEET */}
            {sheet === 'contract' && (
              <div className="space-y-4">
                <div className="rounded-[22px] bg-[#18181F] border border-white/10 p-4 space-y-3">
                  <div className="text-xs font-bold uppercase tracking-[0.14em] text-[#14CEE3]">
                    Promise signed on {signedDateLabel}
                  </div>
                  <ul className="space-y-2">
                    {state.contract.points.map((p, idx) => (
                      <li key={idx} className="rounded-[12px] bg-white/[0.03] border border-white/6 px-3 py-2 flex items-center gap-2">
                        {editingPointIdx === idx ? (
                          <div className="flex-1 flex gap-1.5">
                            <input
                              type="text"
                              value={editingPointDraft}
                              onChange={(e) => setEditingPointDraft(e.target.value)}
                              className="flex-1 bg-[#25252D] rounded-lg px-2.5 py-1 text-sm text-white outline-none"
                              autoFocus
                            />
                            <button
                              type="button"
                              onClick={() => {
                                if (!editingPointDraft.trim()) return
                                updateContractPoints(
                                  state.contract.points.map((pt, i) =>
                                    i === idx ? editingPointDraft.trim() : pt,
                                  ),
                                )
                                setEditingPointIdx(null)
                              }}
                              className="px-2.5 py-1 rounded-lg text-xs font-bold text-white"
                              style={{ backgroundColor: 'var(--accent)' }}
                            >
                              Save
                            </button>
                          </div>
                        ) : (
                          <>
                            <span className="w-2 h-2 rounded-full bg-[#7682FF] shrink-0" />
                            <span className="flex-1 text-[14.5px] font-semibold text-white/95">
                              {p}
                            </span>
                            <button
                              type="button"
                              onClick={() => {
                                setEditingPointIdx(idx)
                                setEditingPointDraft(p)
                              }}
                              className="p-1 text-white/35 hover:text-white"
                              aria-label="Edit promise"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                if (state.contract.points.length <= 1) {
                                  showToast('Keep at least 1 promise', 'danger')
                                  return
                                }
                                updateContractPoints(state.contract.points.filter((_, i) => i !== idx))
                              }}
                              className="p-1 text-white/35 hover:text-rose-400"
                              aria-label="Remove promise"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </>
                        )}
                      </li>
                    ))}
                  </ul>

                  <div className="flex gap-2 pt-1">
                    <input
                      type="text"
                      value={newPointText}
                      onChange={(e) => setNewPointText(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && newPointText.trim()) {
                          updateContractPoints([...state.contract.points, newPointText.trim()])
                          setNewPointText('')
                        }
                      }}
                      placeholder="Add another promise..."
                      className="flex-1 h-10 rounded-[12px] bg-[#23232C] px-3 text-sm text-white placeholder:text-white/35 outline-none"
                    />
                    <button
                      type="button"
                      disabled={!newPointText.trim()}
                      onClick={() => {
                        updateContractPoints([...state.contract.points, newPointText.trim()])
                        setNewPointText('')
                      }}
                      className="h-10 px-3.5 rounded-[12px] bg-white/12 text-xs font-bold text-white disabled:opacity-35"
                    >
                      + Add
                    </button>
                  </div>

                  {!reSigning ? (
                    <div className="pt-2">
                      {state.contract.signatureDataUrl ? (
                        <div className="rounded-[16px] bg-black/55 border border-white/10 p-4 flex flex-col items-center">
                          <img
                            src={state.contract.signatureDataUrl}
                            alt="Saved signature"
                            className="h-24 object-contain"
                          />
                          <div className="mt-2 pt-2 border-t border-white/10 w-full text-center text-xs text-white/45">
                            {state.contract.signerName || state.onboarding.name || 'Signed'}
                          </div>
                        </div>
                      ) : (
                        <div className="text-sm text-white/45">No signature saved yet.</div>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          setNewSig(null)
                          setReSigning(true)
                        }}
                        className="mt-3 w-full h-11 rounded-full bg-white/10 text-sm font-semibold text-white active:scale-95 transition"
                      >
                        Re-sign Contract
                      </button>
                    </div>
                  ) : (
                    <div className="pt-2 space-y-3">
                      <SignaturePad
                        onChange={setNewSig}
                        signerName={state.contract.signerName || state.onboarding.name}
                      />
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => setReSigning(false)}
                          className="flex-1 h-11 rounded-full bg-white/10 font-semibold text-sm"
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          disabled={!newSig}
                          onClick={() => {
                            if (newSig) {
                              updateContractSignature(
                                newSig,
                                state.contract.signerName || state.onboarding.name,
                              )
                              setReSigning(false)
                            }
                          }}
                          className="flex-1 h-11 rounded-full font-bold text-sm text-white disabled:opacity-40"
                          style={{ backgroundColor: 'var(--accent)' }}
                        >
                          Save Signature
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                {/* Daily 7:00 AM Reminder Config */}
                <div className="rounded-[22px] bg-[#18181F] border border-white/10 p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <Bell className="w-5 h-5" style={{ color: 'var(--accent)' }} />
                      <div>
                        <div className="font-bold text-[15px]">Daily Contract Reminder</div>
                        <div className="text-xs text-white/50">
                          &ldquo;{state.contract.dailyReminderMessage || CONTRACT_REMINDER_MESSAGE}&rdquo;
                        </div>
                      </div>
                    </div>
                    <Switch
                      checked={state.contract.dailyReminderEnabled}
                      onChange={(v) => updateContractReminder(v)}
                    />
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-white/8">
                    <span className="text-sm font-medium text-white/75">Exact Time</span>
                    <input
                      type="time"
                      value={state.contract.dailyReminderTime}
                      onChange={(e) =>
                        updateContractReminder(state.contract.dailyReminderEnabled, e.target.value)
                      }
                      className="bg-[#25252D] rounded-xl px-3 py-1.5 text-sm font-bold text-white outline-none"
                    />
                  </div>

                  <button
                    type="button"
                    onClick={handleTestNotification}
                    className="w-full h-11 rounded-full font-bold text-sm text-white active:scale-[0.98] transition"
                    style={{ backgroundColor: 'var(--accent)' }}
                  >
                    Send Test 7:00 AM Notification
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      exportContractSystemAlarm(
                        state.contract.dailyReminderTime,
                        state.contract.dailyReminderMessage || CONTRACT_REMINDER_MESSAGE,
                      )
                      showToast('Opening iPhone System Alert (.ics)...', 'success')
                    }}
                    className="w-full h-11 rounded-full bg-sky-500/20 border border-sky-400/35 font-bold text-sm text-sky-300 active:scale-[0.98] transition"
                  >
                    📅 Add Real 7:00 AM iPhone System Alert (.ics)
                  </button>

                  <p className="text-[11.5px] leading-relaxed text-white/45">
                    iPhone tip: Add Tracky to your Home Screen first so iOS allows PWA notifications.
                    Foreground alerts fire automatically at 7:00 AM; when we link Supabase Web Push
                    next, iOS will wake up at exact 7:00 AM even when the app is completely closed.
                  </p>
                </div>
              </div>
            )}

            {/* APPEARANCE */}
            {sheet === 'appearance' && (
              <div className="space-y-4">
                <div className="rounded-[20px] bg-[#18181F] p-4 flex items-center justify-between">
                  <div>
                    <div className="font-bold">Theme</div>
                    <div className="text-xs text-white/50">Pure AMOLED Dark Mode (locked on)</div>
                  </div>
                  <span className="px-3 py-1 rounded-full bg-white/10 text-xs font-bold">DARK</span>
                </div>
                <div>
                  <div className="text-xs font-semibold uppercase tracking-wider text-white/45 mb-2">
                    Accent Color
                  </div>
                  <div className="space-y-2">
                    {ACCENT_PRESETS.map((p) => {
                      const active = state.settings.accentId === p.id
                      return (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => updateSettings({ accentId: p.id })}
                          className="w-full px-4 py-3 rounded-[16px] bg-[#18181F] border flex items-center justify-between"
                          style={{ borderColor: active ? p.hex : 'rgba(255,255,255,0.06)' }}
                        >
                          <span className="flex items-center gap-3 font-semibold">
                            <span
                              className="w-6 h-6 rounded-full"
                              style={{ backgroundColor: p.hex }}
                            />
                            {p.label}
                          </span>
                          {active && <span className="text-xs font-bold" style={{ color: p.hex }}>Active</span>}
                        </button>
                      )
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* GENERAL */}
            {sheet === 'general' && (
              <div className="space-y-3">
                <div className="rounded-[20px] bg-[#18181F] p-4">
                  <label className="text-xs text-white/45 font-semibold">Your Name</label>
                  <input
                    type="text"
                    value={state.onboarding.name}
                    onChange={(e) => updateProfileName(e.target.value)}
                    placeholder="Your name"
                    className="mt-1.5 w-full bg-[#24242C] rounded-xl px-3 py-2.5 text-base font-bold text-white outline-none"
                  />
                </div>
                <div className="rounded-[20px] bg-[#18181F] p-4 flex items-center justify-between">
                  <span className="font-semibold">Start of Week</span>
                  <select
                    value={state.settings.startOfWeek}
                    onChange={(e) => updateSettings({ startOfWeek: Number(e.target.value) as 0 | 1 })}
                    className="bg-[#24242C] rounded-xl px-3 py-2 text-sm font-bold text-white outline-none"
                  >
                    <option value={0}>Sunday</option>
                    <option value={1}>Monday</option>
                  </select>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setSheet(null)
                    resetOnboarding()
                  }}
                  className="w-full h-12 rounded-[16px] bg-white/8 font-semibold text-sm flex items-center justify-center gap-2"
                >
                  <RotateCcw className="w-4 h-4" /> Replay Onboarding &amp; Contract
                </button>
              </div>
            )}

            {/* SOUNDS */}
            {sheet === 'sounds' && (
              <div className="space-y-3">
                <div className="rounded-[20px] bg-[#18181F] p-4 flex items-center justify-between">
                  <div>
                    <div className="font-bold">Completion Sound</div>
                    <div className="text-xs text-white/50">Loud crisp tick when finishing tasks</div>
                  </div>
                  <Switch
                    checked={state.settings.soundsEnabled}
                    onChange={(v) => updateSettings({ soundsEnabled: v })}
                  />
                </div>

                <div className="rounded-[20px] bg-[#18181F] p-4 space-y-3">
                  <div className="text-xs font-semibold uppercase tracking-wider text-white/45">
                    Tick Sound Style
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    {[
                      { id: 'crisp_tick' as const, label: 'Crisp Loud Tick' },
                      { id: 'loud_chime' as const, label: 'Loud Chime' },
                    ].map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => {
                          updateSettings({ soundStyle: opt.id })
                          playChime('complete', true, state.settings.soundVolume, opt.id)
                        }}
                        className="h-11 rounded-[14px] text-sm font-bold border transition"
                        style={{
                          backgroundColor:
                            state.settings.soundStyle === opt.id ? 'var(--accent)' : '#24242C',
                          borderColor:
                            state.settings.soundStyle === opt.id
                              ? 'var(--accent)'
                              : 'rgba(255,255,255,0.08)',
                        }}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>

                  <div className="pt-2">
                    <div className="flex items-center justify-between text-xs font-semibold text-white/60 mb-1.5">
                      <span>Volume</span>
                      <span>{Math.round(state.settings.soundVolume * 100)}%</span>
                    </div>
                    <input
                      type="range"
                      min="0.3"
                      max="1.15"
                      step="0.05"
                      value={state.settings.soundVolume}
                      onChange={(e) => updateSettings({ soundVolume: Number(e.target.value) })}
                      className="w-full accent-[#7682FF]"
                    />
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      playChime(
                        'complete',
                        true,
                        state.settings.soundVolume,
                        state.settings.soundStyle,
                      )
                    }
                    className="w-full h-11 rounded-full font-bold text-sm text-white active:scale-95 transition"
                    style={{ backgroundColor: 'var(--accent)' }}
                  >
                    🔊 Preview Finish Sound
                  </button>
                </div>

                <div className="rounded-[20px] bg-[#18181F] p-4 flex items-center justify-between">
                  <div>
                    <div className="font-bold">Haptic Feedback</div>
                    <div className="text-xs text-white/50">Vibration feedback on supported devices</div>
                  </div>
                  <Switch
                    checked={state.settings.hapticsEnabled}
                    onChange={(v) => updateSettings({ hapticsEnabled: v })}
                  />
                </div>
              </div>
            )}

            {/* DATA & SYNC */}
            {sheet === 'sync' && (
              <div className="space-y-3">
                <div className="rounded-[20px] bg-[#18181F] border border-white/8 p-4 space-y-1.5">
                  <div className="font-bold flex items-center gap-2">
                    <Cloud className="w-4.5 h-4.5 text-sky-400" /> Local Storage Active
                  </div>
                  <p className="text-xs text-white/55 leading-relaxed">
                    All habits, logs, challenges, and your signed contract are saved safely on this
                    device right now. Connect a free Supabase project when you&apos;re ready for
                    real-time sync across iPhone, Android, and laptop.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={handleExport}
                  className="w-full h-12 rounded-[16px] bg-[#1E1E25] font-semibold text-sm flex items-center justify-center gap-2"
                >
                  <Download className="w-4 h-4" /> Export Backup (.json)
                </button>

                <input ref={fileRef} type="file" accept=".json" onChange={handleImportFile} className="hidden" />
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  className="w-full h-12 rounded-[16px] bg-[#1E1E25] font-semibold text-sm flex items-center justify-center gap-2"
                >
                  <Upload className="w-4 h-4" /> Import Backup (.json)
                </button>

                <button
                  type="button"
                  onClick={() => {
                    if (window.confirm('Reset ALL Tracky data on this device?')) {
                      clearAllData()
                      setSheet(null)
                    }
                  }}
                  className="w-full h-12 rounded-[16px] bg-rose-500/15 border border-rose-500/30 text-rose-400 font-semibold text-sm"
                >
                  Reset All Data
                </button>
              </div>
            )}

            {/* GROUPS */}
            {sheet === 'groups' && (
              <div className="space-y-3">
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={newGroupName}
                    onChange={(e) => setNewGroupName(e.target.value)}
                    placeholder="New group name"
                    className="flex-1 h-11 rounded-full bg-[#1C1C22] px-4 text-sm font-semibold outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (!newGroupName.trim()) return
                      addGroup({ name: newGroupName.trim(), emoji: '📁', color: 'indigo' })
                      setNewGroupName('')
                    }}
                    className="w-11 h-11 rounded-full flex items-center justify-center text-white shrink-0"
                    style={{ backgroundColor: 'var(--accent)' }}
                  >
                    <Plus className="w-5 h-5" />
                  </button>
                </div>
                <div className="space-y-2">
                  {state.groups.map((g) => (
                    <div
                      key={g.id}
                      className="rounded-[16px] bg-[#18181F] px-4 py-3 flex items-center justify-between"
                    >
                      <span className="font-semibold flex items-center gap-2.5">
                        <span className="text-xl">{g.emoji}</span> {g.name}
                      </span>
                      <button
                        type="button"
                        onClick={() => deleteGroup(g.id)}
                        className="text-white/40 hover:text-rose-400"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* VACATIONS */}
            {sheet === 'vacations' && (
              <div className="space-y-3">
                <p className="text-xs text-white/50">
                  Streaks stay protected during vacation dates.
                </p>
                <div className="rounded-[20px] bg-[#18181F] p-4 space-y-2.5">
                  <input
                    type="text"
                    value={newVacLabel}
                    onChange={(e) => setNewVacLabel(e.target.value)}
                    placeholder="Label (e.g., Weekend Trip)"
                    className="w-full h-10 rounded-xl bg-[#24242C] px-3 text-sm font-semibold outline-none"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="date"
                      value={newVacStart}
                      onChange={(e) => setNewVacStart(e.target.value)}
                      className="h-10 rounded-xl bg-[#24242C] px-2.5 text-xs font-semibold outline-none"
                    />
                    <input
                      type="date"
                      value={newVacEnd}
                      onChange={(e) => setNewVacEnd(e.target.value)}
                      className="h-10 rounded-xl bg-[#24242C] px-2.5 text-xs font-semibold outline-none"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      addVacation({
                        label: newVacLabel.trim() || 'Vacation',
                        startDate: newVacStart,
                        endDate: newVacEnd >= newVacStart ? newVacEnd : newVacStart,
                      })
                      setNewVacLabel('')
                    }}
                    className="w-full h-11 rounded-full font-bold text-sm text-white"
                    style={{ backgroundColor: 'var(--accent)' }}
                  >
                    Add Vacation
                  </button>
                </div>

                {state.vacations.map((v) => (
                  <div
                    key={v.id}
                    className="rounded-[16px] bg-[#18181F] px-4 py-3 flex items-center justify-between"
                  >
                    <div>
                      <div className="font-semibold">🌴 {v.label}</div>
                      <div className="text-xs text-white/45">
                        {v.startDate} → {v.endDate}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => deleteVacation(v.id)}
                      className="text-white/40 hover:text-rose-400"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            {/* ACHIEVEMENTS */}
            {sheet === 'achievements' && (
              <div className="grid grid-cols-2 gap-3">
                {[
                  { title: 'Contract Signed', emoji: '✍️', unlocked: state.contract.signed, desc: 'Made your daily promise' },
                  { title: 'First Win', emoji: '✨', unlocked: totalCompletions >= 1, desc: 'Complete 1 habit' },
                  { title: '3-Day Spark', emoji: '🔥', unlocked: bestStreak >= 3, desc: 'Reach a 3-day streak' },
                  { title: 'Weekly Flow', emoji: '🚀', unlocked: bestStreak >= 7, desc: 'Reach a 7-day streak' },
                  { title: '25 Logged', emoji: '💎', unlocked: totalCompletions >= 25, desc: 'Complete 25 habits' },
                  { title: 'Habit Builder', emoji: '🏆', unlocked: state.habits.length >= 5, desc: 'Track 5+ habits' },
                ].map((b) => (
                  <div
                    key={b.title}
                    className={`rounded-[20px] bg-[#18181F] border p-4 flex flex-col items-center text-center ${
                      b.unlocked ? 'border-[#7682FF]/45' : 'border-white/6 opacity-50'
                    }`}
                  >
                    <HexBadge unlocked={b.unlocked} size={58}>
                      <span>{b.emoji}</span>
                    </HexBadge>
                    <div className="mt-2.5 text-sm font-bold">{b.title}</div>
                    <div className="mt-0.5 text-[11px] text-white/45">{b.desc}</div>
                  </div>
                ))}
              </div>
            )}

            {/* ARCHIVED */}
            {sheet === 'archived' && (
              <div className="space-y-2">
                {archivedHabits.length === 0 ? (
                  <div className="text-center py-8 text-sm text-white/45">
                    No archived habits yet.
                  </div>
                ) : (
                  archivedHabits.map((h) => (
                    <div
                      key={h.id}
                      className="rounded-[18px] bg-[#18181F] px-4 py-3 flex items-center justify-between"
                    >
                      <span className="font-semibold flex items-center gap-2.5">
                        <span className="text-xl">{h.emoji}</span> {h.name}
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => archiveHabit(h.id, false)}
                          className="px-3 py-1.5 rounded-full bg-white/10 text-xs font-bold"
                        >
                          Restore
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteHabit(h.id)}
                          className="p-2 text-rose-400"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}

            {/* HELP & INSTALL ON IPHONE */}
            {sheet === 'help' && (
              <div className="space-y-3">
                <div className="rounded-[22px] bg-[#18181F] border border-white/10 p-4 space-y-2.5">
                  <div className="flex items-center gap-2 font-bold text-base">
                    <Smartphone className="w-5 h-5" style={{ color: 'var(--accent)' }} />
                    Install Tracky on your iPhone
                  </div>
                  <div className="text-xs text-white/50">
                    Status:{' '}
                    {isStandalonePwa()
                      ? 'Installed as standalone app ✅'
                      : isIosDevice()
                        ? 'Open in Safari to install'
                        : 'Viewing on desktop / non-iOS browser'}
                  </div>
                  <ol className="text-sm text-white/80 space-y-2 pt-1 list-decimal list-inside">
                    <li>Open Tracky&apos;s HTTPS link in <strong>Safari</strong> on iPhone.</li>
                    <li>
                      Tap the <Share className="inline w-4 h-4 mx-0.5 text-[#7682FF]" />{' '}
                      <strong>Share</strong> button at the bottom.
                    </li>
                    <li>
                      Scroll down and tap <strong>Add to Home Screen</strong>.
                    </li>
                    <li>
                      Open <strong>Tracky</strong> from your Home Screen icon, then go to{' '}
                      <strong>Settings → My Contract → Send Test 7:00 AM Notification</strong> to
                      allow notifications.
                    </li>
                  </ol>
                </div>
                <div className="rounded-[20px] bg-[#18181F] p-4 text-xs text-white/55 leading-relaxed">
                  Next phase: we&apos;ll hook up free Supabase sync + VAPID Web Push so your habits
                  sync live across iPhone, Android, and laptop, and your exact 7:00 AM reminder
                  arrives even when Tracky is closed.
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

function SettingsRow({
  icon,
  iconBg,
  label,
  detail,
  onClick,
}: {
  icon: React.ReactNode
  iconBg: string
  label: string
  detail?: string
  onClick: () => void
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="w-full px-4 py-3.5 flex items-center justify-between hover:bg-white/4 active:bg-white/8 transition text-left"
    >
      <div className="flex items-center gap-3.5">
        <span
          className="w-8 h-8 rounded-[9px] flex items-center justify-center shrink-0"
          style={{ backgroundColor: iconBg }}
        >
          {icon}
        </span>
        <span className="text-[16px] font-semibold text-white">{label}</span>
      </div>
      <div className="flex items-center gap-2">
        {detail && <span className="text-sm text-white/40">{detail}</span>}
        <ChevronRight className="w-4.5 h-4.5 text-white/30" />
      </div>
    </button>
  )
}

function Switch({ checked, onChange }: { checked: boolean; onChange: (val: boolean) => void }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className="w-12 h-7 rounded-full p-0.5 transition-colors shrink-0"
      style={{ backgroundColor: checked ? 'var(--accent)' : 'rgba(255,255,255,0.16)' }}
    >
      <div
        className={`w-6 h-6 rounded-full bg-white shadow transition-transform ${
          checked ? 'translate-x-5' : 'translate-x-0'
        }`}
      />
    </button>
  )
}
