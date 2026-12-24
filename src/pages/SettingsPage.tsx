import { doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { Check, Moon, Sun } from 'lucide-react';
import { useState } from 'react';
import { ACCENT_THEMES } from '../components/ColorThemePicker';
import { updatePortalPassword, updatePortalProfile } from '../lib/api';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import type { AccentTheme, AppUser, PageRoute } from '../types';

interface SettingsPageProps {
  user: AppUser | null;
  portalToken: string | null;
  isDark: boolean;
  accent: AccentTheme;
  weeklyStyleIndex: number | null;
  autoWeeklyStyleLabel: string;
  onToggleTheme: (dark: boolean) => void;
  onChangeAccent: (accent: AccentTheme) => void;
  onChangeWeeklyStyle: (index: number | null) => void;
  onUpdateUser: (user: AppUser) => void;
  onNavigate: (page: PageRoute) => void;
}

export function SettingsPage({
  user,
  portalToken,
  isDark,
  accent,
  weeklyStyleIndex,
  autoWeeklyStyleLabel,
  onToggleTheme,
  onChangeAccent,
  onChangeWeeklyStyle,
  onUpdateUser,
  onNavigate,
}: SettingsPageProps) {
  const [displayName, setDisplayName] = useState(user?.displayName || '');
  const [adNo, setAdNo] = useState(user?.adNo || '');
  const [about, setAbout] = useState(user?.about || '');
  const [notifyAnnouncements, setNotifyAnnouncements] = useState(user?.notifyAnnouncements ?? true);
  const [notifyResults, setNotifyResults] = useState(user?.notifyResults ?? true);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [saving, setSaving] = useState(false);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setStatusMsg('');
    setErrorMsg('');
    setSaving(true);
    try {
      if (user.authSource === 'portal' && portalToken) {
        const updated = await updatePortalProfile(portalToken, {
          displayName,
          adNo,
          about,
          notifyAnnouncements,
          notifyResults,
        });
        onUpdateUser(updated);
      } else if (user.authSource === 'firebase') {
        const ref = doc(db, 'users', user.uid);
        try {
          await setDoc(
            ref,
            {
              uid: user.uid,
              displayName: displayName.trim() || user.displayName,
              adNo: adNo.trim(),
              email: user.email,
              about: about.trim(),
              notifyAnnouncements,
              notifyResults,
              updatedAt: serverTimestamp(),
            },
            { merge: true }
          );
        } catch (err) {
          handleFirestoreError(err, OperationType.WRITE, `users/${user.uid}`);
        }
        onUpdateUser({
          ...user,
          displayName: displayName.trim() || user.displayName,
          adNo: adNo.trim(),
          about: about.trim(),
          notifyAnnouncements,
          notifyResults,
        });
      }
      setStatusMsg('Profile and notification preferences saved.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not update profile.');
    } finally {
      setSaving(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!portalToken) return;
    setStatusMsg('');
    setErrorMsg('');
    setSaving(true);
    try {
      await updatePortalPassword(portalToken, currentPassword, newPassword);
      setCurrentPassword('');
      setNewPassword('');
      setStatusMsg('Password updated successfully.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Password change failed.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-3xl space-y-8 pb-12">
      <div className="border-b border-[#E5E2DA] dark:border-[#22302C] pb-6">
        <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#141A18] dark:text-[#F2F4F2] tracking-tight">
          Settings
        </h1>
        <p className="text-sm text-[#5D6964] dark:text-[#96A6A0] mt-1.5">
          Manage appearance, notification preferences, and your personal profile.
        </p>
      </div>

      {/* Theme Switcher Card */}
      <section className="bg-white dark:bg-[#121A18] border border-[#E5E2DA] dark:border-[#22302C] rounded-2xl p-6 sm:p-7">
        <h2 className="font-display text-xl font-semibold text-[#141A18] dark:text-[#F2F4F2] mb-1">
          Appearance
        </h2>
        <p className="text-xs sm:text-sm text-[#64706B] dark:text-[#92A39C] mb-5">
          Switch between Day Mode and Night Mode. Your choice stays saved in this browser.
        </p>
        <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#ECE9E2] dark:bg-[#16211E]">
          <button
            onClick={() => onToggleTheme(false)}
            className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-medium rounded-lg transition-colors cursor-pointer ${
              !isDark
                ? 'bg-white text-[#141A18]'
                : 'text-[#92A39C] hover:text-white'
            }`}
          >
            <Sun className="w-3.5 h-3.5" />
            <span>Day Mode</span>
          </button>
          <button
            onClick={() => onToggleTheme(true)}
            className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-medium rounded-lg transition-colors cursor-pointer ${
              isDark
                ? 'bg-[#0D1412] text-[#F2F4F2]'
                : 'text-[#5D6964] hover:text-[#141A18]'
            }`}
          >
            <Moon className="w-3.5 h-3.5" />
            <span>Night Mode</span>
          </button>
        </div>

        <div className="mt-6 pt-5 border-t border-[#EFECE5] dark:border-[#1E2B27]">
          <div className="text-xs font-medium text-[#4F5B56] dark:text-[#A3B0AA] mb-3">
            Accent Color
          </div>
          <div className="flex flex-wrap gap-2.5">
            {ACCENT_THEMES.map((theme) => {
              const active = theme.id === accent;
              return (
                <button
                  key={theme.id}
                  onClick={() => onChangeAccent(theme.id)}
                  className={`inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium rounded-xl border transition-colors cursor-pointer ${
                    active
                      ? 'border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent-bright)]'
                      : 'border-[#E5E2DA] dark:border-[#24342F] text-[#4F5B56] dark:text-[#A3B0AA] hover:border-[#C5BFB3]'
                  }`}
                >
                  <span
                    className="w-3.5 h-3.5 rounded-full shrink-0 ring-1 ring-black/10"
                    style={{ backgroundColor: isDark ? theme.darkSwatch : theme.swatch }}
                  />
                  <span>{theme.label}</span>
                  {active && <Check className="w-3 h-3" strokeWidth={2.5} />}
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-6 pt-5 border-t border-[var(--border-line)]">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
            <div className="text-xs font-medium text-[var(--ink-muted)]">
              Weekly Decorative Style (1–500)
            </div>
            <button
              type="button"
              onClick={() => onChangeWeeklyStyle(null)}
              className={`text-xs font-medium cursor-pointer ${
                weeklyStyleIndex === null ? 'text-[var(--accent-bright)]' : 'text-[var(--ink-muted)] hover:underline'
              }`}
            >
              {weeklyStyleIndex === null ? `Auto Active (${autoWeeklyStyleLabel})` : 'Reset to Auto Weekly'}
            </button>
          </div>
          <div className="flex items-center gap-3">
            <input
              type="range"
              min={1}
              max={500}
              value={weeklyStyleIndex ?? 1}
              onChange={(e) => onChangeWeeklyStyle(Number(e.target.value))}
              className="flex-1 accent-[var(--accent)]"
            />
            <span className="font-mono text-xs tabular-nums w-14 text-right text-[var(--ink-main)]">
              #{String(weeklyStyleIndex ?? 1).padStart(3, '0')}
            </span>
          </div>
          <p className="text-[11px] text-[var(--ink-muted)] mt-1.5">
            Automatically rotates every 7 days without affecting saved class data. Drag the slider to preview any of the 500 styles.
          </p>
        </div>
      </section>

      {statusMsg && (
        <div className="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900 text-xs font-medium text-emerald-800 dark:text-emerald-300">
          {statusMsg}
        </div>
      )}
      {errorMsg && (
        <div className="p-3.5 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-xs font-medium text-red-700 dark:text-red-300">
          {errorMsg}
        </div>
      )}

      {!user ? (
        <section className="bg-white dark:bg-[#121A18] border border-[#E5E2DA] dark:border-[#22302C] rounded-2xl p-6 sm:p-8 text-center">
          <h2 className="font-display text-xl font-semibold text-[#141A18] dark:text-[#F2F4F2] mb-2">
            Sign in to edit your profile
          </h2>
          <p className="text-sm text-[#64706B] dark:text-[#92A39C] mb-5">
            Profile updates, notification preferences, and password settings require an active account.
          </p>
          <button
            onClick={() => onNavigate('auth')}
            className="px-5 py-2.5 text-sm font-medium rounded-xl bg-[#0F5132] text-white hover:bg-[#0B3D26] transition-colors cursor-pointer"
          >
            Go to Sign In
          </button>
        </section>
      ) : (
        <>
          <form
            onSubmit={handleSaveProfile}
            className="bg-white dark:bg-[#121A18] border border-[#E5E2DA] dark:border-[#22302C] rounded-2xl p-6 sm:p-7 space-y-5"
          >
            <h2 className="font-display text-xl font-semibold text-[#141A18] dark:text-[#F2F4F2]">
              Profile & Notifications
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#4F5B56] dark:text-[#A3B0AA] mb-1.5">
                  Display Name
                </label>
                <input
                  type="text"
                  required
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm rounded-xl bg-[#F8F7F4] dark:bg-[#0E1614] border border-[#E5E2DA] dark:border-[#24342F] text-[#141A18] dark:text-[#F2F4F2]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#4F5B56] dark:text-[#A3B0AA] mb-1.5">
                  Admission Number
                </label>
                <input
                  type="text"
                  value={adNo}
                  onChange={(e) => setAdNo(e.target.value)}
                  placeholder="AMF-2401"
                  className="w-full px-3.5 py-2.5 text-sm font-mono rounded-xl bg-[#F8F7F4] dark:bg-[#0E1614] border border-[#E5E2DA] dark:border-[#24342F] text-[#141A18] dark:text-[#F2F4F2]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#4F5B56] dark:text-[#A3B0AA] mb-1.5">
                About
              </label>
              <textarea
                rows={3}
                value={about}
                onChange={(e) => setAbout(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm rounded-xl bg-[#F8F7F4] dark:bg-[#0E1614] border border-[#E5E2DA] dark:border-[#24342F] text-[#141A18] dark:text-[#F2F4F2]"
              />
            </div>

            <div className="space-y-3 pt-2 border-t border-[#EFECE5] dark:border-[#1E2B27]">
              <label className="flex items-center justify-between gap-4 cursor-pointer">
                <span className="text-sm text-[#141A18] dark:text-[#F2F4F2]">
                  Program announcement alerts
                </span>
                <input
                  type="checkbox"
                  checked={notifyAnnouncements}
                  onChange={(e) => setNotifyAnnouncements(e.target.checked)}
                  className="w-4 h-4 accent-[#0F5132]"
                />
              </label>
              <label className="flex items-center justify-between gap-4 cursor-pointer">
                <span className="text-sm text-[#141A18] dark:text-[#F2F4F2]">
                  Competition result alerts
                </span>
                <input
                  type="checkbox"
                  checked={notifyResults}
                  onChange={(e) => setNotifyResults(e.target.checked)}
                  className="w-4 h-4 accent-[#0F5132]"
                />
              </label>
            </div>

            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2.5 text-sm font-medium rounded-xl bg-[#0F5132] text-white hover:bg-[#0B3D26] disabled:opacity-60 transition-colors cursor-pointer"
            >
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
          </form>

          {user.authSource === 'portal' && portalToken && (
            <form
              onSubmit={handleChangePassword}
              className="bg-white dark:bg-[#121A18] border border-[#E5E2DA] dark:border-[#22302C] rounded-2xl p-6 sm:p-7 space-y-4"
            >
              <h2 className="font-display text-xl font-semibold text-[#141A18] dark:text-[#F2F4F2]">
                Change Password
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <input
                  type="password"
                  required
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  placeholder="Current password"
                  className="w-full px-3.5 py-2.5 text-sm rounded-xl bg-[#F8F7F4] dark:bg-[#0E1614] border border-[#E5E2DA] dark:border-[#24342F] text-[#141A18] dark:text-[#F2F4F2]"
                />
                <input
                  type="password"
                  required
                  minLength={6}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="New password (6+ chars)"
                  className="w-full px-3.5 py-2.5 text-sm rounded-xl bg-[#F8F7F4] dark:bg-[#0E1614] border border-[#E5E2DA] dark:border-[#24342F] text-[#141A18] dark:text-[#F2F4F2]"
                />
              </div>
              <button
                type="submit"
                disabled={saving}
                className="px-5 py-2.5 text-sm font-medium rounded-xl bg-[#141A18] dark:bg-[#E0A947] text-white dark:text-[#141A18] hover:opacity-90 transition-opacity cursor-pointer"
              >
                Update Password
              </button>
            </form>
          )}
        </>
      )}
    </div>
  );
}
