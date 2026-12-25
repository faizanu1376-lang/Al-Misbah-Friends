import { Building2, Globe, Lock, ShieldCheck, Sparkles, Users } from 'lucide-react';
import { useState } from 'react';
import { loginRoleAccount } from '../lib/api';
import type { Club, PortalLoginRole } from '../types';

export interface RoleSession {
  token: string;
  role: PortalLoginRole;
  username: string;
  credId: string;
  clubId: string | null;
  label: string;
}

interface RoleLoginPageProps {
  role: PortalLoginRole;
  clubs?: Club[];
  onSuccess: (session: RoleSession) => void;
  onCancel: () => void;
}

const ROLE_META: Record<
  PortalLoginRole,
  { title: string; subtitle: string; icon: typeof ShieldCheck }
> = {
  admin: {
    title: 'Admin Console Sign In',
    subtitle: 'Manage batch rosters, clubs, award periods, credentials, printable sheets, and Excel exports.',
    icon: ShieldCheck,
  },
  club: {
    title: 'Club Portal Sign In',
    subtitle: 'Add programs, upload posters, publish tie-ranked results, import Excel sheets, and update your club login.',
    icon: Users,
  },
  highlights: {
    title: 'Highlights Board Sign In',
    subtitle: 'Record inter-school and campus highlighted achievements contributing to student merit points.',
    icon: Sparkles,
  },
  outreach: {
    title: 'Outreach Board Sign In',
    subtitle: 'Publish external poems, essays, and articles featured across journals, apps, and websites.',
    icon: Globe,
  },
  housing: {
    title: 'Housing Admin Sign In',
    subtitle: 'Manage the 3 houses, resident chest numbers, housing programs, announcements, results, and gallery.',
    icon: Building2,
  },
};

export function RoleLoginPage({ role, clubs = [], onSuccess, onCancel }: RoleLoginPageProps) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [clubId, setClubId] = useState(clubs[0]?.id || '');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const meta = ROLE_META[role];
  const Icon = meta.icon;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const session = await loginRoleAccount(
        role,
        username.trim(),
        password,
        role === 'club' ? clubId : undefined
      );
      onSuccess(session);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sign in failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto py-12 pb-20">
      <div className="bg-[var(--bg-surface)] border border-[var(--border-line)] rounded-3xl p-7 sm:p-9 shadow-sm">
        <div className="w-12 h-12 rounded-2xl bg-[var(--accent-soft)] text-[var(--accent-bright)] flex items-center justify-center mb-5">
          <Icon className="w-6 h-6" strokeWidth={1.8} />
        </div>

        <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[var(--ink-main)] tracking-tight">
          {meta.title}
        </h1>
        <p className="text-sm text-[var(--ink-muted)] mt-2 leading-relaxed">
          {meta.subtitle}
        </p>

        {error && (
          <div className="mt-5 p-3 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-xs font-medium text-red-700 dark:text-red-300">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          {role === 'club' && clubs.length > 0 && (
            <div>
              <label className="block text-xs font-medium text-[var(--ink-muted)] mb-1.5">
                Select Club
              </label>
              <select
                value={clubId}
                onChange={(e) => setClubId(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-line)] text-[var(--ink-main)] focus:outline-none focus:border-[var(--accent-border)] cursor-pointer"
              >
                {clubs.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-[var(--ink-muted)] mb-1.5">
              Username
            </label>
            <input
              type="text"
              required
              autoComplete="username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Enter username"
              className="w-full px-3.5 py-2.5 text-sm rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-line)] text-[var(--ink-main)] focus:outline-none focus:border-[var(--accent-border)]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[var(--ink-muted)] mb-1.5">
              Password
            </label>
            <div className="relative">
              <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--ink-muted)]" />
              <input
                type="password"
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter password"
                className="w-full pl-10 pr-3.5 py-2.5 text-sm rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-line)] text-[var(--ink-main)] focus:outline-none focus:border-[var(--accent-border)]"
              />
            </div>
          </div>

          <div className="flex items-center gap-3 pt-2">
            <button
              type="submit"
              disabled={loading}
              className="flex-1 py-2.5 px-4 text-sm font-medium rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white disabled:opacity-60 transition-colors cursor-pointer"
            >
              {loading ? 'Signing in...' : 'Sign In'}
            </button>
            <button
              type="button"
              onClick={onCancel}
              className="py-2.5 px-4 text-sm font-medium rounded-xl border border-[var(--border-line)] text-[var(--ink-muted)] hover:text-[var(--ink-main)] transition-colors cursor-pointer"
            >
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
