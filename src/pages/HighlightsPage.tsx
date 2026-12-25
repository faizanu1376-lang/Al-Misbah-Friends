import { FileSpreadsheet, FileText, Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import { DetailView } from '../components/DetailView';
import { MediaFrame } from '../components/MediaFrame';
import { downloadTableExcel, downloadTablePdf } from '../lib/exports';
import type { HighlightEntry } from '../types';

interface HighlightsPageProps {
  items: HighlightEntry[];
  onSelectPerson?: (name: string) => void;
}

export function HighlightsPage({ items, onSelectPerson }: HighlightsPageProps) {
  const [search, setSearch] = useState('');
  const [selectedItem, setSelectedItem] = useState<HighlightEntry | null>(null);

  const sortedAll = useMemo(
    () => [...items].sort((a, b) => b.date.localeCompare(a.date)),
    [items]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return sortedAll.filter(
      (h) =>
        !q ||
        h.programName.toLowerCase().includes(q) ||
        h.studentName.toLowerCase().includes(q) ||
        h.prize.toLowerCase().includes(q)
    );
  }, [sortedAll, search]);

  const buildExport = () => ({
    title: 'Highlighted Programs Report',
    subtitle: `${filtered.length} highlighted record(s)`,
    filename: `AL_Misbah_Highlights_${new Date().toISOString().slice(0, 10)}`,
    columns: ['#', 'Program Name', 'Student Name', 'Prize', 'Date', 'Points', 'Notes'],
    rows: filtered.map((h, i) => [
      i + 1,
      h.programName,
      h.studentName,
      h.prize,
      h.date,
      h.points,
      h.notes || '',
    ]),
  });

  if (selectedItem) {
    const others = sortedAll.filter((h) => h.id !== selectedItem.id);
    return (
      <DetailView
        backLabel="Back to Highlights"
        onBack={() => setSelectedItem(null)}
        badge={selectedItem.prize || 'Highlight'}
        title={selectedItem.programName}
        subtitle={`${selectedItem.studentName} · ${selectedItem.date}`}
        imageUrl={selectedItem.posterUrl}
        description={
          selectedItem.notes ||
          `${selectedItem.studentName} earned ${selectedItem.prize} in ${selectedItem.programName}.`
        }
        meta={[
          { label: 'Student', value: selectedItem.studentName },
          { label: 'Prize / Honor', value: selectedItem.prize },
          { label: 'Date', value: selectedItem.date },
          { label: 'Points', value: `+${selectedItem.points} pts` },
        ]}
        actions={
          onSelectPerson ? (
            <button
              type="button"
              onClick={() => onSelectPerson(selectedItem.studentName)}
              className="rounded-xl bg-[var(--accent)] px-4 py-2 text-xs font-semibold text-white hover:bg-[var(--accent-hover)] cursor-pointer"
            >
              Open Student Profile
            </button>
          ) : undefined
        }
        moreHeading="Other Highlighted Programs"
        moreItems={others.map((h) => ({
          id: h.id,
          title: h.programName,
          subtitle: `${h.studentName} · ${h.prize}`,
          badge: `+${h.points} pts`,
          imageUrl: h.posterUrl,
          meta: h.date,
          onSelect: () => setSelectedItem(h),
        }))}
        emptyMoreText="No other highlighted programs recorded yet."
      />
    );
  }

  return (
    <div className="space-y-8 pb-12">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[var(--border-line)] pb-6">
        <div>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[var(--ink-main)] tracking-tight">
            Highlighted Programs
          </h1>
          <p className="text-sm text-[var(--ink-muted)] mt-1.5">
            Campus and inter-school distinctions contributing to student merit across AL-Misbah Friends.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => downloadTablePdf(buildExport())}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-xl border border-[var(--border-line)] bg-[var(--bg-surface)] text-[var(--ink-main)] hover:border-[var(--accent-border)] cursor-pointer"
          >
            <FileText className="w-3.5 h-3.5 text-[#B47B1D] dark:text-[#E0A947]" />
            <span>Download PDF</span>
          </button>
          <button
            type="button"
            onClick={() => downloadTableExcel(buildExport())}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-xl bg-[var(--accent)] text-white hover:bg-[var(--accent-hover)] cursor-pointer"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            <span>Download Excel</span>
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-[var(--ink-muted)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search program, student, or prize..."
            className="w-full pl-10 pr-4 py-2.5 text-sm rounded-xl bg-[var(--bg-surface)] border border-[var(--border-line)] text-[var(--ink-main)]"
          />
        </div>
        <div className="font-mono text-xs tabular-nums text-[var(--ink-muted)]">
          {filtered.length} Highlights
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="bg-[var(--bg-surface)] border border-[var(--border-line)] rounded-2xl p-12 text-center text-sm text-[var(--ink-muted)]">
          No highlighted programs recorded yet.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          {filtered.map((item) => (
            <article
              key={item.id}
              role="button"
              tabIndex={0}
              onClick={() => {
                setSelectedItem(item);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  setSelectedItem(item);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }
              }}
              className="group flex flex-col bg-[var(--bg-surface)] border border-[var(--border-line)] hover:border-[var(--accent-border)] rounded-2xl overflow-hidden transition-all duration-200 hover:-translate-y-0.5 cursor-pointer"
            >
              <div className="aspect-[16/10] border-b border-[var(--border-line)] bg-[var(--bg-subtle)] overflow-hidden">
                <MediaFrame
                  src={item.posterUrl}
                  alt={item.programName}
                  className="w-full h-full"
                  imgClassName="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                  fallbackTitle={item.programName}
                />
              </div>
              <div className="p-6 flex-1 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between text-xs font-mono tabular-nums text-[var(--ink-muted)] mb-2">
                    <span>{item.date}</span>
                    <span className="text-[var(--accent-bright)] font-semibold">+{item.points} pts</span>
                  </div>
                  <h2 className="font-display text-xl font-semibold text-[var(--ink-main)] leading-snug mb-2 group-hover:text-[var(--accent-bright)] transition-colors">
                    {item.programName}
                  </h2>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelectPerson?.(item.studentName);
                    }}
                    className="text-sm font-semibold text-[#B47B1D] dark:text-[#E0A947] hover:underline cursor-pointer mb-2 block text-left"
                  >
                    {item.studentName}
                  </button>
                  <div className="text-xs font-medium text-[var(--ink-main)] mb-2">{item.prize}</div>
                  {item.notes && (
                    <p className="text-xs text-[var(--ink-muted)] leading-relaxed line-clamp-3">{item.notes}</p>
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

