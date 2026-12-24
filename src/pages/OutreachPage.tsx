import { ExternalLink, Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import { isSafeMediaUrl } from '../lib/api';
import type { OutreachEntry } from '../types';

interface OutreachPageProps {
  items: OutreachEntry[];
  onSelectPerson?: (name: string) => void;
}

export function OutreachPage({ items, onSelectPerson }: OutreachPageProps) {
  const [search, setSearch] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...items]
      .sort((a, b) => b.date.localeCompare(a.date))
      .filter(
        (o) =>
          !q ||
          o.studentName.toLowerCase().includes(q) ||
          o.topic.toLowerCase().includes(q) ||
          o.platform.toLowerCase().includes(q) ||
          o.workType.toLowerCase().includes(q)
      );
  }, [items, search]);

  return (
    <div className="space-y-8 pb-12">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[var(--border-line)] pb-6">
        <div>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[var(--ink-main)] tracking-tight">
            Outreach Published
          </h1>
          <p className="text-sm text-[var(--ink-muted)] mt-1.5">
            Poems, essays, and articles published across external journals, apps, and web platforms (+10 points each).
          </p>
        </div>
        <div className="font-mono text-xs tabular-nums text-[var(--ink-muted)]">
          {filtered.length} Publications
        </div>
      </div>

      <div className="relative max-w-md">
        <Search className="w-4 h-4 text-[var(--ink-muted)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search author, topic, platform, or type..."
          className="w-full pl-10 pr-4 py-2.5 text-sm rounded-xl bg-[var(--bg-surface)] border border-[var(--border-line)] text-[var(--ink-main)]"
        />
      </div>

      {filtered.length === 0 ? (
        <div className="bg-[var(--bg-surface)] border border-[var(--border-line)] rounded-2xl p-12 text-center text-sm text-[var(--ink-muted)]">
          No outreach publications recorded yet.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {filtered.map((item) => (
            <article
              key={item.id}
              className="bg-[var(--bg-surface)] border border-[var(--border-line)] rounded-2xl p-6 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between text-xs text-[var(--ink-muted)] mb-2">
                  <span className="font-medium text-[#B47B1D] dark:text-[#E0A947]">
                    {item.workType} · <span className="font-mono tabular-nums">{item.date}</span>
                  </span>
                  <span className="font-mono tabular-nums font-semibold text-[var(--accent-bright)]">
                    +{item.points} pts
                  </span>
                </div>
                <h2 className="font-display text-xl font-semibold text-[var(--ink-main)] leading-snug mb-2">
                  {item.topic}
                </h2>
                <div className="text-xs text-[var(--ink-muted)] mb-3">
                  Published on <strong className="text-[var(--ink-main)]">{item.platform}</strong>
                </div>
              </div>
              <div className="pt-4 border-t border-[var(--border-line)] flex items-center justify-between">
                <button
                  onClick={() => onSelectPerson?.(item.studentName)}
                  className="text-xs font-semibold text-[var(--accent-bright)] hover:underline cursor-pointer"
                >
                  {item.studentName}
                </button>
                {isSafeMediaUrl(item.linkUrl) && (
                  <a
                    href={item.linkUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs text-[var(--ink-muted)] hover:text-[var(--ink-main)]"
                  >
                    <span>Open</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
