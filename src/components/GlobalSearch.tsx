import {
  Award,
  BookOpen,
  Compass,
  Globe,
  Image as ImageIcon,
  Megaphone,
  Search,
  Sparkles,
  Trophy,
  User,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { ClassDataState, Member, PageRoute } from '../types';

interface GlobalSearchProps {
  data: ClassDataState;
  onNavigate: (page: PageRoute, clubId?: string) => void;
  onOpenMember: (member: Member, returnFrom?: PageRoute) => void;
}

interface SearchHit {
  id: string;
  title: string;
  subtitle: string;
  category:
    | 'Member'
    | 'Club'
    | 'Program'
    | 'Result'
    | 'Highlight'
    | 'Outreach'
    | 'Library'
    | 'Achievement'
    | 'Gallery';
  icon: typeof Search;
  onSelect: () => void;
}

/**
 * Global search across AL-Misbah Friends (strictly excludes all Housing data).
 */
export function GlobalSearch({ data, onNavigate, onOpenMember }: GlobalSearchProps) {
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        inputRef.current?.focus();
        setOpen(true);
      } else if (e.key === 'Escape') {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDocClick);
      document.removeEventListener('keydown', onKey);
    };
  }, []);

  const clubMap = useMemo(() => new Map(data.clubs.map((c) => [c.id, c.name])), [data.clubs]);

  const results = useMemo<SearchHit[]>(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    const hits: SearchHit[] = [];

    // 1. People (Core, Sub, Students) — deduplicated by Ad. No.
    const seenMember = new Set<string>();
    const allMembers: Array<{ m: Member; from: PageRoute; label: string }> = [
      ...data.coreCommittee.map((m) => ({ m, from: 'core' as PageRoute, label: 'Core Committee' })),
      ...data.subCommittee.map((m) => ({ m, from: 'sub' as PageRoute, label: 'Sub Committee' })),
      ...data.students.map((m) => ({ m, from: 'students' as PageRoute, label: 'Student' })),
    ];
    for (const { m, from, label } of allMembers) {
      const key = `${m.adNo}-${m.name}`.toLowerCase();
      if (seenMember.has(key)) continue;
      if (
        m.name.toLowerCase().includes(q) ||
        m.adNo.toLowerCase().includes(q) ||
        m.role.toLowerCase().includes(q) ||
        (m.expertise || '').toLowerCase().includes(q)
      ) {
        seenMember.add(key);
        hits.push({
          id: `mem-${m.id}`,
          title: m.name,
          subtitle: `${m.adNo} · ${m.role} (${label})`,
          category: 'Member',
          icon: User,
          onSelect: () => onOpenMember(m, from),
        });
      }
    }

    // 2. Clubs
    for (const club of data.clubs) {
      if (
        club.name.toLowerCase().includes(q) ||
        club.tagline.toLowerCase().includes(q) ||
        club.chairmanName.toLowerCase().includes(q) ||
        club.convenerName.toLowerCase().includes(q)
      ) {
        hits.push({
          id: `club-${club.id}`,
          title: club.name,
          subtitle: `${club.chairmanName} · ${club.tagline}`,
          category: 'Club',
          icon: Compass,
          onSelect: () => onNavigate('clubs', club.id),
        });
      }
    }

    // 3. Results (non-housing)
    for (const r of data.results) {
      const winnerMatch =
        r.firstPlaceName.toLowerCase().includes(q) ||
        r.secondPlaceName.toLowerCase().includes(q) ||
        r.thirdPlaceName.toLowerCase().includes(q) ||
        (r.entries || []).some((e) => e.studentName.toLowerCase().includes(q));
      if (
        r.programName.toLowerCase().includes(q) ||
        (clubMap.get(r.clubId) || '').toLowerCase().includes(q) ||
        winnerMatch
      ) {
        hits.push({
          id: `res-${r.id}`,
          title: r.programName,
          subtitle: `${clubMap.get(r.clubId) || 'Club'} · ${r.date} · 1st: ${r.firstPlaceName}`,
          category: 'Result',
          icon: Trophy,
          onSelect: () => onNavigate('results'),
        });
      }
    }

    // 4. Announcements / Programs (non-housing)
    for (const ann of data.announcements) {
      if (
        ann.title.toLowerCase().includes(q) ||
        ann.venue.toLowerCase().includes(q) ||
        ann.category.toLowerCase().includes(q) ||
        ann.description.toLowerCase().includes(q)
      ) {
        hits.push({
          id: `ann-${ann.id}`,
          title: ann.title,
          subtitle: `${clubMap.get(ann.clubId) || 'AL-Misbah'} · ${ann.date} · ${ann.venue}`,
          category: 'Program',
          icon: Megaphone,
          onSelect: () => onNavigate('announcements'),
        });
      }
    }

    // 5. Highlights
    for (const hl of data.highlights) {
      if (
        hl.programName.toLowerCase().includes(q) ||
        hl.studentName.toLowerCase().includes(q) ||
        hl.prize.toLowerCase().includes(q)
      ) {
        hits.push({
          id: `hl-${hl.id}`,
          title: hl.programName,
          subtitle: `${hl.studentName} · ${hl.prize}`,
          category: 'Highlight',
          icon: Sparkles,
          onSelect: () => onNavigate('highlights'),
        });
      }
    }

    // 6. Outreach
    for (const out of data.outreach) {
      if (
        out.topic.toLowerCase().includes(q) ||
        out.studentName.toLowerCase().includes(q) ||
        out.platform.toLowerCase().includes(q) ||
        out.workType.toLowerCase().includes(q)
      ) {
        hits.push({
          id: `out-${out.id}`,
          title: out.topic,
          subtitle: `${out.studentName} · ${out.platform} (${out.workType})`,
          category: 'Outreach',
          icon: Globe,
          onSelect: () => onNavigate('outreach'),
        });
      }
    }

    // 7. Library
    for (const item of data.library) {
      if (
        item.title.toLowerCase().includes(q) ||
        item.author.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.summary.toLowerCase().includes(q)
      ) {
        hits.push({
          id: `lib-${item.id}`,
          title: item.title,
          subtitle: `${item.author} · ${item.category}`,
          category: 'Library',
          icon: BookOpen,
          onSelect: () => onNavigate('library'),
        });
      }
    }

    // 8. Achievements
    for (const ach of data.achievements) {
      if (
        ach.title.toLowerCase().includes(q) ||
        ach.awardType.toLowerCase().includes(q) ||
        ach.description.toLowerCase().includes(q)
      ) {
        hits.push({
          id: `ach-${ach.id}`,
          title: ach.title,
          subtitle: `${ach.awardType} · ${ach.date}`,
          category: 'Achievement',
          icon: Award,
          onSelect: () => onNavigate('achievements'),
        });
      }
    }

    // 9. Gallery (non-housing)
    for (const gal of data.gallery) {
      if (gal.title.toLowerCase().includes(q) || gal.caption.toLowerCase().includes(q)) {
        hits.push({
          id: `gal-${gal.id}`,
          title: gal.title,
          subtitle: `${gal.date} · Gallery`,
          category: 'Gallery',
          icon: ImageIcon,
          onSelect: () => onNavigate('gallery'),
        });
      }
    }

    return hits.slice(0, 18);
  }, [query, data, clubMap, onNavigate, onOpenMember]);

  return (
    <div ref={wrapperRef} className="relative w-full max-w-2xl min-w-0">
      <div className="relative">
        <Search className="w-3.5 h-3.5 text-[var(--ink-muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          ref={inputRef}
          type="text"
          value={query}
          onFocus={() => setOpen(true)}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
          }}
          placeholder="Search students, clubs, results, library..."
          aria-label="Global search"
          className="w-full h-9 pl-9 pr-8 text-xs sm:text-sm rounded-xl bg-[var(--bg-surface)] border border-[var(--border-line)] text-[var(--ink-main)] placeholder:text-[var(--ink-muted)] focus:outline-none focus:border-[var(--accent-border)] transition-colors"
        />
        {query && (
          <button
            type="button"
            onClick={() => {
              setQuery('');
              inputRef.current?.focus();
            }}
            aria-label="Clear search"
            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--ink-muted)] hover:text-[var(--ink-main)] cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {open && query.trim().length > 0 && (
        <div className="absolute left-0 right-0 mt-2 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-line)] shadow-2xl overflow-hidden z-50 max-h-[65vh] overflow-y-auto">
          {results.length === 0 ? (
            <div className="px-4 py-6 text-center text-xs text-[var(--ink-muted)]">
              No matches found in AL-Misbah Friends for &ldquo;{query.trim()}&rdquo;.
            </div>
          ) : (
            <div className="divide-y divide-[var(--border-line)]">
              <div className="px-3.5 py-2 text-[10px] font-mono uppercase tracking-wider text-[var(--ink-muted)] bg-[var(--bg-subtle)]">
                {results.length} result{results.length === 1 ? '' : 's'}
              </div>
              {results.map((hit) => {
                const Icon = hit.icon;
                return (
                  <button
                    key={hit.id}
                    type="button"
                    onClick={() => {
                      hit.onSelect();
                      setOpen(false);
                      setQuery('');
                    }}
                    className="w-full flex items-center gap-3 px-3.5 py-2.5 text-left hover:bg-[var(--bg-subtle)] transition-colors cursor-pointer"
                  >
                    <div className="w-8 h-8 rounded-lg bg-[var(--accent-soft)] text-[var(--accent-bright)] flex items-center justify-center shrink-0">
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-xs sm:text-sm font-semibold text-[var(--ink-main)] truncate">
                        {hit.title}
                      </div>
                      <div className="text-[11px] text-[var(--ink-muted)] truncate">
                        {hit.subtitle}
                      </div>
                    </div>
                    <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded-md bg-[var(--bg-canvas)] border border-[var(--border-line)] text-[var(--ink-muted)] shrink-0">
                      {hit.category}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
