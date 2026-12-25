import { ArrowRight, Calendar, Crown, Megaphone, Trophy } from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { PodiumResultCard } from '../components/PodiumResultCard';
import { computeClubStandings, computeTopPerformers } from '../lib/scoring';
import { getPatternBackgroundCss, type WeeklyStyle } from '../lib/weeklyStyle';
import type { ClassDataState, PageRoute } from '../types';

interface DashboardPageProps {
  data: ClassDataState;
  isDark: boolean;
  weeklyStyle: WeeklyStyle;
  onNavigate: (page: PageRoute, clubId?: string) => void;
  onSelectPerson?: (name: string, adNo?: string) => void;
  onOpenResult?: (resultId: string) => void;
}

export function DashboardPage({
  data,
  isDark,
  weeklyStyle,
  onNavigate,
  onSelectPerson,
  onOpenResult,
}: DashboardPageProps) {
  const defaultPeriod = data.periods.find((p) => p.kind === 'active')?.id || 'all';
  const [periodFilter, setPeriodFilter] = useState<string>(defaultPeriod);

  const standings = computeClubStandings(
    data.clubs,
    data.results,
    periodFilter === 'all' ? undefined : periodFilter
  );
  const topClub = standings[0];
  const secondClub = standings[1];
  const leadGap = topClub && secondClub ? topClub.totalPoints - secondClub.totalPoints : 0;

  const topPerformers = computeTopPerformers(
    data.results,
    data.highlights,
    data.outreach,
    periodFilter === 'all' ? undefined : periodFilter
  ).slice(0, 3);

  const chartData = standings.map((s, idx) => ({
    id: s.club.id,
    name: s.club.shortName || s.club.name,
    points: s.totalPoints,
    programs: s.programCount,
    rank: idx + 1,
  }));

  const activePeriodObj = data.periods.find((p) => p.id === periodFilter);
  const clubMap = new Map(data.clubs.map((c) => [c.id, c.name]));
  const avatarByName = useMemo(() => {
    const map = new Map<string, string>();
    for (const m of [...data.coreCommittee, ...data.subCommittee, ...data.students]) {
      if (m.avatarUrl && m.avatarUrl.trim()) {
        map.set(m.name.trim().toUpperCase(), m.avatarUrl.trim());
      }
    }
    return map;
  }, [data.coreCommittee, data.subCommittee, data.students]);
  const latestResults = data.results.slice(0, 4);
  const latestAnnouncements = data.announcements.slice(0, 4);
  const latestAchievements = data.achievements.slice(0, 3);

  const axisColor = isDark ? '#93a79e' : '#56665f';
  const gridColor = isDark ? '#1e2c27' : '#e2e8e4';

  return (
    <div className="space-y-8 pb-12">
      {/* Ornate Dashboard Hero Strip */}
      <section
        className={`relative overflow-hidden ${weeklyStyle.radiusClass} text-white p-7 sm:p-9 border border-white/10`}
        style={{
          background: `linear-gradient(${weeklyStyle.gradientAngle}deg, var(--accent-deep) 0%, var(--accent-mid) 100%)`,
        }}
      >
        <div
          className="absolute inset-0 text-white/[0.06] pointer-events-none"
          style={{
            backgroundImage: getPatternBackgroundCss(weeklyStyle.patternType),
            backgroundSize: '26px 26px',
          }}
          aria-hidden="true"
        />
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div>
            <div className="text-xs font-mono uppercase tracking-widest text-[#F3D58D] mb-2">
              {weeklyStyle.flourishSymbol} {weeklyStyle.label}
            </div>
            <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight leading-tight">
              AL-Misbah Friends Dashboard
            </h1>
            <p className="text-sm text-white/80 mt-1.5 max-w-xl">
              Best club award rankings (5 pts per program · 8 pts with poster), combined top performers, and recent honors.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <select
              value={periodFilter}
              onChange={(e) => setPeriodFilter(e.target.value)}
              aria-label="Select award period"
              className="px-4 py-2.5 text-xs font-medium rounded-xl bg-black/25 border border-white/25 text-white focus:outline-none cursor-pointer"
            >
              <option value="all" className="text-black">All Periods Combined</option>
              {data.periods.map((p) => (
                <option key={p.id} value={p.id} className="text-black">
                  {p.name} ({p.startDate} → {p.endDate})
                </option>
              ))}
            </select>
          </div>
        </div>

        {activePeriodObj && (
          <div className="relative z-10 mt-5 pt-4 border-t border-white/15 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-white/85">
            <span className="inline-flex items-center gap-1.5 font-medium">
              <Calendar className="w-3.5 h-3.5 text-[#F3D58D]" />
              Award Window: {activePeriodObj.startDate} to {activePeriodObj.endDate}
            </span>
            {topClub && (
              <span className="inline-flex items-center gap-1.5">
                <Crown className="w-3.5 h-3.5 text-[#F3D58D]" />
                Leading: <strong className="text-white">{topClub.club.name}</strong> (+{leadGap} pts ahead)
              </span>
            )}
          </div>
        )}
      </section>

      {/* KPI Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Total Students', value: data.students.length, page: 'students' as PageRoute },
          { label: 'Active Clubs', value: data.clubs.length, page: 'clubs' as PageRoute },
          { label: 'Programs Published', value: data.results.length, page: 'results' as PageRoute },
          { label: 'Highlights & Outreach', value: data.highlights.length + data.outreach.length, page: 'highlights' as PageRoute },
        ].map((card) => (
          <button
            key={card.label}
            onClick={() => onNavigate(card.page)}
            className="text-left bg-[var(--bg-surface)] border border-[var(--border-line)] hover:border-[var(--accent-border)] rounded-2xl p-5 transition-colors cursor-pointer"
          >
            <div className="text-xs font-medium text-[var(--ink-muted)] mb-2">{card.label}</div>
            <div className="font-display text-3xl sm:text-4xl font-semibold text-[var(--ink-main)] tabular-nums leading-none">
              {card.value}
            </div>
          </button>
        ))}
      </div>

      {/* Club Standings Chart + Best Club Award List */}
      <section className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-stretch">
        <div className="xl:col-span-7 bg-[var(--bg-surface)] border border-[var(--border-line)] rounded-2xl p-6 sm:p-7 flex flex-col">
          <div className="flex items-center justify-between gap-2 mb-6">
            <div>
              <h2 className="font-display text-2xl font-semibold text-[var(--ink-main)]">
                Best Club Standings Chart
              </h2>
              <p className="text-xs text-[var(--ink-muted)] mt-0.5">
                Which club is leading in the selected fixed award period.
              </p>
            </div>
          </div>

          <div className="w-full h-[320px] flex-1">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} layout="vertical" margin={{ top: 4, right: 24, left: 10, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridColor} horizontal={false} />
                <XAxis type="number" tick={{ fill: axisColor, fontSize: 12, fontFamily: 'IBM Plex Mono' }} axisLine={{ stroke: gridColor }} tickLine={false} />
                <YAxis type="category" dataKey="name" width={88} tick={{ fill: axisColor, fontSize: 11, fontWeight: 600 }} axisLine={false} tickLine={false} />
                <Tooltip
                  cursor={{ fill: isDark ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.03)' }}
                  contentStyle={{
                    backgroundColor: isDark ? '#141e1a' : '#FFFFFF',
                    borderColor: isDark ? '#263830' : '#DCE4DF',
                    borderRadius: '12px',
                    fontSize: '12px',
                  }}
                  formatter={(value) => [`${String(value ?? 0)} pts`, 'Award Points']}
                />
                <Bar dataKey="points" radius={[0, 8, 8, 0]} barSize={22}>
                  {chartData.map((entry, idx) => (
                    <Cell
                      key={entry.id}
                      fill={
                        idx === 0
                          ? 'var(--chart-1)'
                          : idx === 1
                          ? 'var(--chart-2)'
                          : idx === 2
                          ? 'var(--chart-3)'
                          : 'var(--chart-rest)'
                      }
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Full Best Club Award Ranking List */}
        <div className="xl:col-span-5 bg-[var(--bg-surface)] border border-[var(--border-line)] rounded-2xl p-6 flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display text-xl font-semibold text-[var(--ink-main)]">
              Club Award List
            </h2>
            <span className="text-[11px] font-mono text-[var(--ink-muted)]">5 / 8 pts rule</span>
          </div>
          <div className="divide-y divide-[var(--border-line)] max-h-[340px] overflow-y-auto pr-1">
            {standings.map((item, idx) => (
              <button
                key={item.club.id}
                onClick={() => onNavigate('clubs', item.club.id)}
                className="w-full flex items-center justify-between py-3 text-left hover:opacity-80 cursor-pointer"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className={`w-6 text-xs font-mono tabular-nums font-bold ${
                      idx === 0 ? 'text-[#B47B1D] dark:text-[#E0A947]' : 'text-[var(--ink-muted)]'
                    }`}
                  >
                    {String(idx + 1).padStart(2, '0')}
                  </span>
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-[var(--ink-main)] truncate">
                      {item.club.name}
                    </div>
                    <div className="text-xs text-[var(--ink-muted)]">
                      {item.programCount} programs · {item.posterCount} posters
                    </div>
                  </div>
                </div>
                <span className="font-mono text-sm font-semibold tabular-nums text-[var(--accent-bright)] shrink-0 ml-2">
                  {item.totalPoints} pts
                </span>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Top 3 Best Performers (NO club name, ONLY Event Count & Average Score!) */}
      <section className="bg-[var(--bg-surface)] border border-[var(--border-line)] rounded-2xl p-6 sm:p-7">
        <div className="flex items-center justify-between mb-5">
          <h2 className="font-display text-2xl font-semibold text-[var(--ink-main)]">
            Top 3 Best Performers
          </h2>
          <span className="text-xs text-[var(--ink-muted)]">Combined across all programs</span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {topPerformers.map((perf, idx) => (
            <button
              key={perf.studentName}
              onClick={() => onSelectPerson?.(perf.studentName)}
              className="text-left p-5 rounded-2xl bg-[var(--bg-subtle)] border border-[var(--border-line)] hover:border-[var(--accent-border)] transition-colors cursor-pointer"
            >
              <div className="flex items-center justify-between mb-3">
                <span className="font-mono text-xs font-semibold text-[#B47B1D] dark:text-[#E0A947]">
                  RANK 0{idx + 1}
                </span>
                <span className="font-mono text-sm font-bold tabular-nums text-[var(--accent-bright)]">
                  {perf.totalPoints} pts
                </span>
              </div>
              <div className="font-display text-xl font-semibold text-[var(--ink-main)] mb-1.5">
                {perf.studentName}
              </div>
              <div className="text-xs font-mono tabular-nums text-[var(--ink-muted)]">
                Events: {perf.eventCount} · Avg Score: {perf.averageScore}
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Bottom Split */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-2xl font-semibold text-[var(--ink-main)]">
              Latest Podium Results
            </h2>
            <button
              onClick={() => onNavigate('results')}
              className="inline-flex items-center gap-1 text-xs font-medium text-[var(--accent-bright)] hover:underline cursor-pointer"
            >
              <span>All Results</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {latestResults.map((res) => (
              <PodiumResultCard
                key={res.id}
                result={res}
                clubName={clubMap.get(res.clubId) || 'AL-Misbah Friends'}
                avatarByName={avatarByName}
                onOpenResult={onOpenResult ? () => onOpenResult(res.id) : () => onNavigate('results')}
                compact
              />
            ))}
          </div>
        </div>

        <div className="lg:col-span-5 space-y-6">
          <div className="bg-[var(--bg-surface)] border border-[var(--border-line)] rounded-2xl p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <Megaphone className="w-4 h-4 text-[var(--accent-bright)]" />
                <h2 className="font-display text-lg font-semibold text-[var(--ink-main)]">Announcements</h2>
              </div>
              <button onClick={() => onNavigate('announcements')} className="text-xs font-medium text-[var(--accent-bright)] hover:underline cursor-pointer">
                See All
              </button>
            </div>
            <div className="divide-y divide-[var(--border-line)]">
              {latestAnnouncements.map((ann) => (
                <div key={ann.id} className="py-3 first:pt-0 last:pb-0">
                  <div className="text-xs font-mono tabular-nums text-[var(--ink-muted)] mb-0.5">
                    {ann.date} · {clubMap.get(ann.clubId) || 'AL-MISBAH'}
                  </div>
                  <div className="text-sm font-medium text-[var(--ink-main)]">{ann.title}</div>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-[var(--bg-surface)] border border-[var(--border-line)] rounded-2xl p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <Trophy className="w-4 h-4 text-[#B47B1D] dark:text-[#E0A947]" />
                <h2 className="font-display text-lg font-semibold text-[var(--ink-main)]">Achievements</h2>
              </div>
              <button onClick={() => onNavigate('achievements')} className="text-xs font-medium text-[var(--accent-bright)] hover:underline cursor-pointer">
                See All
              </button>
            </div>
            <div className="divide-y divide-[var(--border-line)]">
              {latestAchievements.map((ach) => (
                <div key={ach.id} className="py-3 first:pt-0 last:pb-0">
                  <div className="text-sm font-medium text-[var(--ink-main)]">{ach.title}</div>
                  <div className="text-xs text-[var(--ink-muted)] mt-0.5">
                    {ach.awardType} · <span className="font-mono tabular-nums">{ach.date}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
