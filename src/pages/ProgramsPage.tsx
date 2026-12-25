import { Calendar, ExternalLink, FileSpreadsheet, FileText, MapPin, Search, User } from 'lucide-react';
import { useMemo, useState } from 'react';
import { DetailView } from '../components/DetailView';
import { MediaFrame } from '../components/MediaFrame';
import { downloadTableExcel, downloadTablePdf } from '../lib/exports';
import type {
  Announcement,
  Club,
  CompetitionResult,
  HighlightEntry,
  HousingProgram,
  PageRoute,
} from '../types';

interface ProgramsPageProps {
  announcements: Announcement[];
  results: CompetitionResult[];
  highlights: HighlightEntry[];
  clubs: Club[];
  housingPrograms?: HousingProgram[];
  onNavigate: (page: PageRoute, clubId?: string) => void;
}

type ProgramStatus = 'upcoming' | 'ongoing' | 'past';

interface UnifiedProgram {
  id: string;
  title: string;
  clubId: string;
  clubName: string;
  date: string;
  status: ProgramStatus;
  source: 'announcement' | 'result' | 'highlight' | 'housing';
  venueOrBy: string;
  detail: string;
  imageUrl?: string;
}

export function ProgramsPage({
  announcements,
  results,
  highlights,
  clubs,
  housingPrograms = [],
  onNavigate,
}: ProgramsPageProps) {
  const [statusFilter, setStatusFilter] = useState<'all' | ProgramStatus>('all');
  const [clubFilter, setClubFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [selectedProgram, setSelectedProgram] = useState<UnifiedProgram | null>(null);

  const clubMap = useMemo(() => new Map(clubs.map((c) => [c.id, c.name])), [clubs]);
  const todayStr = new Date().toISOString().slice(0, 10);

  // Merge announcements and completed results into one unified program schedule
  const allPrograms = useMemo<UnifiedProgram[]>(() => {
    const out: UnifiedProgram[] = [];
    const resultNames = new Set(results.map((r) => r.programName.trim().toUpperCase()));

    for (const ann of announcements) {
      const upper = ann.title.trim().toUpperCase();
      let status: ProgramStatus = 'upcoming';
      if (ann.date === todayStr) {
        status = 'ongoing';
      } else if (ann.date < todayStr || resultNames.has(upper)) {
        status = resultNames.has(upper) ? 'past' : 'ongoing';
      }
      out.push({
        id: `ann-${ann.id}`,
        title: ann.title,
        clubId: ann.clubId,
        clubName: clubMap.get(ann.clubId) || 'AL-Misbah Friends',
        date: ann.date,
        status,
        source: 'announcement',
        venueOrBy: ann.venue || ann.category,
        detail: ann.description,
        imageUrl: ann.imageUrl,
      });
    }

    for (const res of results) {
      const status: ProgramStatus = res.date > todayStr ? 'upcoming' : res.date === todayStr ? 'ongoing' : 'past';
      const winners = [res.firstPlaceName, res.secondPlaceName, res.thirdPlaceName]
        .filter((n) => n && n !== '—')
        .slice(0, 3)
        .join(' · ');
      out.push({
        id: `res-${res.id}`,
        title: res.programName,
        clubId: res.clubId,
        clubName: clubMap.get(res.clubId) || 'AL-Misbah Friends',
        date: res.date,
        status,
        source: 'result',
        venueOrBy: res.conductedBy ? `By ${res.conductedBy}` : `${res.entries?.length || 0} participants`,
        detail: winners ? `Winners: ${winners}` : 'Result recorded.',
        imageUrl: res.posterUrl,
      });
    }

    for (const hl of highlights) {
      const status: ProgramStatus = hl.date > todayStr ? 'upcoming' : hl.date === todayStr ? 'ongoing' : 'past';
      out.push({
        id: `hl-${hl.id}`,
        title: hl.programName,
        clubId: 'highlight',
        clubName: 'Highlighted Program',
        date: hl.date,
        status,
        source: 'highlight',
        venueOrBy: `${hl.studentName} · ${hl.prize}`,
        detail: hl.notes || `Highlight honor (+${hl.points} pts)`,
        imageUrl: hl.posterUrl,
      });
    }

    for (const hp of housingPrograms) {
      const status: ProgramStatus = hp.date > todayStr ? 'upcoming' : hp.date === todayStr ? 'ongoing' : 'past';
      out.push({
        id: `hs-${hp.id}`,
        title: hp.title,
        clubId: 'housing',
        clubName: `Housing Program · ${hp.category}`,
        date: hp.date,
        status,
        source: 'housing',
        venueOrBy: hp.venue || 'Hostel Campus',
        detail: hp.description,
        imageUrl: hp.imageUrl,
      });
    }

    return out.sort((a, b) => {
      const order: Record<ProgramStatus, number> = { ongoing: 0, upcoming: 1, past: 2 };
      if (order[a.status] !== order[b.status]) return order[a.status] - order[b.status];
      return b.date.localeCompare(a.date);
    });
  }, [announcements, results, highlights, housingPrograms, clubMap, todayStr]);

  const counts = useMemo(() => {
    return {
      all: allPrograms.length,
      upcoming: allPrograms.filter((p) => p.status === 'upcoming').length,
      ongoing: allPrograms.filter((p) => p.status === 'ongoing').length,
      past: allPrograms.filter((p) => p.status === 'past').length,
    };
  }, [allPrograms]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return allPrograms.filter((p) => {
      if (statusFilter !== 'all' && p.status !== statusFilter) return false;
      if (clubFilter !== 'all' && p.clubId !== clubFilter) return false;
      if (!q) return true;
      return (
        p.title.toLowerCase().includes(q) ||
        p.clubName.toLowerCase().includes(q) ||
        p.detail.toLowerCase().includes(q) ||
        p.venueOrBy.toLowerCase().includes(q)
      );
    });
  }, [allPrograms, statusFilter, clubFilter, search]);

  const buildExport = () => ({
    title: 'All Programs Directory (Past, Ongoing & Upcoming)',
    subtitle: `${filtered.length} program(s) · Filter: ${statusFilter.toUpperCase()}`,
    filename: `AL_Misbah_Programs_${new Date().toISOString().slice(0, 10)}`,
    columns: ['#', 'Program Name', 'Status', 'Club', 'Date', 'Venue / Conducted By', 'Details'],
    rows: filtered.map((p, i) => [
      i + 1,
      p.title,
      p.status.toUpperCase(),
      p.clubName,
      p.date,
      p.venueOrBy,
      p.detail,
    ]),
  });

  const statusLabel = (s: ProgramStatus) => {
    if (s === 'upcoming') return { text: 'Upcoming', cls: 'bg-sky-600/90 text-white' };
    if (s === 'ongoing') return { text: 'Ongoing', cls: 'bg-amber-600/90 text-white' };
    return { text: 'Past / Completed', cls: 'bg-emerald-800/90 text-white' };
  };

  if (selectedProgram) {
    const st = statusLabel(selectedProgram.status);
    const targetRoute: PageRoute =
      selectedProgram.source === 'result'
        ? 'results'
        : selectedProgram.source === 'highlight'
        ? 'highlights'
        : selectedProgram.source === 'housing'
        ? 'housing'
        : 'announcements';
    const targetLabel =
      selectedProgram.source === 'result'
        ? 'Open Results Page'
        : selectedProgram.source === 'highlight'
        ? 'Open Highlights Page'
        : selectedProgram.source === 'housing'
        ? 'Open Housing Portal'
        : 'Open Announcements Page';
    const others = allPrograms.filter((p) => p.id !== selectedProgram.id);

    return (
      <DetailView
        backLabel="Back to Programs"
        onBack={() => setSelectedProgram(null)}
        badge={st.text}
        title={selectedProgram.title}
        subtitle={selectedProgram.clubName}
        imageUrl={selectedProgram.imageUrl}
        description={selectedProgram.detail}
        meta={[
          { label: 'Date', value: selectedProgram.date },
          { label: 'Status', value: st.text },
          { label: 'Host / Wing', value: selectedProgram.clubName },
          { label: 'Venue / Info', value: selectedProgram.venueOrBy },
        ]}
        actions={
          <button
            type="button"
            onClick={() => onNavigate(targetRoute)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent)] px-4 py-2 text-xs font-semibold text-white hover:bg-[var(--accent-hover)] cursor-pointer"
          >
            <span>{targetLabel}</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </button>
        }
        moreHeading="Other Programs"
        moreItems={others.map((p) => ({
          id: p.id,
          title: p.title,
          subtitle: p.detail,
          badge: statusLabel(p.status).text,
          imageUrl: p.imageUrl,
          meta: `${p.clubName} · ${p.date}`,
          onSelect: () => setSelectedProgram(p),
        }))}
        emptyMoreText="No other programs found."
      />
    );
  }

  return (
    <div className="space-y-8 pb-12">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[var(--border-line)] pb-6">
        <div className="max-w-2xl">
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[var(--ink-main)] tracking-tight">
            All Programs
          </h1>
          <p className="text-sm text-[var(--ink-muted)] mt-1.5">
            Every past, ongoing, and upcoming program across AL-Misbah Friends in one unified schedule.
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

      {/* Status Filter Tabs */}
      <div className="flex flex-wrap items-center gap-2">
        {(
          [
            { id: 'all', label: `All (${counts.all})` },
            { id: 'upcoming', label: `Upcoming (${counts.upcoming})` },
            { id: 'ongoing', label: `Ongoing (${counts.ongoing})` },
            { id: 'past', label: `Past (${counts.past})` },
          ] as Array<{ id: 'all' | ProgramStatus; label: string }>
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setStatusFilter(tab.id)}
            className={`px-4 py-2 text-xs font-medium rounded-xl transition-colors cursor-pointer ${
              statusFilter === tab.id
                ? 'bg-[var(--accent)] text-white'
                : 'bg-[var(--bg-surface)] border border-[var(--border-line)] text-[var(--ink-muted)] hover:text-[var(--ink-main)]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Search + Club Filter */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-[var(--ink-muted)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search programs, clubs, venues, or winners..."
            className="w-full pl-10 pr-4 py-2.5 text-sm rounded-xl bg-[var(--bg-surface)] border border-[var(--border-line)] text-[var(--ink-main)]"
          />
        </div>
        <select
          value={clubFilter}
          onChange={(e) => setClubFilter(e.target.value)}
          className="px-4 py-2.5 text-sm rounded-xl bg-[var(--bg-surface)] border border-[var(--border-line)] text-[var(--ink-main)] cursor-pointer"
        >
          <option value="all">All Clubs & Housing</option>
          <option value="housing">Housing Programs ({housingPrograms.length})</option>
          {clubs.map((c) => (
            <option key={c.id} value={c.id}>{c.name}</option>
          ))}
        </select>
      </div>

      {filtered.length === 0 ? (
        <div className="bg-[var(--bg-surface)] border border-[var(--border-line)] rounded-2xl p-12 text-center text-sm text-[var(--ink-muted)]">
          No programs matched your filter.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          {filtered.map((p) => {
            const st = statusLabel(p.status);
            return (
              <article
                key={p.id}
                onClick={() => {
                  setSelectedProgram(p);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setSelectedProgram(p);
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }
                }}
                className="group flex flex-col bg-[var(--bg-surface)] border border-[var(--border-line)] hover:border-[var(--accent-border)] rounded-2xl overflow-hidden transition-all duration-200 hover:-translate-y-0.5 cursor-pointer"
              >
                <div className="relative aspect-[16/10] bg-[var(--bg-subtle)] border-b border-[var(--border-line)] overflow-hidden">
                  <MediaFrame
                    src={p.imageUrl}
                    alt={p.title}
                    className="w-full h-full"
                    imgClassName="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                    fallbackTitle={p.title}
                  />
                  <span className={`absolute top-3 left-3 px-2.5 py-1 rounded-lg text-[10px] font-semibold uppercase tracking-wide ${st.cls}`}>
                    {st.text}
                  </span>
                  <span className="absolute top-3 right-3 px-2.5 py-1 rounded-lg bg-black/70 text-white text-[10px] font-mono tabular-nums flex items-center gap-1">
                    <Calendar className="w-3 h-3 text-[#F3D58D]" />
                    {p.date}
                  </span>
                </div>

                <div className="p-5 flex-1 flex flex-col justify-between space-y-3">
                  <div>
                    <div className="text-[11px] font-semibold text-[var(--accent-bright)] mb-1">
                      {p.clubName}
                    </div>
                    <h2 className="font-display text-lg font-semibold text-[var(--ink-main)] leading-snug mb-2">
                      {p.title}
                    </h2>
                    <p className="text-xs text-[var(--ink-muted)] leading-relaxed line-clamp-2">
                      {p.detail}
                    </p>
                  </div>
                  <div className="pt-3 border-t border-[var(--border-line)] flex items-center justify-between text-xs text-[var(--ink-muted)]">
                    <span className="inline-flex items-center gap-1 truncate">
                      {p.source === 'result' ? (
                        <User className="w-3.5 h-3.5 shrink-0 text-[var(--accent-bright)]" />
                      ) : (
                        <MapPin className="w-3.5 h-3.5 shrink-0 text-[var(--accent-bright)]" />
                      )}
                      <span className="truncate">{p.venueOrBy}</span>
                    </span>
                    <span className="text-[11px] font-medium text-[var(--accent-bright)] shrink-0 ml-2">
                      {p.source === 'result'
                        ? 'View Result →'
                        : p.source === 'highlight'
                        ? 'Highlight →'
                        : p.source === 'housing'
                        ? 'Housing →'
                        : 'Notice →'}
                    </span>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
