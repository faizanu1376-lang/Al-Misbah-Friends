import { MapPin, Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { Announcement, Club } from '../types';

interface AnnouncementsPageProps {
  announcements: Announcement[];
  clubs: Club[];
}

function getDateParts(dateStr: string): { day: string; month: string; year: string } {
  try {
    const parsed = new Date(`${dateStr}T00:00:00`);
    if (Number.isNaN(parsed.getTime())) {
      return { day: '--', month: dateStr.slice(0, 3), year: '' };
    }
    return {
      day: String(parsed.getDate()).padStart(2, '0'),
      month: parsed.toLocaleDateString('en-US', { month: 'short' }),
      year: String(parsed.getFullYear()),
    };
  } catch {
    return { day: '--', month: dateStr, year: '' };
  }
}

export function AnnouncementsPage({ announcements, clubs }: AnnouncementsPageProps) {
  const [search, setSearch] = useState('');
  const [selectedClub, setSelectedClub] = useState('all');

  const clubMap = useMemo(() => new Map(clubs.map((c) => [c.id, c.name])), [clubs]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...announcements]
      .sort((a, b) => a.date.localeCompare(b.date))
      .filter((item) => {
        const matchesClub = selectedClub === 'all' || item.clubId === selectedClub;
        const clubName = (clubMap.get(item.clubId) || '').toLowerCase();
        const matchesQuery =
          !q ||
          item.title.toLowerCase().includes(q) ||
          item.description.toLowerCase().includes(q) ||
          item.venue.toLowerCase().includes(q) ||
          clubName.includes(q);
        return matchesClub && matchesQuery;
      });
  }, [announcements, selectedClub, search, clubMap]);

  return (
    <div className="space-y-8 pb-12">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[#E5E2DA] dark:border-[#22302C] pb-6">
        <div className="max-w-2xl">
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#141A18] dark:text-[#F2F4F2] tracking-tight">
            Program Announcements
          </h1>
          <p className="text-sm text-[#5D6964] dark:text-[#96A6A0] mt-1.5">
            Every upcoming gathering, competition, workshop, and exhibition across all wings.
          </p>
        </div>
        <div className="text-xs font-mono tabular-nums text-[#6B7772] dark:text-[#92A39C]">
          {filtered.length} Notices
        </div>
      </div>

      {/* Search & Filter by Club */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-[#7C8882] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search programs, venues, or clubs..."
            className="w-full pl-10 pr-4 py-2.5 text-sm rounded-xl bg-white dark:bg-[#121A18] border border-[#E5E2DA] dark:border-[#22302C] text-[#141A18] dark:text-[#F2F4F2] placeholder:text-[#8A9690] focus:outline-none focus:ring-2 focus:ring-[#0F5132]/40"
          />
        </div>

        <select
          value={selectedClub}
          onChange={(e) => setSelectedClub(e.target.value)}
          aria-label="Filter announcements by club"
          className="px-4 py-2.5 text-sm rounded-xl bg-white dark:bg-[#121A18] border border-[#E5E2DA] dark:border-[#22302C] text-[#141A18] dark:text-[#F2F4F2] focus:outline-none focus:ring-2 focus:ring-[#0F5132]/40 cursor-pointer"
        >
          <option value="all">All Clubs ({clubs.length})</option>
          {clubs.map((club) => (
            <option key={club.id} value={club.id}>
              {club.name}
            </option>
          ))}
        </select>
      </div>

      {/* Editorial Date-Block Feed */}
      {filtered.length === 0 ? (
        <div className="bg-white dark:bg-[#121A18] border border-[#E5E2DA] dark:border-[#22302C] rounded-2xl p-12 text-center text-sm text-[#64706B] dark:text-[#92A39C]">
          No announcements matched your current filter.
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((item) => {
            const { day, month, year } = getDateParts(item.date);
            return (
              <article
                key={item.id}
                className="group grid grid-cols-1 sm:grid-cols-12 gap-5 items-center bg-white dark:bg-[#121A18] border border-[#E5E2DA] dark:border-[#22302C] hover:border-[#0F5132]/45 dark:hover:border-[#34D399]/45 rounded-2xl p-5 sm:p-6 transition-all duration-200"
              >
                {/* Bold Editorial Date Block */}
                <div className="sm:col-span-2 flex sm:flex-col items-baseline sm:items-center sm:justify-center gap-2 sm:gap-0 sm:border-r sm:border-[#EFECE5] dark:sm:border-[#1E2B27] sm:pr-4 text-left sm:text-center">
                  <span className="font-display text-3xl sm:text-4xl font-semibold text-[#0F5132] dark:text-[#34D399] leading-none tabular-nums">
                    {day}
                  </span>
                  <span className="text-xs font-medium tracking-wide text-[#5D6964] dark:text-[#96A6A0] sm:mt-1">
                    {month} {year}
                  </span>
                </div>

                {/* Notice Details */}
                <div className="sm:col-span-10 space-y-2">
                  <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#6B7772] dark:text-[#92A39C]">
                    <span className="font-medium text-[#B47B1D] dark:text-[#E0A947]">
                      {clubMap.get(item.clubId) || 'Al-Misbah Friends'}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{item.category}</span>
                    {item.venue && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="w-3 h-3" />
                          {item.venue}
                        </span>
                      </>
                    )}
                  </div>
                  <h2 className="font-display text-xl sm:text-2xl font-semibold text-[#141A18] dark:text-[#F2F4F2] tracking-tight leading-snug">
                    {item.title}
                  </h2>
                  <p className="text-sm text-[#4F5B56] dark:text-[#A3B0AA] leading-relaxed max-w-3xl">
                    {item.description}
                  </p>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
