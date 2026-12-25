import { ArrowRight, Compass, Crown, Layers, Shield, Trophy, Users } from 'lucide-react';
import { BrandLogo } from '../components/BrandLogo';
import { MediaFrame } from '../components/MediaFrame';
import { CULTURAL_NIGHT_IMG, HERO_BACKDROP_IMG, TROPHY_STAGE_IMG } from '../data/seedData';
import { computeClubStandings, computeTopPerformers } from '../lib/scoring';
import { getPatternBackgroundCss, type WeeklyStyle } from '../lib/weeklyStyle';
import type { ClassDataState, PageRoute } from '../types';

interface HomePageProps {
  data: ClassDataState;
  weeklyStyle: WeeklyStyle;
  onNavigate: (page: PageRoute, clubId?: string) => void;
  onSelectPerson: (name: string, adNo?: string) => void;
}

export function HomePage({ data, weeklyStyle, onNavigate, onSelectPerson }: HomePageProps) {
  const activePeriod = data.periods.find((p) => p.kind === 'active') || data.periods[0];
  const standings = computeClubStandings(data.clubs, data.results, activePeriod?.id);
  const bestClub = standings[0];
  const topPerformers = computeTopPerformers(data.results, data.highlights, data.outreach).slice(0, 3);
  const mosaicItems = data.gallery.slice(0, 4);

  const statBoxes = [
    { label: 'Total Students', value: data.students.length, icon: Users, page: 'students' as PageRoute },
    { label: 'Core Committee', value: data.coreCommittee.length, icon: Shield, page: 'core' as PageRoute },
    { label: 'Sub Committee', value: data.subCommittee.length, icon: Layers, page: 'sub' as PageRoute },
    { label: 'Active Clubs', value: data.clubs.length, icon: Compass, page: 'clubs' as PageRoute },
  ];

  return (
    <div className="space-y-8 sm:space-y-10 lg:space-y-12 pb-6 sm:pb-10">
      {/* 1. HERO BOX: Full-width responsive backdrop for Mobile, Tablet & Widescreen PC */}
      <section className={`relative overflow-hidden ${weeklyStyle.radiusClass} min-h-[360px] sm:min-h-[460px] xl:min-h-[540px] flex items-center justify-center text-center px-5 py-12 sm:px-10 sm:py-20 lg:py-24 border border-[var(--border-line)]`}>
        <img
          src={data.siteConfig?.heroImageUrl || HERO_BACKDROP_IMG}
          alt="AL-Misbah Friends lantern-lit campus courtyard"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover scale-[1.01]"
        />
        <div
          className="absolute inset-0"
          style={{
            background: `linear-gradient(${weeklyStyle.gradientAngle}deg, rgba(6,16,12,0.84) 0%, var(--accent-deep) 52%, rgba(6,16,12,0.86) 100%)`,
            opacity: 0.82,
          }}
          aria-hidden="true"
        />
        {/* Subtle 500-style weekly geometric pattern overlay */}
        <div
          className="absolute inset-0 text-white/[0.05] pointer-events-none"
          style={{
            backgroundImage: getPatternBackgroundCss(weeklyStyle.patternType),
            backgroundSize: '28px 28px',
          }}
          aria-hidden="true"
        />

        {/* Ambient floating luminous orbs for lively movement */}
        <div
          className="absolute -top-16 -left-16 w-72 h-72 rounded-full bg-[#F3D58D]/20 blur-3xl animate-float-orb pointer-events-none"
          aria-hidden="true"
        />
        <div
          className="absolute -bottom-20 -right-12 w-80 h-80 rounded-full bg-emerald-300/15 blur-3xl animate-float-orb-reverse pointer-events-none"
          aria-hidden="true"
        />
        <div
          className="absolute top-1/4 right-[14%] w-2.5 h-2.5 rounded-full bg-[#FDE68A]/70 animate-float-bob pointer-events-none"
          aria-hidden="true"
        />
        <div
          className="absolute bottom-1/4 left-[16%] w-2 h-2 rounded-full bg-[#FDE68A]/60 animate-drift-x pointer-events-none"
          aria-hidden="true"
        />

        <div className="relative z-10 max-w-3xl mx-auto flex flex-col items-center animate-page-reveal">
          <p className="font-mono text-[10px] sm:text-xs uppercase tracking-[0.22em] sm:tracking-[0.28em] text-[#F3D58D] mb-3 sm:mb-4">
            {weeklyStyle.flourishSymbol} WELCOME TO {data.siteConfig?.homeTitle || 'AL-MISBAH FRIENDS'} {weeklyStyle.flourishSymbol}
          </p>

          <div className="mb-4 sm:mb-5 p-2.5 sm:p-3 rounded-2xl bg-black/30 backdrop-blur-sm border border-[#E0A947]/40 animate-float-bob shadow-lg">
            <BrandLogo size={68} inverted src={data.siteConfig?.logoUrl} />
          </div>

          <h1
            className="font-display font-semibold text-[#FBF7EF] tracking-tight leading-[1.06] text-balance mb-3 uppercase"
            style={{ fontSize: 'clamp(2rem, 5.2vw, 4.5rem)' }}
          >
            {data.siteConfig?.homeTitle || 'AL-MISBAH FRIENDS'}
          </h1>

          <p className="text-sm sm:text-base lg:text-lg font-medium tracking-wide text-[#EBD29A] mb-3 sm:mb-4">
            {data.siteConfig?.homeTagline || 'Illumination in Knowledge, Grace in Brotherhood'}
          </p>

          <p className="text-xs sm:text-sm lg:text-base leading-relaxed text-[#E3EBE6]/90 max-w-2xl">
            {data.siteConfig?.homeDescription ||
              'A vibrant fellowship of learners, writers, debaters, and quiet builders walking together across nine active wings, honoring every voice and achievement.'}
          </p>
        </div>
      </section>

      {/* 2. Separate Compact Stat Boxes */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5" aria-label="Class Overview Numbers">
        {statBoxes.map((stat) => {
          const Icon = stat.icon;
          return (
            <button
              key={stat.label}
              onClick={() => onNavigate(stat.page)}
              className="group text-left bg-[var(--bg-surface)] border border-[var(--border-line)] hover:border-[var(--accent-border)] rounded-2xl p-5 sm:p-6 transition-all duration-200 hover:-translate-y-0.5 cursor-pointer"
            >
              <div className="flex items-center justify-between mb-4">
                <Icon className="w-5 h-5 text-[var(--accent-bright)]" strokeWidth={1.75} />
                <ArrowRight className="w-4 h-4 text-[var(--ink-muted)] opacity-0 -translate-x-1 transition-all duration-200 group-hover:opacity-100 group-hover:translate-x-0" />
              </div>
              <div className="font-display text-3xl sm:text-4xl font-semibold text-[var(--ink-main)] tabular-nums leading-none mb-2">
                {stat.value}
              </div>
              <div className="text-xs sm:text-sm font-medium text-[var(--ink-muted)]">
                {stat.label}
              </div>
            </button>
          );
        })}
      </section>

      {/* 3. BEST CLUB AWARD + TOP 3 BEST PERFORMERS (NO club name, ONLY event count & average score!) */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Best Club Award Card */}
        {bestClub && (
          <div
            className={`lg:col-span-5 relative overflow-hidden ${weeklyStyle.radiusClass} text-white p-7 sm:p-9 flex flex-col justify-between border border-white/10`}
            style={{
              background: `linear-gradient(${weeklyStyle.gradientAngle}deg, var(--accent-deep) 0%, var(--accent-mid) 100%)`,
            }}
          >
            <div>
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#F3D58D] mb-3">
                <Crown className="w-4 h-4" />
                <span>Best Club Award</span>
              </div>
              {activePeriod && (
                <p className="text-xs font-mono tabular-nums text-white/75 mb-4">
                  {activePeriod.name} · {activePeriod.startDate} to {activePeriod.endDate}
                </p>
              )}
              <h2 className="font-display text-3xl sm:text-4xl font-semibold uppercase tracking-tight leading-tight mb-3">
                {bestClub.club.name}
              </h2>
              <p className="text-sm text-white/85 leading-relaxed">
                Leading this award period with <strong className="font-mono tabular-nums text-[#F3D58D]">{bestClub.totalPoints} points</strong> across <strong className="font-mono tabular-nums">{bestClub.programCount}</strong> published programs ({bestClub.posterCount} with poster).
              </p>
            </div>

            <div className="mt-7 flex items-center gap-3">
              <button
                onClick={() => onNavigate('clubs', bestClub.club.id)}
                className="px-4 py-2.5 text-xs font-semibold rounded-xl bg-[#E0A947] text-[#141A18] hover:bg-[#EBBC67] transition-colors cursor-pointer"
              >
                Open Club Page
              </button>
              <button
                onClick={() => onNavigate('dashboard')}
                className="px-4 py-2.5 text-xs font-medium rounded-xl bg-white/12 text-white hover:bg-white/20 transition-colors cursor-pointer"
              >
                Standings Chart
              </button>
            </div>
          </div>
        )}

        {/* Top 3 Best Performers — strictly Event Count & Average Score, NO Club Name */}
        <div className={`lg:col-span-7 bg-[var(--bg-surface)] border border-[var(--border-line)] ${weeklyStyle.radiusClass} p-7 sm:p-9 flex flex-col justify-between`}>
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 mb-6">
            <div>
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#B47B1D] dark:text-[#E0A947] mb-1.5">
                <Trophy className="w-4 h-4" />
                <span>Top 3 Best Performers</span>
              </div>
              <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[var(--ink-main)] tracking-tight">
                Combined Merit Honors
              </h2>
            </div>
            <button
              onClick={() => onNavigate('results')}
              className="text-xs font-medium text-[var(--accent-bright)] hover:underline cursor-pointer self-start sm:self-auto"
            >
              Search Results
            </button>
          </div>

          <div className="space-y-3.5">
            {topPerformers.map((perf, idx) => (
              <button
                key={perf.studentName}
                onClick={() => onSelectPerson(perf.studentName)}
                className="w-full text-left flex items-center justify-between gap-4 p-4 sm:p-5 rounded-2xl bg-[var(--bg-subtle)] border border-[var(--border-line)] hover:border-[var(--accent-border)] transition-all cursor-pointer"
              >
                <div className="flex items-center gap-4 min-w-0">
                  <span
                    className={`font-display text-2xl sm:text-3xl font-bold tabular-nums leading-none w-9 shrink-0 ${
                      idx === 0 ? 'text-[#B47B1D] dark:text-[#E0A947]' : 'text-[var(--ink-muted)]'
                    }`}
                  >
                    0{idx + 1}
                  </span>
                  <div className="min-w-0">
                    <div className="font-display text-lg sm:text-xl font-semibold text-[var(--ink-main)] truncate">
                      {perf.studentName}
                    </div>
                    <div className="text-xs font-mono tabular-nums text-[var(--ink-muted)] mt-0.5">
                      {perf.eventCount} Events · Avg Score {perf.averageScore}
                    </div>
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <div className="font-mono text-base sm:text-lg font-semibold tabular-nums text-[var(--accent-bright)]">
                    {perf.totalPoints}
                  </div>
                  <div className="text-[11px] text-[var(--ink-muted)]">total pts</div>
                </div>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* 4. Nine Wings Strip + Creative Editorial Chronicle */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className={`lg:col-span-7 bg-[var(--bg-surface)] border border-[var(--border-line)] ${weeklyStyle.radiusClass} p-7 sm:p-9 flex flex-col justify-between`}>
          <div>
            <p className="text-xs font-mono uppercase tracking-wider text-[var(--accent-bright)] mb-2">
              {weeklyStyle.label}
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[var(--ink-main)] tracking-tight leading-tight text-balance mb-4">
              Explore Our {data.clubs.length} Fellowship Wings
            </h2>
            <p className="text-sm text-[var(--ink-muted)] leading-relaxed mb-6">
              Click any wing below to view its leadership, programs conducted, and podium results.
            </p>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {standings.map((s, idx) => (
              <button
                key={s.club.id}
                onClick={() => onNavigate('clubs', s.club.id)}
                className="text-left rounded-xl bg-[var(--bg-subtle)] hover:border-[var(--accent-border)] border border-[var(--border-line)] p-3.5 transition-colors cursor-pointer"
              >
                <div className="flex items-center justify-between text-[11px] font-mono tabular-nums text-[var(--ink-muted)] mb-1">
                  <span>{String(idx + 1).padStart(2, '0')}</span>
                  <span className="text-[var(--accent-bright)] font-semibold">{s.totalPoints} pts</span>
                </div>
                <div className="font-display text-sm font-semibold text-[var(--ink-main)] truncate">
                  {s.club.name}
                </div>
              </button>
            ))}
          </div>
        </div>

        <div className={`lg:col-span-5 relative overflow-hidden ${weeklyStyle.radiusClass} border border-[var(--border-line)] min-h-[290px]`}>
          <MediaFrame
            src={data.siteConfig?.chronicleImageUrl || CULTURAL_NIGHT_IMG}
            alt="Evening lantern gathering in courtyard"
            className="w-full h-full min-h-[290px]"
            imgClassName="w-full h-full object-cover"
            fallbackTitle="AL-Misbah Friends Courtyard"
          />
          <div className="absolute inset-x-0 bottom-0 p-6 bg-gradient-to-t from-black/85 via-black/40 to-transparent text-white">
            <p className="font-display text-xl font-medium italic leading-snug mb-1">
              “A fellowship remembered for warmth as much as trophies.”
            </p>
            <p className="text-xs text-white/75">AL-Misbah Friends Chronicle</p>
          </div>
        </div>
      </section>

      {/* 5. Captured Moments Mosaic */}
      <section className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[var(--ink-main)] tracking-tight">
              Captured Moments
            </h2>
            <p className="text-sm text-[var(--ink-muted)] mt-1">
              Frames preserved from evenings, competitions, and shared milestones.
            </p>
          </div>
          <div className="flex items-center gap-5 text-sm font-medium">
            <button onClick={() => onNavigate('achievements')} className="text-[var(--accent-bright)] hover:underline cursor-pointer">
              Achievements
            </button>
            <button onClick={() => onNavigate('gallery')} className="text-[var(--ink-muted)] hover:text-[var(--ink-main)] hover:underline cursor-pointer">
              Gallery
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {(mosaicItems.length > 0 ? mosaicItems : [{ id: 'f1', title: 'Champions Trophy', caption: '', mediaType: 'photo' as const, mediaUrl: TROPHY_STAGE_IMG, date: '2026-12-20' }]).map((item, idx) => (
            <button
              key={item.id}
              onClick={() => onNavigate('gallery')}
              className={`group relative overflow-hidden rounded-2xl border border-[var(--border-line)] text-left cursor-pointer ${
                idx === 0 ? 'sm:col-span-2 lg:col-span-2 aspect-[16/10]' : 'aspect-[4/3] lg:aspect-auto'
              }`}
            >
              <MediaFrame
                src={item.mediaType === 'photo' ? item.mediaUrl : TROPHY_STAGE_IMG}
                alt={item.title}
                className="w-full h-full"
                imgClassName="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                fallbackTitle={item.title}
              />
              <div className="absolute inset-x-0 bottom-0 p-4 bg-gradient-to-t from-black/80 via-black/35 to-transparent text-white">
                <div className="text-xs font-mono tabular-nums text-white/75 mb-0.5">{item.date}</div>
                <div className="font-display text-base sm:text-lg font-medium leading-snug">{item.title}</div>
              </div>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
