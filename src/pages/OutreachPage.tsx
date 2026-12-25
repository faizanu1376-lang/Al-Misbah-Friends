import { ExternalLink, FileSpreadsheet, FileText, Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import { DetailView } from '../components/DetailView';
import { MediaFrame } from '../components/MediaFrame';
import { isSafeMediaUrl } from '../lib/api';
import { downloadTableExcel, downloadTablePdf } from '../lib/exports';
import type { OutreachEntry } from '../types';

interface OutreachPageProps {
  items: OutreachEntry[];
  onSelectPerson?: (name: string) => void;
}

export function OutreachPage({ items, onSelectPerson }: OutreachPageProps) {
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<OutreachEntry | null>(null);

  const sortedAll = useMemo(
    () => [...items].sort((a, b) => b.date.localeCompare(a.date)),
    [items]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return sortedAll.filter(
      (o) =>
        !q ||
        o.studentName.toLowerCase().includes(q) ||
        o.topic.toLowerCase().includes(q) ||
        o.platform.toLowerCase().includes(q) ||
        o.workType.toLowerCase().includes(q)
    );
  }, [sortedAll, search]);

  const buildExport = () => ({
    title: 'Outreach Published Report',
    subtitle: `${filtered.length} publication(s)`,
    filename: `AL_Misbah_Outreach_${new Date().toISOString().slice(0, 10)}`,
    columns: ['#', 'Student Name', 'Topic / Title', 'Type', 'Platform / Web / App', 'Date', 'Points', 'Link'],
    rows: filtered.map((o, i) => [
      i + 1,
      o.studentName,
      o.topic,
      o.workType,
      o.platform,
      o.date,
      o.points,
      o.linkUrl || '',
    ]),
  });

  if (selected) {
    const others = sortedAll.filter((o) => o.id !== selected.id);
    return (
      <DetailView
        backLabel="Back to Outreach"
        onBack={() => setSelected(null)}
        badge={selected.workType || 'Publication'}
        title={selected.topic}
        subtitle={`By ${selected.studentName} · ${selected.platform}`}
        imageUrl={selected.imageUrl}
        description={`Published as a ${selected.workType.toLowerCase()} on ${selected.platform} by ${selected.studentName} on ${selected.date}.`}
        meta={[
          { label: 'Author', value: selected.studentName },
          { label: 'Platform', value: selected.platform },
          { label: 'Type', value: selected.workType },
          { label: 'Date', value: selected.date },
          { label: 'Points', value: `+${selected.points} pts` },
        ]}
        actions={
          <div className="flex flex-wrap gap-2">
            {onSelectPerson && (
              <button
                type="button"
                onClick={() => onSelectPerson(selected.studentName)}
                className="rounded-xl bg-[var(--accent)] px-4 py-2 text-xs font-semibold text-white hover:bg-[var(--accent-hover)] cursor-pointer"
              >
                Open Author Profile
              </button>
            )}
            {isSafeMediaUrl(selected.linkUrl) && (
              <a
                href={selected.linkUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-line)] bg-[var(--bg-surface)] px-4 py-2 text-xs font-semibold text-[var(--ink-main)] hover:border-[var(--accent-border)]"
              >
                <span>Open Publication</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            )}
          </div>
        }
        moreHeading="Other Outreach Publications"
        moreItems={others.map((o) => ({
          id: o.id,
          title: o.topic,
          subtitle: `${o.studentName} · ${o.platform}`,
          badge: o.workType,
          imageUrl: o.imageUrl,
          meta: `${o.date} · +${o.points} pts`,
          onSelect: () => setSelected(o),
        }))}
        emptyMoreText="No other outreach publications yet."
      />
    );
  }

  return (
    <div className="space-y-8 pb-12">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[var(--border-line)] pb-6">
        <div>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[var(--ink-main)] tracking-tight">
            Outreach Published
          </h1>
          <p className="text-sm text-[var(--ink-muted)] mt-1.5">
            Poems, essays, and articles published across external journals, apps, and web platforms with photos.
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
            placeholder="Search author, topic, platform, or type..."
            className="w-full pl-10 pr-4 py-2.5 text-sm rounded-xl bg-[var(--bg-surface)] border border-[var(--border-line)] text-[var(--ink-main)]"
          />
        </div>
        <div className="font-mono text-xs tabular-nums text-[var(--ink-muted)]">
          {filtered.length} Publications
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="bg-[var(--bg-surface)] border border-[var(--border-line)] rounded-2xl p-12 text-center text-sm text-[var(--ink-muted)]">
          No outreach publications recorded yet.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          {filtered.map((item) => (
            <article
              key={item.id}
              onClick={() => {
                setSelected(item);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  setSelected(item);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }
              }}
              className="group flex flex-col bg-[var(--bg-surface)] border border-[var(--border-line)] hover:border-[var(--accent-border)] rounded-2xl overflow-hidden transition-all duration-200 hover:-translate-y-0.5 cursor-pointer"
            >
              <div className="aspect-[16/10] border-b border-[var(--border-line)] overflow-hidden bg-[var(--bg-subtle)]">
                <MediaFrame
                  src={item.imageUrl}
                  alt={item.topic}
                  className="w-full h-full"
                  imgClassName="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                  fallbackTitle={item.topic}
                />
              </div>

              <div className="p-5 flex-1 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between text-xs text-[var(--ink-muted)] mb-2">
                    <span className="font-medium text-[#B47B1D] dark:text-[#E0A947]">
                      {item.workType} · <span className="font-mono tabular-nums">{item.date}</span>
                    </span>
                    <span className="font-mono tabular-nums font-semibold text-[var(--accent-bright)]">
                      +{item.points} pts
                    </span>
                  </div>
                  <h2 className="font-display text-lg sm:text-xl font-semibold text-[var(--ink-main)] leading-snug mb-2 group-hover:text-[var(--accent-bright)] transition-colors">
                    {item.topic}
                  </h2>
                  <div className="text-xs text-[var(--ink-muted)] mb-3">
                    Published on <strong className="text-[var(--ink-main)]">{item.platform}</strong>
                  </div>
                </div>
                <div className="pt-3 border-t border-[var(--border-line)] flex items-center justify-between">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelectPerson?.(item.studentName);
                    }}
                    className="text-xs font-semibold text-[var(--accent-bright)] hover:underline cursor-pointer"
                  >
                    {item.studentName}
                  </button>
                  {isSafeMediaUrl(item.linkUrl) && (
                    <a
                      href={item.linkUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={(e) => e.stopPropagation()}
                      className="inline-flex items-center gap-1 text-xs text-[var(--ink-muted)] hover:text-[var(--ink-main)]"
                    >
                      <span>Open</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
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

