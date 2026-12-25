import { ArrowLeft, ArrowUpRight, Calendar, Crown, MapPin } from 'lucide-react';
import { useMemo } from 'react';
import { MemberAvatar } from '../components/MemberCard';
import { PodiumResultCard } from '../components/PodiumResultCard';
import { computeClubStandings } from '../lib/scoring';
import type { Announcement, Club, CompetitionResult } from '../types';

interface ClubsPageProps {
  clubs: Club[];
  announcements: Announcement[];
  results: CompetitionResult[];
  avatarByName?: Map<string, string>;
  selectedClubId: string | null;
  onSelectClub: (clubId: string | null) => void;
  onSelectPerson?: (name: string, adNo?: string) => void;
  onOpenResult?: (resultId: string) => void;
}

export function ClubsPage({
  clubs,
  announcements,
  results,
  avatarByName,
  selectedClubId,
  onSelectClub,
  onSelectPerson,
  onOpenResult,
}: ClubsPageProps) {
  const standings = useMemo(
    () => computeClubStandings(clubs, results),
    [clubs, results]
  );

  const selectedStanding = standings.find((s) => s.club.id === selectedClubId) || null;
  const selectedClub = selectedStanding?.club || null;
  const selectedRank = selectedClub
    ? standings.findIndex((s) => s.club.id === selectedClub.id) + 1
    : 0;

  if (selectedClub && selectedStanding) {
    const clubAnnouncements = announcements.filter((a) => a.clubId === selectedClub.id);
    const clubResults = results
      .filter((r) => r.clubId === selectedClub.id)
      .sort((a, b) => b.date.localeCompare(a.date));

    return (
      <div className="space-y-8 pb-12">
        <button
          onClick={() => onSelectClub(null)}
          className="inline-flex items-center gap-2 text-sm font-medium text-[var(--ink-muted)] hover:text-[var(--ink-main)] transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to All Wings</span>
        </button>

        {/* Club Dedicated Hero */}
        <section
          className="relative overflow-hidden rounded-3xl border border-[var(--border-line)] text-[#F5F2EB] p-8 sm:p-11"
          style={{
            background: 'linear-gradient(135deg, var(--accent-deep) 0%, #0b1612 65%, var(--accent-mid) 130%)',
          }}
        >
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div className="max-w-2xl">
              <div className="flex flex-wrap items-center gap-3 text-xs font-mono tabular-nums text-[#E0A947] mb-3">
                <span>Rank {String(selectedRank).padStart(2, '0')} of {clubs.length}</span>
                <span aria-hidden="true">·</span>
                <span>{selectedStanding.programCount} programs</span>
                <span aria-hidden="true">·</span>
                <span>{selectedStanding.totalPoints} award pts</span>
              </div>
              <h1 className="font-display text-3xl sm:text-5xl font-semibold tracking-tight leading-tight text-balance mb-3">
                {selectedClub.name}
              </h1>
              <p className="text-base text-[#EBD29A] font-medium mb-4">{selectedClub.tagline}</p>
              <p className="text-sm sm:text-base leading-relaxed text-[#C1D0C8]">
                {selectedClub.description}
              </p>
            </div>
            {selectedRank === 1 && (
              <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#F3D58D] shrink-0">
                <Crown className="w-4 h-4" />
                <span>Leading Wing</span>
              </div>
            )}
          </div>
        </section>

        {/* Leadership: Chairman & Convener ONLY (NO club member list as requested) */}
        <section className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <button
            type="button"
            onClick={() => onSelectPerson?.(selectedClub.chairmanName, selectedClub.chairmanAdNo)}
            className="text-left bg-[var(--bg-surface)] border border-[var(--border-line)] hover:border-[var(--accent-border)] rounded-2xl p-6 flex items-center gap-5 transition-colors cursor-pointer"
          >
            <MemberAvatar
              name={selectedClub.chairmanName}
              avatarUrl={selectedClub.chairmanAvatar}
              sizeClass="w-16 h-16"
              textClass="text-xl"
            />
            <div>
              <div className="text-xs font-semibold text-[#B47B1D] dark:text-[#E0A947] mb-1">
                Club Chairman
              </div>
              <h2 className="font-display text-xl font-semibold text-[var(--ink-main)]">
                {selectedClub.chairmanName}
              </h2>
              {selectedClub.chairmanAdNo && (
                <div className="font-mono text-xs tabular-nums text-[var(--ink-muted)] mt-0.5">
                  {selectedClub.chairmanAdNo}
                </div>
              )}
            </div>
          </button>

          <button
            type="button"
            onClick={() => onSelectPerson?.(selectedClub.convenerName, selectedClub.convenerAdNo)}
            className="text-left bg-[var(--bg-surface)] border border-[var(--border-line)] hover:border-[var(--accent-border)] rounded-2xl p-6 flex items-center gap-5 transition-colors cursor-pointer"
          >
            <MemberAvatar
              name={selectedClub.convenerName}
              avatarUrl={selectedClub.convenerAvatar}
              sizeClass="w-16 h-16"
              textClass="text-xl"
            />
            <div>
              <div className="text-xs font-semibold text-[var(--accent-bright)] mb-1">
                Club Convener
              </div>
              <h2 className="font-display text-xl font-semibold text-[var(--ink-main)]">
                {selectedClub.convenerName}
              </h2>
              {selectedClub.convenerAdNo && (
                <div className="font-mono text-xs tabular-nums text-[var(--ink-muted)] mt-0.5">
                  {selectedClub.convenerAdNo}
                </div>
              )}
            </div>
          </button>
        </section>

        {/* Club Program Announcements */}
        <section className="space-y-4">
          <h2 className="font-display text-2xl font-semibold text-[var(--ink-main)]">
            Program Announcements
          </h2>
          {clubAnnouncements.length === 0 ? (
            <div className="bg-[var(--bg-surface)] border border-[var(--border-line)] rounded-2xl p-8 text-sm text-[var(--ink-muted)]">
              No upcoming program announcements listed for this wing yet.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {clubAnnouncements.map((ann) => (
                <article
                  key={ann.id}
                  className="bg-[var(--bg-surface)] border border-[var(--border-line)] rounded-2xl p-6"
                >
                  <div className="flex items-center gap-2 text-xs font-mono tabular-nums text-[var(--ink-muted)] mb-2">
                    <Calendar className="w-3.5 h-3.5 text-[var(--accent-bright)]" />
                    <span>{ann.date}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-sans">{ann.category}</span>
                  </div>
                  <h3 className="font-display text-xl font-semibold text-[var(--ink-main)] mb-2">
                    {ann.title}
                  </h3>
                  <p className="text-sm text-[var(--ink-muted)] leading-relaxed mb-4">
                    {ann.description}
                  </p>
                  <div className="flex items-center gap-1.5 text-xs text-[var(--ink-muted)]">
                    <MapPin className="w-3.5 h-3.5 shrink-0" />
                    <span>{ann.venue}</span>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

        {/* Club Podium Results (Scrollable) */}
        <section className="space-y-4">
          <div className="flex items-baseline justify-between gap-2">
            <h2 className="font-display text-2xl font-semibold text-[var(--ink-main)]">
              Competition Results ({clubResults.length})
            </h2>
            <span className="font-mono text-xs text-[var(--ink-muted)]">
              5 pts / program · 8 pts with poster
            </span>
          </div>
          {clubResults.length === 0 ? (
            <div className="bg-[var(--bg-surface)] border border-[var(--border-line)] rounded-2xl p-8 text-sm text-[var(--ink-muted)]">
              Results for this wing will appear here once announced.
            </div>
          ) : (
            <div className="space-y-6 max-h-[820px] overflow-y-auto pr-1">
              {clubResults.map((res) => (
                <PodiumResultCard
                  key={res.id}
                  result={res}
                  clubName={selectedClub.name}
                  avatarByName={avatarByName}
                  onOpenResult={onOpenResult ? () => onOpenResult(res.id) : undefined}
                  onSelectWinner={onOpenResult ? undefined : onSelectPerson}
                />
              ))}
            </div>
          )}
        </section>
      </div>
    );
  }

  return (
    <div className="space-y-8 pb-12">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[var(--border-line)] pb-6">
        <div className="max-w-2xl">
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[var(--ink-main)] tracking-tight">
            AL-Misbah Friends Clubs
          </h1>
          <p className="text-sm text-[var(--ink-muted)] mt-1.5 leading-relaxed">
            Explore each distinct fellowship wing to view leadership, announced programs, and podium results.
          </p>
        </div>
        <div className="text-xs font-mono tabular-nums text-[var(--ink-muted)]">
          {clubs.length} Active Wings
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
        {standings.map((s, index) => {
          const { club } = s;
          return (
            <button
              key={club.id}
              onClick={() => onSelectClub(club.id)}
              className="group text-left bg-[var(--bg-surface)] border border-[var(--border-line)] hover:border-[var(--accent-border)] rounded-2xl p-6 sm:p-7 transition-all duration-200 hover:-translate-y-0.5 flex flex-col justify-between cursor-pointer"
            >
              <div>
                <div className="flex items-center justify-between mb-4">
                  <span
                    className={`font-mono text-xs tabular-nums font-semibold ${
                      index === 0
                        ? 'text-[#B47B1D] dark:text-[#E0A947]'
                        : 'text-[var(--ink-muted)]'
                    }`}
                  >
                    Wing {String(index + 1).padStart(2, '0')} · {s.programCount} programs · {s.totalPoints} pts
                  </span>
                  <ArrowUpRight className="w-4 h-4 text-[var(--ink-muted)] transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </div>
                <h2 className="font-display text-2xl font-semibold text-[var(--ink-main)] tracking-tight mb-1.5">
                  {club.name}
                </h2>
                <p className="text-xs font-medium text-[var(--accent-bright)] mb-3">
                  {club.tagline}
                </p>
                <p className="text-sm text-[var(--ink-muted)] leading-relaxed mb-6 line-clamp-2">
                  {club.description}
                </p>
              </div>

              <div className="pt-4 border-t border-[var(--border-line)] flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-[var(--ink-muted)]">
                <span>
                  Chair: <strong className="font-medium text-[var(--ink-main)]">{club.chairmanName}</strong>
                </span>
                <span>
                  Convener: <strong className="font-medium text-[var(--ink-main)]">{club.convenerName}</strong>
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
