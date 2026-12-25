import { Building2, ChevronDown, Globe, LogIn, ShieldCheck, Sparkles, User, Users } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { PageRoute, PortalLoginRole } from '../types';

interface TopLoginMenuProps {
  activeRole: PortalLoginRole | null;
  activeLabel: string;
  onSelectLogin: (role: PortalLoginRole | 'student') => void;
  onOpenBoard: (page: PageRoute) => void;
  onLogoutRole: () => void;
}

export function TopLoginMenu({
  activeRole,
  activeLabel,
  onSelectLogin,
  onOpenBoard,
  onLogoutRole,
}: TopLoginMenuProps) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, [open]);

  const boardRoute: PageRoute | null =
    activeRole === 'admin'
      ? 'admin'
      : activeRole === 'club'
      ? 'clubBoard'
      : activeRole === 'highlights'
      ? 'highlightsBoard'
      : activeRole === 'outreach'
      ? 'outreachBoard'
      : activeRole === 'housing'
      ? 'housingBoard'
      : null;

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((p) => !p)}
        className="inline-flex items-center gap-1.5 h-9 px-2.5 sm:px-3.5 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
      >
        <LogIn className="w-3.5 h-3.5 shrink-0" />
        <span className="max-w-[92px] sm:max-w-none truncate">
          {activeRole ? activeLabel : (
            <>
              <span className="sm:hidden">Login</span>
              <span className="hidden sm:inline">Portal Login</span>
            </>
          )}
        </span>
        <ChevronDown className="w-3.5 h-3.5 opacity-80 shrink-0" />
      </button>

      {open && (
        <div
          role="menu"
          className="absolute right-0 mt-2 w-56 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-line)] shadow-xl p-1.5 z-50"
        >
          {activeRole && boardRoute && (
            <>
              <button
                onClick={() => {
                  onOpenBoard(boardRoute);
                  setOpen(false);
                }}
                className="w-full text-left px-3 py-2 text-xs font-semibold rounded-xl bg-[var(--accent-soft)] text-[var(--accent-bright)] mb-1 cursor-pointer"
              >
                Open {activeLabel} Board
              </button>
              <button
                onClick={() => {
                  onLogoutRole();
                  setOpen(false);
                }}
                className="w-full text-left px-3 py-1.5 text-xs text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 rounded-xl mb-1 cursor-pointer"
              >
                Sign Out {activeLabel}
              </button>
              <div className="my-1 border-t border-[var(--border-line)]" />
            </>
          )}

          <div className="px-3 py-1 text-[11px] font-medium text-[var(--ink-muted)]">
            Select Portal Access
          </div>

          <button
            onClick={() => {
              onSelectLogin('admin');
              setOpen(false);
            }}
            className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-[var(--ink-main)] hover:bg-[var(--bg-subtle)] rounded-xl cursor-pointer"
          >
            <ShieldCheck className="w-4 h-4 text-[var(--accent-bright)]" />
            <span>Admin Login</span>
          </button>

          <button
            onClick={() => {
              onSelectLogin('club');
              setOpen(false);
            }}
            className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-[var(--ink-main)] hover:bg-[var(--bg-subtle)] rounded-xl cursor-pointer"
          >
            <Users className="w-4 h-4 text-[#B47B1D] dark:text-[#E0A947]" />
            <span>Club Login</span>
          </button>

          <button
            onClick={() => {
              onSelectLogin('highlights');
              setOpen(false);
            }}
            className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-[var(--ink-main)] hover:bg-[var(--bg-subtle)] rounded-xl cursor-pointer"
          >
            <Sparkles className="w-4 h-4 text-[var(--accent-bright)]" />
            <span>Highlights Login</span>
          </button>

          <button
            onClick={() => {
              onSelectLogin('outreach');
              setOpen(false);
            }}
            className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-[var(--ink-main)] hover:bg-[var(--bg-subtle)] rounded-xl cursor-pointer"
          >
            <Globe className="w-4 h-4 text-[#B47B1D] dark:text-[#E0A947]" />
            <span>Outreach Login</span>
          </button>

          <button
            onClick={() => {
              onSelectLogin('housing');
              setOpen(false);
            }}
            className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-[var(--ink-main)] hover:bg-[var(--bg-subtle)] rounded-xl cursor-pointer"
          >
            <Building2 className="w-4 h-4 text-[var(--accent-bright)]" />
            <span>Housing Admin Login</span>
          </button>

          <div className="my-1 border-t border-[var(--border-line)]" />

          <button
            onClick={() => {
              onSelectLogin('student');
              setOpen(false);
            }}
            className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-[var(--ink-muted)] hover:text-[var(--ink-main)] hover:bg-[var(--bg-subtle)] rounded-xl cursor-pointer"
          >
            <User className="w-4 h-4" />
            <span>Student Sign In</span>
          </button>
        </div>
      )}
    </div>
  );
}
