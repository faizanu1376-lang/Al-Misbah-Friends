import {
  Award,
  BookOpen,
  Crown,
  Feather,
  Flame,
  Medal,
  Sparkles,
  Star,
  Trophy,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { DetailView } from '../components/DetailView';
import { MediaFrame } from '../components/MediaFrame';
import { assignRanksWithTies, computeClubStandings, computeTopPerformers } from '../lib/scoring';
import type { Achievement, ClassDataState, PageRoute } from '../types';

interface AwardsPageProps {
  data: ClassDataState;
  onSelectPerson: (name: string, adNo?: string) => void;
  onNavigate: (page: PageRoute, clubId?: string) => void;
}

type AwardCategory = 'all' | 'student' | 'club' | 'literary';

interface AwardCardModel {
  id: string;
  category: Exclude<AwardCategory, 'all'>;
  badge: string;
  title: string;
  winner: string;
  subtitle: string;
  metric: string;
  gradient: string;
  borderColor: string;
  icon: typeof Trophy;
  avatarUrl?: string;
  onClick?: () => void;
}

export function AwardsPage({ data, onSelectPerson, onNavigate }: AwardsPageProps) {
  const [filter, setFilter] = useState<AwardCategory>('all');
  const [selectedAwardId, setSelectedAwardId] = useState<string | null>(null);
  const [selectedCitation, setSelectedCitation] = useState<Achievement | null>(null);

  const avatarByName = useMemo(() => {
    const map = new Map<string, string>();
    for (const m of [...data.coreCommittee, ...data.subCommittee, ...data.students]) {
      if (m.avatarUrl && m.avatarUrl.trim()) {
        map.set(m.name.trim().toUpperCase(), m.avatarUrl.trim());
      }
    }
    return map;
  }, [data.coreCommittee, data.subCommittee, data.students]);

  const awards = useMemo<AwardCardModel[]>(() => {
    const list: AwardCardModel[] = [];

    // 1. Champion Club Award
    const standings = computeClubStandings(data.clubs, data.results);
    const champClub = standings[0];
    if (champClub) {
      list.push({
        id: 'aw-club-champ',
        category: 'club',
        badge: 'Champion Club',
        title: 'Overall Best Club Trophy',
        winner: champClub.club.name,
        subtitle: champClub.club.tagline,
        metric: `${champClub.totalPoints} pts · ${champClub.programCount} programs`,
        gradient: 'linear-gradient(145deg, #FEF3C7 0%, #F59E0B 50%, #B45309 100%)',
        borderColor: '#FDE68A',
        icon: Crown,
        onClick: () => onNavigate('clubs', champClub.club.id),
      });
    }

    // 2. Most Active Poster Club
    const byPosters = [...standings].sort((a, b) => b.posterCount - a.posterCount);
    if (byPosters[0] && byPosters[0].posterCount > 0) {
      list.push({
        id: 'aw-club-poster',
        category: 'club',
        badge: 'Media Excellence',
        title: 'Best Presentation & Poster Club',
        winner: byPosters[0].club.name,
        subtitle: 'Recognized for timely visual posters alongside every result release.',
        metric: `${byPosters[0].posterCount} poster editions`,
        gradient: 'linear-gradient(145deg, #E0F2FE 0%, #38BDF8 55%, #0369A1 100%)',
        borderColor: '#BAE6FD',
        icon: Star,
        onClick: () => onNavigate('clubs', byPosters[0].club.id),
      });
    }

    // 3. Top 3 Overall Performers
    const performers = computeTopPerformers(data.results, data.highlights, data.outreach);
    const topMeta = [
      {
        badge: 'Golden Laureate',
        title: 'Overall Best Performer (1st)',
        gradient: 'linear-gradient(145deg, #FEF3C7 0%, #F59E0B 48%, #92400E 100%)',
        borderColor: '#FDE68A',
        icon: Trophy,
      },
      {
        badge: 'Silver Distinction',
        title: 'Runner-Up Performer (2nd)',
        gradient: 'linear-gradient(145deg, #F8FAFC 0%, #CBD5E1 52%, #64748B 100%)',
        borderColor: '#E2E8F0',
        icon: Medal,
      },
      {
        badge: 'Bronze Merit',
        title: 'Third Best Performer (3rd)',
        gradient: 'linear-gradient(145deg, #FFEDD5 0%, #CD7F32 52%, #7C2D12 100%)',
        borderColor: '#FDBA74',
        icon: Award,
      },
    ];
    performers.slice(0, 3).forEach((p, idx) => {
      const m = topMeta[idx];
      list.push({
        id: `aw-perf-${idx}`,
        category: 'student',
        badge: m.badge,
        title: m.title,
        winner: p.studentName,
        subtitle: `${p.eventCount} combined events across clubs, highlights & outreach.`,
        metric: `${p.totalPoints} pts · Avg ${p.averageScore}`,
        gradient: m.gradient,
        borderColor: m.borderColor,
        icon: m.icon,
        avatarUrl: avatarByName.get(p.studentName.trim().toUpperCase()),
        onClick: () => onSelectPerson(p.studentName),
      });
    });

    // 4. Most 1st-Place Golds
    const goldCounts = new Map<string, number>();
    for (const r of data.results) {
      for (const e of assignRanksWithTies(r.entries || [])) {
        if (e.rank === 1) {
          const key = e.studentName.trim().toUpperCase();
          goldCounts.set(key, (goldCounts.get(key) || 0) + 1);
        }
      }
    }
    const topGold = Array.from(goldCounts.entries()).sort((a, b) => b[1] - a[1])[0];
    if (topGold) {
      list.push({
        id: 'aw-golds',
        category: 'student',
        badge: 'Champion of Champions',
        title: 'Most First-Place Finishes',
        winner: topGold[0],
        subtitle: 'Highest count of gold-medal podium finishes in batch competitions.',
        metric: `${topGold[1]} gold win${topGold[1] === 1 ? '' : 's'}`,
        gradient: 'linear-gradient(145deg, #DCFCE7 0%, #34D399 55%, #065F46 100%)',
        borderColor: '#A7F3D0',
        icon: Flame,
        avatarUrl: avatarByName.get(topGold[0]),
        onClick: () => onSelectPerson(topGold[0]),
      });
    }

    // 5. Star Writer / Outreach Champion
    const outCounts = new Map<string, number>();
    for (const o of data.outreach) {
      const key = o.studentName.trim().toUpperCase();
      outCounts.set(key, (outCounts.get(key) || 0) + 1);
    }
    const topOut = Array.from(outCounts.entries()).sort((a, b) => b[1] - a[1])[0];
    if (topOut) {
      list.push({
        id: 'aw-outreach',
        category: 'literary',
        badge: 'Outreach Laureate',
        title: 'Star Writer & Published Author',
        winner: topOut[0],
        subtitle: 'Recognized for external poems, essays, and articles published across platforms.',
        metric: `${topOut[1]} published work${topOut[1] === 1 ? '' : 's'}`,
        gradient: 'linear-gradient(145deg, #EDE9FE 0%, #A78BFA 55%, #4C1D95 100%)',
        borderColor: '#DDD6FE',
        icon: Feather,
        avatarUrl: avatarByName.get(topOut[0]),
        onClick: () => onSelectPerson(topOut[0]),
      });
    }

    // 6. Library Contributor Award
    const libCounts = new Map<string, number>();
    for (const item of data.library) {
      const key = item.author.trim().toUpperCase();
      libCounts.set(key, (libCounts.get(key) || 0) + 1);
    }
    const topLib = Array.from(libCounts.entries()).sort((a, b) => b[1] - a[1])[0];
    if (topLib) {
      list.push({
        id: 'aw-library',
        category: 'literary',
        badge: 'Archive Keeper',
        title: 'Digital Library Contributor',
        winner: topLib[0],
        subtitle: 'Enriched the shared AL-Misbah Friends reading room with original texts.',
        metric: `${topLib[1]} library item${topLib[1] === 1 ? '' : 's'}`,
        gradient: 'linear-gradient(145deg, #FEF9C3 0%, #FACC15 55%, #854D0E 100%)',
        borderColor: '#FEF08A',
        icon: BookOpen,
        avatarUrl: avatarByName.get(topLib[0]),
        onClick: () => onSelectPerson(topLib[0]),
      });
    }

    // 7. Rising Highlight Star
    const topHl = [...data.highlights].sort((a, b) => (b.points || 0) - (a.points || 0))[0];
    if (topHl) {
      list.push({
        id: 'aw-highlight',
        category: 'literary',
        badge: 'Special Spotlight',
        title: 'External Highlight Honor',
        winner: topHl.studentName.toUpperCase(),
        subtitle: `${topHl.programName} — ${topHl.prize}`,
        metric: `+${topHl.points} honor pts`,
        gradient: 'linear-gradient(145deg, #FFE4E6 0%, #FB7185 55%, #9F1239 100%)',
        borderColor: '#FECDD3',
        icon: Sparkles,
        avatarUrl: avatarByName.get(topHl.studentName.trim().toUpperCase()),
        onClick: () => onSelectPerson(topHl.studentName),
      });
    }

    return list;
  }, [data, avatarByName, onNavigate, onSelectPerson]);

  const filtered = filter === 'all' ? awards : awards.filter((a) => a.category === filter);
  const selectedAward = selectedAwardId ? awards.find((a) => a.id === selectedAwardId) || null : null;

  if (selectedAward) {
    const Icon = selectedAward.icon;
    const others = awards.filter((a) => a.id !== selectedAward.id);
    return (
      <DetailView
        backLabel="Back to Awards"
        onBack={() => setSelectedAwardId(null)}
        badge={selectedAward.badge}
        title={selectedAward.winner}
        subtitle={selectedAward.title}
        description={selectedAward.subtitle}
        heroSlot={
          <div
            style={{ background: selectedAward.gradient, borderColor: selectedAward.borderColor }}
            className="podium-shine relative p-8 sm:p-12 border-b flex flex-col sm:flex-row sm:items-center justify-between gap-6"
          >
            <div className="space-y-3 relative z-10">
              <span className="inline-block px-3 py-1 rounded-full bg-white/90 text-[#1F2937] text-xs font-bold uppercase tracking-wider shadow-xs">
                {selectedAward.badge}
              </span>
              <div className="text-xs font-semibold uppercase tracking-wider text-[#1F2937]/80">
                {selectedAward.title}
              </div>
              <h1 className="font-display text-3xl sm:text-5xl font-bold text-[#111827]">
                {selectedAward.winner}
              </h1>
              <div className="font-mono text-sm font-bold text-[#111827] bg-white/70 px-3 py-1 rounded-lg w-fit">
                {selectedAward.metric}
              </div>
            </div>
            <div className="flex items-center gap-4 relative z-10">
              {selectedAward.avatarUrl && (
                <div className="w-24 h-24 rounded-2xl overflow-hidden border-2 border-white shadow-lg shrink-0">
                  <MediaFrame
                    src={selectedAward.avatarUrl}
                    alt={selectedAward.winner}
                    className="w-full h-full"
                    fallbackTitle={selectedAward.winner}
                  />
                </div>
              )}
              <div className="w-16 h-16 rounded-2xl bg-white/90 text-[#1F2937] flex items-center justify-center shadow-lg shrink-0">
                <Icon className="w-8 h-8" />
              </div>
            </div>
          </div>
        }
        actions={
          selectedAward.onClick ? (
            <button
              type="button"
              onClick={selectedAward.onClick}
              className="rounded-xl bg-[var(--accent)] px-4 py-2 text-xs font-semibold text-white hover:bg-[var(--accent-hover)] cursor-pointer"
            >
              {selectedAward.category === 'club' ? 'Open Club Page' : 'Open Winner Profile'}
            </button>
          ) : undefined
        }
        moreHeading="Other Awards & Honors"
        moreItems={others.map((aw) => ({
          id: aw.id,
          title: aw.winner,
          subtitle: aw.title,
          badge: aw.badge,
          imageUrl: aw.avatarUrl,
          meta: aw.metric,
          onSelect: () => setSelectedAwardId(aw.id),
        }))}
        emptyMoreText="No other awards available."
      />
    );
  }

  if (selectedCitation) {
    const others = data.achievements.filter((a) => a.id !== selectedCitation.id);
    return (
      <DetailView
        backLabel="Back to Awards"
        onBack={() => setSelectedCitation(null)}
        badge={selectedCitation.awardType || 'Honor'}
        title={selectedCitation.title}
        subtitle={`AL-Misbah Friends · ${selectedCitation.date}`}
        imageUrl={selectedCitation.imageUrl}
        description={selectedCitation.description}
        meta={[
          { label: 'Award Type', value: selectedCitation.awardType || 'Honor' },
          { label: 'Date', value: selectedCitation.date },
        ]}
        moreHeading="Other Citations & Achievements"
        moreItems={others.map((a) => ({
          id: a.id,
          title: a.title,
          subtitle: a.description,
          badge: a.awardType,
          imageUrl: a.imageUrl,
          meta: a.date,
          onSelect: () => setSelectedCitation(a),
        }))}
        emptyMoreText="No other citations available."
      />
    );
  }

  return (
    <div className="space-y-8 pb-12">
      {/* Header */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[var(--accent-deep)] via-[var(--accent-mid)] to-[#1F170B] text-white p-7 sm:p-10 border border-white/10">
        <div className="relative z-10 max-w-2xl">
          <div className="text-xs font-mono uppercase tracking-widest text-[#F3D58D] mb-2">
            Hall of Distinction · AL-Misbah Friends
          </div>
          <h1 className="font-display text-3xl sm:text-5xl font-semibold tracking-tight leading-tight">
            Awards & Honors
          </h1>
          <p className="text-sm text-white/80 mt-2.5 leading-relaxed">
            Celebrating champion clubs, top performers, gold medalists, published writers, and contributors across every wing of the class.
          </p>
        </div>
        <div className="absolute -right-10 -bottom-10 w-56 h-56 rounded-full bg-[#D4AF37]/15 blur-3xl animate-float-orb pointer-events-none" />
      </section>

      {/* Filter Tabs */}
      <div className="flex flex-wrap gap-2">
        {(
          [
            { id: 'all', label: `All Awards (${awards.length})` },
            { id: 'student', label: 'Student Awards' },
            { id: 'club', label: 'Club Awards' },
            { id: 'literary', label: 'Literary & Special' },
          ] as Array<{ id: AwardCategory; label: string }>
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setFilter(tab.id)}
            className={`px-4 py-2 text-xs font-medium rounded-xl transition-colors cursor-pointer ${
              filter === tab.id
                ? 'bg-[var(--accent)] text-white'
                : 'bg-[var(--bg-surface)] border border-[var(--border-line)] text-[var(--ink-muted)] hover:text-[var(--ink-main)]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Award Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4 gap-5">
        {filtered.map((aw) => {
          const Icon = aw.icon;
          return (
            <button
              key={aw.id}
              type="button"
              onClick={() => {
                setSelectedAwardId(aw.id);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="group text-left rounded-3xl overflow-hidden bg-[var(--bg-surface)] border border-[var(--border-line)] hover:border-[#D4AF37]/70 transition-all duration-300 hover:-translate-y-1 hover:shadow-xl flex flex-col cursor-pointer"
            >
              {/* Metallic Header Banner */}
              <div
                style={{ background: aw.gradient, borderColor: aw.borderColor }}
                className="podium-shine relative h-32 p-5 flex items-end justify-between border-b"
              >
                <div className="space-y-1 relative z-10 min-w-0 pr-3">
                  <span className="inline-block px-2.5 py-0.5 rounded-full bg-white/85 text-[#1F2937] text-[10px] font-bold uppercase tracking-wider shadow-xs">
                    {aw.badge}
                  </span>
                  <div className="font-mono text-[11px] font-bold text-[#111827] bg-white/60 px-2 py-0.5 rounded-md w-fit">
                    {aw.metric}
                  </div>
                </div>
                <div className="w-12 h-12 rounded-2xl bg-white/85 text-[#1F2937] flex items-center justify-center shadow-md shrink-0 relative z-10 transition-transform duration-300 group-hover:scale-110">
                  <Icon className="w-6 h-6" />
                </div>
              </div>

              {/* Body */}
              <div className="p-5 flex-1 flex flex-col justify-between gap-3">
                <div>
                  <div className="text-[11px] font-medium text-[var(--ink-muted)] uppercase tracking-wide mb-1">
                    {aw.title}
                  </div>
                  <div className="font-display text-2xl font-semibold text-[var(--ink-main)] leading-tight group-hover:text-[var(--accent-bright)] transition-colors">
                    {aw.winner}
                  </div>
                  <p className="text-xs text-[var(--ink-muted)] mt-2 leading-relaxed line-clamp-2">
                    {aw.subtitle}
                  </p>
                </div>

                {aw.avatarUrl && (
                  <div className="pt-3 border-t border-[var(--border-line)] flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-full overflow-hidden border border-[var(--border-line)] shrink-0">
                      <MediaFrame src={aw.avatarUrl} alt={aw.winner} className="w-full h-full" fallbackTitle={aw.winner} />
                    </div>
                    <span className="text-[11px] font-medium text-[var(--accent-bright)]">
                      View profile &rarr;
                    </span>
                  </div>
                )}
              </div>
            </button>
          );
        })}
      </div>

      {/* Special Heritage Honors from Achievements */}
      {data.achievements.length > 0 && (
        <section className="space-y-4 pt-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-2xl font-semibold text-[var(--ink-main)]">
              Class & Heritage Citations
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('achievements')}
              className="text-xs font-medium text-[var(--accent-bright)] hover:underline cursor-pointer"
            >
              View Achievements &rarr;
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {data.achievements.map((ach) => (
              <button
                key={ach.id}
                type="button"
                onClick={() => {
                  setSelectedCitation(ach);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="group text-left rounded-2xl overflow-hidden bg-[var(--bg-surface)] border border-[var(--border-line)] hover:border-[var(--accent-border)] transition-all hover:-translate-y-0.5 flex flex-col cursor-pointer"
              >
                <div className="aspect-[16/10] bg-[var(--bg-subtle)] overflow-hidden w-full">
                  <MediaFrame src={ach.imageUrl} alt={ach.title} className="w-full h-full" fallbackTitle={ach.title} />
                </div>
                <div className="p-4">
                  <div className="text-[10px] font-mono uppercase text-[#B47B1D] dark:text-[#E0A947] mb-1">
                    {ach.awardType}
                  </div>
                  <div className="font-display text-sm font-semibold text-[var(--ink-main)] leading-snug group-hover:text-[var(--accent-bright)]">
                    {ach.title}
                  </div>
                </div>
              </button>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
