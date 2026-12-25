import { Calendar, MapPin, Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import { DetailView } from '../components/DetailView';
import { MediaFrame } from '../components/MediaFrame';
import type { Announcement, Club, HighlightEntry } from '../types';

interface AnnouncementsPageProps {
  announcements: Announcement[];
  clubs: Club[];
  highlights?: HighlightEntry[];
}

export function AnnouncementsPage({ announcements, clubs, highlights = [] }: AnnouncementsPageProps) {
  const [search, setSearch] = useState('');
  const [selectedClub, setSelectedClub] = useState('all');
  const [selectedNotice, setSelectedNotice] = useState<Announcement | null>(null);

  const clubMap = useMemo(() => new Map(clubs.map((c) => [c.id, c.name])), [clubs]);
  const todayStr = new Date().toISOString().slice(0, 10);

  const mergedAnnouncements = useMemo<Announcement[]>(() => {
    const existingTitles = new Set(announcements.map((a) => a.title.trim().toUpperCase()));
    const autoFromHighlights: Announcement[] = highlights
      .filter((h) => h.date >= todayStr && !existingTitles.has(h.programName.trim().toUpperCase()))
      .map((h) => ({
        id: `auto-hl-${h.id}`,
        title: h.programName,
        clubId: 'highlight',
        date: h.date,
        venue: h.prize || 'Highlighted Event',
        category: 'Highlight Program',
        description: h.notes || `Upcoming highlighted program featuring ${h.studentName}.`,
        imageUrl: h.posterUrl,
      }));
    return [...autoFromHighlights, ...announcements];
  }, [announcements, highlights, todayStr]);

  const sortedAll = useMemo(
    () => [...mergedAnnouncements].sort((a, b) => a.date.localeCompare(b.date)),
    [mergedAnnouncements]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return sortedAll.filter((item) => {
      const matchesClub = selectedClub === 'all' || item.clubId === selectedClub;
      const clubName = (
        item.clubId === 'highlight' ? 'Highlighted Program' : clubMap.get(item.clubId) || ''
      ).toLowerCase();
      const matchesQuery =
        !q ||
        item.title.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.venue.toLowerCase().includes(q) ||
        clubName.includes(q);
      return matchesClub && matchesQuery;
    });
  }, [sortedAll, selectedClub, search, clubMap]);

  if (selectedNotice) {
    const clubLabel =
      selectedNotice.clubId === 'highlight'
        ? 'Highlighted Program'
        : clubMap.get(selectedNotice.clubId) || 'AL-Misbah Friends';
    const others = sortedAll.filter((a) => a.id !== selectedNotice.id);

    return (
      <DetailView
        backLabel="Back to Announcements"
        onBack={() => setSelectedNotice(null)}
        badge={selectedNotice.category || 'Announcement'}
        title={selectedNotice.title}
        subtitle={clubLabel}
        imageUrl={selectedNotice.imageUrl}
        description={selectedNotice.description}
        meta={[
          { label: 'Date', value: selectedNotice.date },
          { label: 'Club / Wing', value: clubLabel },
          ...(selectedNotice.venue ? [{ label: 'Venue', value: selectedNotice.venue }] : []),
          { label: 'Category', value: selectedNotice.category || 'General' },
        ]}
        moreHeading="Other Announcements"
        moreItems={others.map((item) => ({
          id: item.id,
          title: item.title,
          subtitle: item.description,
          badge: item.category,
          imageUrl: item.imageUrl,
          meta: item.date,
          onSelect: () => setSelectedNotice(item),
        }))}
        emptyMoreText="No other announcements available."
      />
    );
  }

  return (
    <div className="space-y-8 pb-12">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[var(--border-line)] pb-6">
        <div className="max-w-2xl">
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[var(--ink-main)] tracking-tight">
            Program Announcements
          </h1>
          <p className="text-sm text-[var(--ink-muted)] mt-1.5">
            Every upcoming gathering, competition, workshop, and exhibition with photos across all wings.
          </p>
        </div>
        <div className="text-xs font-mono tabular-nums text-[var(--ink-muted)]">
          {filtered.length} Notices
        </div>
      </div>

      {/* Search & Filter by Club */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-[var(--ink-muted)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search programs, venues, or clubs..."
            className="w-full pl-10 pr-4 py-2.5 text-sm rounded-xl bg-[var(--bg-surface)] border border-[var(--border-line)] text-[var(--ink-main)]"
          />
        </div>

        <select
          value={selectedClub}
          onChange={(e) => setSelectedClub(e.target.value)}
          aria-label="Filter announcements by club"
          className="px-4 py-2.5 text-sm rounded-xl bg-[var(--bg-surface)] border border-[var(--border-line)] text-[var(--ink-main)] cursor-pointer"
        >
          <option value="all">All Clubs ({clubs.length})</option>
          {clubs.map((club) => (
            <option key={club.id} value={club.id}>
              {club.name}
            </option>
          ))}
        </select>
      </div>

      {/* Box-by-Box ("dibba dibba") Photo Grid */}
      {filtered.length === 0 ? (
        <div className="bg-[var(--bg-surface)] border border-[var(--border-line)] rounded-2xl p-12 text-center text-sm text-[var(--ink-muted)]">
          No announcements matched your current filter.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          {filtered.map((item) => (
            <article
              key={item.id}
              role="button"
              tabIndex={0}
              onClick={() => {
                setSelectedNotice(item);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  setSelectedNotice(item);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }
              }}
              className="group flex flex-col bg-[var(--bg-surface)] border border-[var(--border-line)] hover:border-[var(--accent-border)] rounded-2xl overflow-hidden transition-all duration-200 hover:-translate-y-0.5 cursor-pointer"
            >
              <div className="relative aspect-[16/10] border-b border-[var(--border-line)] overflow-hidden bg-[var(--bg-subtle)]">
                <MediaFrame
                  src={item.imageUrl}
                  alt={item.title}
                  className="w-full h-full"
                  imgClassName="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                  fallbackTitle={item.title}
                />
                <div className="absolute top-3 left-3 px-2.5 py-1 rounded-lg bg-black/70 backdrop-blur-xs text-[11px] font-mono tabular-nums text-white flex items-center gap-1">
                  <Calendar className="w-3 h-3 text-[#F3D58D]" />
                  <span>{item.date}</span>
                </div>
              </div>

              <div className="p-5 flex-1 flex flex-col justify-between space-y-3">
                <div>
                  <div className="flex flex-wrap items-center gap-x-2 text-[11px] font-medium mb-1.5">
                    <span className="text-[var(--accent-bright)] font-semibold">
                      {item.clubId === 'highlight' ? 'Highlighted Program' : clubMap.get(item.clubId) || 'AL-Misbah Friends'}
                    </span>
                    <span className="text-[var(--ink-muted)]" aria-hidden="true">·</span>
                    <span className="text-[#B47B1D] dark:text-[#E0A947]">{item.category}</span>
                  </div>
                  <h2 className="font-display text-lg sm:text-xl font-semibold text-[var(--ink-main)] leading-snug mb-2">
                    {item.title}
                  </h2>
                  <p className="text-xs sm:text-sm text-[var(--ink-muted)] leading-relaxed line-clamp-3">
                    {item.description}
                  </p>
                </div>
                {item.venue && (
                  <div className="pt-3 border-t border-[var(--border-line)] flex items-center gap-1.5 text-xs text-[var(--ink-muted)]">
                    <MapPin className="w-3.5 h-3.5 shrink-0 text-[var(--accent-bright)]" />
                    <span className="truncate">{item.venue}</span>
                  </div>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

