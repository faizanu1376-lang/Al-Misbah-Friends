import { Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import { MediaFrame } from '../components/MediaFrame';
import type { HighlightEntry } from '../types';

interface HighlightsPageProps {
  items: HighlightEntry[];
  onSelectPerson?: (name: string) => void;
}

export function HighlightsPage({ items, onSelectPerson }: HighlightsPageProps) {
  const [search, setSearch] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...items]
      .sort((a, b) => b.date.localeCompare(a.date))
      .filter(
        (h) =>
          !q ||
          h.programName.toLowerCase().includes(q) ||
          h.studentName.toLowerCase().includes(q) ||
          h.prize.toLowerCase().includes(q)
      );
  }, [items, search]);

  return (
    <div className="space-y-8 pb-12">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[var(--border-line)] pb-6">
        <div>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[var(--ink-main)] tracking-tight">
            Highlighted Programs
          </h1>
          <p className="text-sm text-[var(--ink-muted)] mt-1.5">
            Campus and inter-school distinctions such as Spelling Bee, Speech, and Science Expos contributing to student merit.
          </p>
        </div>
        <div className="font-mono text-xs tabular-nums text-[var(--ink-muted)]">
          {filtered.length} Highlights
        </div>
      </div>

      <div className="relative max-w-md">
        <Search className="w-4 h-4 text-[var(--ink-muted)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search program, student, or prize..."
          className="w-full pl-10 pr-4 py-2.5 text-sm rounded-xl bg-[var(--bg-surface)] border border-[var(--border-line)] text-[var(--ink-main)]"
        />
      </div>

      {filtered.length === 0 ? (
        <div className="bg-[var(--bg-surface)] border border-[var(--border-line)] rounded-2xl p-12 text-center text-sm text-[var(--ink-muted)]">
          No highlighted programs recorded yet.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.map((item) => (
            <article
              key={item.id}
              className="flex flex-col bg-[var(--bg-surface)] border border-[var(--border-line)] rounded-2xl overflow-hidden"
            >
              {item.posterUrl && (
                <div className="aspect-[16/10] border-b border-[var(--border-line)]">
                  <MediaFrame
                    src={item.posterUrl}
                    alt={item.programName}
                    className="w-full h-full"
                    fallbackTitle={item.programName}
                  />
                </div>
              )}
              <div className="p-6 flex-1 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between text-xs font-mono tabular-nums text-[var(--ink-muted)] mb-2">
                    <span>{item.date}</span>
                    <span className="text-[var(--accent-bright)] font-semibold">+{item.points} pts</span>
                  </div>
                  <h2 className="font-display text-xl font-semibold text-[var(--ink-main)] leading-snug mb-2">
                    {item.programName}
                  </h2>
                  <button
                    onClick={() => onSelectPerson?.(item.studentName)}
                    className="text-sm font-semibold text-[#B47B1D] dark:text-[#E0A947] hover:underline cursor-pointer mb-2 block text-left"
                  >
                    {item.studentName}
                  </button>
                  <div className="text-xs font-medium text-[var(--ink-main)] mb-2">{item.prize}</div>
                  {item.notes && (
                    <p className="text-xs text-[var(--ink-muted)] leading-relaxed">{item.notes}</p>
                  )}
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
