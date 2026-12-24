import { Check, Palette } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { AccentTheme } from '../types';

export const ACCENT_THEMES: Array<{
  id: AccentTheme;
  label: string;
  swatch: string;
  darkSwatch: string;
}> = [
  { id: 'emerald', label: 'Emerald', swatch: '#0F5132', darkSwatch: '#34D399' },
  { id: 'sapphire', label: 'Sapphire', swatch: '#1E40AF', darkSwatch: '#60A5FA' },
  { id: 'burgundy', label: 'Burgundy', swatch: '#881337', darkSwatch: '#FB7185' },
  { id: 'indigo', label: 'Indigo', swatch: '#3730A3', darkSwatch: '#A5B4FC' },
  { id: 'bronze', label: 'Bronze', swatch: '#92400E', darkSwatch: '#FBBF24' },
];

interface ColorThemePickerProps {
  accent: AccentTheme;
  isDark: boolean;
  onChange: (theme: AccentTheme) => void;
}

export function ColorThemePicker({ accent, isDark, onChange }: ColorThemePickerProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [open]);

  const current = ACCENT_THEMES.find((t) => t.id === accent) || ACCENT_THEMES[0];

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-label="Choose color theme"
        aria-expanded={open}
        className="inline-flex items-center gap-2 h-9 px-2.5 sm:px-3 rounded-xl bg-white dark:bg-[#121A18] border border-[#E5E2DA] dark:border-[#22302C] hover:border-[var(--accent-border)] text-[#44504B] dark:text-[#D5DFDA] transition-colors cursor-pointer"
      >
        <span
          className="w-3.5 h-3.5 rounded-full shrink-0 ring-1 ring-black/10 dark:ring-white/20"
          style={{ backgroundColor: isDark ? current.darkSwatch : current.swatch }}
        />
        <Palette className="w-3.5 h-3.5 shrink-0 opacity-75" strokeWidth={1.8} />
        <span className="hidden md:inline text-xs font-medium whitespace-nowrap">
          {current.label}
        </span>
      </button>

      {open && (
        <div
          role="menu"
          className="absolute right-0 mt-2 w-44 rounded-2xl bg-white dark:bg-[#121A18] border border-[#E5E2DA] dark:border-[#24342F] shadow-lg p-1.5 z-50"
        >
          <div className="px-2.5 py-1.5 text-[11px] font-medium text-[#73807A] dark:text-[#8E9E97]">
            Color Theme
          </div>
          {ACCENT_THEMES.map((theme) => {
            const active = theme.id === accent;
            return (
              <button
                key={theme.id}
                role="menuitem"
                onClick={() => {
                  onChange(theme.id);
                  setOpen(false);
                }}
                className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 text-xs font-medium rounded-xl transition-colors cursor-pointer ${
                  active
                    ? 'bg-[var(--accent-soft)] text-[var(--accent-bright)]'
                    : 'text-[#3F4B46] dark:text-[#C5D1CC] hover:bg-[#F3F0EA] dark:hover:bg-[#1A2622]'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <span
                    className="w-3.5 h-3.5 rounded-full shrink-0 ring-1 ring-black/10 dark:ring-white/20"
                    style={{ backgroundColor: isDark ? theme.darkSwatch : theme.swatch }}
                  />
                  <span>{theme.label}</span>
                </span>
                {active && <Check className="w-3.5 h-3.5" strokeWidth={2.2} />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
