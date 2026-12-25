import {
  ArrowLeft,
  ArrowRight,
  Award,
  Building2,
  Calendar,
  ChevronRight,
  Crown,
  Dumbbell,
  FileSpreadsheet,
  FileText,
  Home,
  Image as ImageIcon,
  LayoutDashboard,
  Lock,
  MapPin,
  Medal,
  Megaphone,
  Palette,
  Search,
  ShieldCheck,
  Sparkles,
  Trophy,
  Users,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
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
import { DetailView } from '../components/DetailView';
import { MediaFrame } from '../components/MediaFrame';
import { HousingPodiumCard } from '../components/PodiumResultCard';
import { isSafeMediaUrl } from '../lib/api';
import { downloadTableExcel, downloadTablePdf } from '../lib/exports';
import type {
  HousingEntry,
  HousingGalleryItem,
  HousingPortalData,
  HousingProgram,
  HousingResult,
  HousingStudent,
} from '../types';

export type HousingSubPage =
  | 'home'
  | 'dashboard'
  | 'teams'
  | 'programs'
  | 'announcements'
  | 'results'
  | 'students'
  | 'gallery'
  | 'search'
  | 'wall';

type WallFilter = 'all' | 'Sports' | 'Arts';
type ResultTab = 'overall' | 'Sports' | 'Arts';

interface HousingPageProps {
  entries: HousingEntry[];
  housingPortal: HousingPortalData;
  locked: boolean;
  lockMessage?: string;
  isDark?: boolean;
  isAdmin?: boolean;
  isHousingAdmin?: boolean;
  onOpenAdmin?: () => void;
  onOpenHousingBoard?: () => void;
  activeSubPage?: HousingSubPage;
  onChangeSubPage?: (page: HousingSubPage) => void;
  hideSubNav?: boolean;
}

const SUB_NAV: Array<{ id: HousingSubPage; label: string; icon: typeof Building2 }> = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'teams', label: 'Teams', icon: Building2 },
  { id: 'programs', label: 'Programs', icon: Calendar },
  { id: 'announcements', label: 'Announcements', icon: Megaphone },
  { id: 'results', label: 'Results', icon: Trophy },
  { id: 'students', label: 'Students', icon: Users },
  { id: 'gallery', label: 'Gallery', icon: ImageIcon },
  { id: 'search', label: 'Search', icon: Search },
  { id: 'wall', label: 'Wall', icon: Sparkles },
];

const SPORTS_KEYWORDS = [
  'sport',
  'badminton',
  'relay',
  'football',
  'cricket',
  'race',
  'sprint',
  'athletic',
  'run',
  'volley',
  'kabaddi',
  'chess',
  'carrom',
  'match',
  'cup',
  'jump',
  'throw',
  'tug',
  'tennis',
  'hockey',
  'game',
  'track',
  'field',
];

function getHousingResultCategory(
  result: HousingResult,
  programs: HousingProgram[]
): 'Sports' | 'Arts' {
  if (result.category === 'Sports' || result.category === 'Arts') {
    return result.category;
  }
  const matchedProg = programs.find(
    (p) => p.title.trim().toUpperCase() === result.programName.trim().toUpperCase()
  );
  const haystack = `${result.programName} ${matchedProg?.category || ''}`.toLowerCase();
  return SPORTS_KEYWORDS.some((kw) => haystack.includes(kw)) ? 'Sports' : 'Arts';
}

function initialsOf(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'HS';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

export function HousingPage({
  housingPortal,
  locked,
  lockMessage,
  isDark = false,
  isAdmin,
  isHousingAdmin,
  onOpenAdmin,
  onOpenHousingBoard,
  activeSubPage,
  onChangeSubPage,
  hideSubNav = false,
}: HousingPageProps) {
  const [internalSubPage, setInternalSubPage] = useState<HousingSubPage>('home');
  const subPage = activeSubPage ?? internalSubPage;
  const setSubPage = (next: HousingSubPage) => {
    setInternalSubPage(next);
    onChangeSubPage?.(next);
  };

  const [enteredTeamId, setEnteredTeamId] = useState<string | null>(null);
  const [studentQuery, setStudentQuery] = useState('');
  const [studentTeamFilter, setStudentTeamFilter] = useState('all');
  const [housingSearchQuery, setHousingSearchQuery] = useState('');
  const [wallFilter, setWallFilter] = useState<WallFilter>('all');
  const [resultTab, setResultTab] = useState<ResultTab>('overall');

  const [selectedProgram, setSelectedProgram] = useState<HousingProgram | null>(null);
  const [selectedAnnouncement, setSelectedAnnouncement] = useState<HousingProgram | null>(null);
  const [selectedResult, setSelectedResult] = useState<HousingResult | null>(null);
  const [selectedStudent, setSelectedStudent] = useState<HousingStudent | null>(null);
  const [selectedGalleryItem, setSelectedGalleryItem] = useState<HousingGalleryItem | null>(null);

  const clearDetails = () => {
    setSelectedProgram(null);
    setSelectedAnnouncement(null);
    setSelectedResult(null);
    setSelectedStudent(null);
    setSelectedGalleryItem(null);
  };

  useEffect(() => {
    if (activeSubPage) {
      clearDetails();
      if (activeSubPage !== 'teams') setEnteredTeamId(null);
    }
  }, [activeSubPage]);

  const portal = housingPortal;

  const teamMap = useMemo(() => new Map(portal.teams.map((t) => [t.id, t])), [portal.teams]);

  const avatarByName = useMemo(() => {
    const map = new Map<string, string>();
    for (const s of portal.students) {
      if (s.avatarUrl && s.avatarUrl.trim()) {
        map.set(s.name.trim().toUpperCase(), s.avatarUrl.trim());
      }
    }
    return map;
  }, [portal.students]);

  const categorizedResults = useMemo(
    () =>
      [...portal.results]
        .sort((a, b) => b.date.localeCompare(a.date))
        .map((r) => ({
          result: r,
          category: getHousingResultCategory(r, portal.programs),
        })),
    [portal.results, portal.programs]
  );

  const sortedResults = useMemo(
    () => categorizedResults.map((x) => x.result),
    [categorizedResults]
  );

  const sportsResults = useMemo(
    () => categorizedResults.filter((x) => x.category === 'Sports').map((x) => x.result),
    [categorizedResults]
  );

  const artsResults = useMemo(
    () => categorizedResults.filter((x) => x.category === 'Arts').map((x) => x.result),
    [categorizedResults]
  );

  const computeTeamStandings = (subset: HousingResult[]) => {
    const pointsMap = new Map<string, { points: number; wins: number; podiums: number }>();
    for (const t of portal.teams) {
      pointsMap.set(t.id, { points: 0, wins: 0, podiums: 0 });
    }
    for (const r of subset) {
      const add = (teamId: string | undefined, pts: number, isFirst: boolean) => {
        if (!teamId || !pointsMap.has(teamId)) return;
        const cur = pointsMap.get(teamId)!;
        cur.points += pts;
        cur.podiums += 1;
        if (isFirst) cur.wins += 1;
      };
      add(r.firstPlaceTeamId, r.pointsFirst || 50, true);
      add(r.secondPlaceTeamId, r.pointsSecond || 30, false);
      add(r.thirdPlaceTeamId, r.pointsThird || 15, false);
    }
    return portal.teams
      .map((team) => ({
        team,
        ...(pointsMap.get(team.id) || { points: 0, wins: 0, podiums: 0 }),
        memberCount: portal.students.filter((s) => s.teamId === team.id).length,
      }))
      .sort((a, b) => b.points - a.points || b.wins - a.wins);
  };

  const teamStandings = useMemo(
    () => computeTeamStandings(portal.results),
    [portal.teams, portal.results, portal.students]
  );

  const sportsStandings = useMemo(
    () => computeTeamStandings(sportsResults),
    [portal.teams, sportsResults, portal.students]
  );

  const artsStandings = useMemo(
    () => computeTeamStandings(artsResults),
    [portal.teams, artsResults, portal.students]
  );

  // Compute Individual Housing Toppers
  const toppers = useMemo(() => {
    const map = new Map<
      string,
      { name: string; chestNo: string; teamId: string; points: number; wins: number; podiums: number }
    >();
    const add = (
      name: string | undefined,
      chestNo: string | undefined,
      teamId: string | undefined,
      pts: number,
      isFirst: boolean
    ) => {
      if (!name || !name.trim() || name.trim() === '—') return;
      const key = name.trim().toUpperCase();
      const existing = map.get(key) || {
        name: key,
        chestNo: chestNo || '',
        teamId: teamId || '',
        points: 0,
        wins: 0,
        podiums: 0,
      };
      existing.points += pts;
      existing.podiums += 1;
      if (isFirst) existing.wins += 1;
      if (!existing.chestNo && chestNo) existing.chestNo = chestNo;
      if (!existing.teamId && teamId) existing.teamId = teamId;
      map.set(key, existing);
    };
    for (const r of portal.results) {
      add(r.firstPlaceName, r.firstPlaceChestNo, r.firstPlaceTeamId, r.pointsFirst || 50, true);
      add(r.secondPlaceName, r.secondPlaceChestNo, r.secondPlaceTeamId, r.pointsSecond || 30, false);
      add(r.thirdPlaceName, r.thirdPlaceChestNo, r.thirdPlaceTeamId, r.pointsThird || 15, false);
    }
    return Array.from(map.values()).sort((a, b) => b.points - a.points || b.wins - a.wins);
  }, [portal.results]);

  const housingAnnouncements = useMemo(
    () =>
      portal.programs
        .filter((p) => p.isAnnouncement !== false)
        .sort((a, b) => b.date.localeCompare(a.date)),
    [portal.programs]
  );

  const openResultDetail = (result: HousingResult) => {
    clearDetails();
    setSelectedResult(result);
    setSubPage('results');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openStudentByName = (name: string) => {
    const target = name.trim().toUpperCase();
    const match = portal.students.find((s) => s.name.trim().toUpperCase() === target);
    if (match) {
      clearDetails();
      setSelectedStudent(match);
      setSubPage('students');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const todayStr = new Date().toISOString().slice(0, 10);

  if (locked) {
    return (
      <div className="max-w-lg mx-auto py-16 pb-24">
        <div className="bg-[var(--bg-surface)] border border-[var(--border-line)] rounded-3xl p-8 sm:p-10 text-center space-y-5 shadow-sm">
          <div className="w-16 h-16 mx-auto rounded-2xl bg-[var(--accent-soft)] text-[var(--accent-bright)] flex items-center justify-center animate-float-bob">
            <Lock className="w-8 h-8" strokeWidth={1.8} />
          </div>
          <div className="space-y-2">
            <div className="text-[11px] font-mono uppercase tracking-widest text-[#B47B1D] dark:text-[#E0A947]">
              Restricted Portal
            </div>
            <h1 className="font-display text-3xl font-semibold text-[var(--ink-main)]">
              Housing Portal Locked
            </h1>
            <p className="text-sm text-[var(--ink-muted)] leading-relaxed">
              {lockMessage ||
                'The Housing sub-portal is locked by default and becomes accessible only after Admin approval.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            {onOpenAdmin && (
              <button
                type="button"
                onClick={onOpenAdmin}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white transition-colors cursor-pointer"
              >
                <ShieldCheck className="w-4 h-4" />
                <span>{isAdmin ? 'Open Admin to Unlock' : 'Admin Sign In to Unlock'}</span>
              </button>
            )}
            {isHousingAdmin && onOpenHousingBoard && (
              <button
                type="button"
                onClick={onOpenHousingBoard}
                className="px-4 py-2.5 text-sm font-medium rounded-xl border border-[var(--border-line)] text-[var(--ink-main)] cursor-pointer"
              >
                Open Housing Admin Board
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  const enteredTeam = enteredTeamId ? teamMap.get(enteredTeamId) || null : null;
  const enteredTeamMembers = enteredTeam
    ? portal.students.filter((s) => s.teamId === enteredTeam.id)
    : [];

  const filteredStudents = portal.students.filter((s) => {
    if (studentTeamFilter !== 'all' && s.teamId !== studentTeamFilter) return false;
    const q = studentQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      s.name.toLowerCase().includes(q) ||
      s.chestNo.toLowerCase().includes(q) ||
      (s.room || '').toLowerCase().includes(q)
    );
  });

  // Housing Search (Chest No., Student Name, or Program Name)
  const hsQ = housingSearchQuery.trim().toLowerCase();
  const matchedStudents = hsQ
    ? portal.students.filter(
        (s) => s.chestNo.toLowerCase().includes(hsQ) || s.name.toLowerCase().includes(hsQ)
      )
    : [];
  const matchedPrograms = hsQ
    ? portal.programs.filter(
        (p) =>
          p.title.toLowerCase().includes(hsQ) ||
          p.category.toLowerCase().includes(hsQ) ||
          p.venue.toLowerCase().includes(hsQ)
      )
    : [];
  const matchedResults = hsQ
    ? sortedResults.filter(
        (r) =>
          r.programName.toLowerCase().includes(hsQ) ||
          r.firstPlaceName.toLowerCase().includes(hsQ) ||
          r.secondPlaceName.toLowerCase().includes(hsQ) ||
          r.thirdPlaceName.toLowerCase().includes(hsQ) ||
          (r.firstPlaceChestNo || '').toLowerCase().includes(hsQ) ||
          (r.secondPlaceChestNo || '').toLowerCase().includes(hsQ) ||
          (r.thirdPlaceChestNo || '').toLowerCase().includes(hsQ)
      )
    : [];

  const buildProgramExport = () => ({
    title: 'Housing Programs Schedule',
    subtitle: `${portal.programs.length} housing program(s)`,
    filename: `AL_Misbah_Housing_Programs_${new Date().toISOString().slice(0, 10)}`,
    columns: ['#', 'Program', 'Category', 'Date', 'Venue', 'Details'],
    rows: portal.programs.map((p, idx) => [idx + 1, p.title, p.category, p.date, p.venue, p.description]),
  });

  const axisColor = isDark ? '#93a79e' : '#56665f';
  const gridColor = isDark ? '#1e2c27' : '#e2e8e4';
  const leadTeam = teamStandings[0];
  const heroBg = leadTeam?.team.photoUrl || portal.gallery[0]?.imageUrl || '';

  const renderLeaderboardList = (
    standings: ReturnType<typeof computeTeamStandings>,
    heading: string,
    subtitle: string,
    compact = false
  ) => {
    const maxPts = Math.max(1, ...standings.map((s) => s.points));
    const rankStyles = [
      {
        badge: 'bg-gradient-to-br from-[#FEF3C7] via-[#F59E0B] to-[#B45309] text-[#3B1F02] border-[#FDE68A]',
        bar: 'from-[#FDE68A] via-[#F59E0B] to-[#B45309]',
        card: 'border-[#D4AF37]/60 bg-gradient-to-r from-[#FEF3C7]/15 via-[var(--bg-canvas)] to-[var(--bg-canvas)]',
        icon: Crown,
      },
      {
        badge: 'bg-gradient-to-br from-[#F8FAFC] via-[#CBD5E1] to-[#64748B] text-[#0F172A] border-[#E2E8F0]',
        bar: 'from-[#E2E8F0] via-[#94A3B8] to-[#64748B]',
        card: 'border-slate-300/60 dark:border-slate-600/60 bg-[var(--bg-canvas)]',
        icon: Medal,
      },
      {
        badge: 'bg-gradient-to-br from-[#FFEDD5] via-[#CD7F32] to-[#7C2D12] text-[#2C1404] border-[#FDBA74]',
        bar: 'from-[#FDBA74] via-[#CD7F32] to-[#9A3412]',
        card: 'border-amber-700/40 bg-[var(--bg-canvas)]',
        icon: Award,
      },
    ];

    return (
      <div className="rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-line)] p-5 sm:p-6 flex flex-col">
        <div className="flex items-start justify-between gap-3 mb-5">
          <div>
            <div className="text-[11px] font-mono uppercase tracking-widest text-[var(--accent-bright)]">
              {subtitle}
            </div>
            <h2 className="font-display text-2xl font-bold text-[var(--ink-main)] mt-0.5">
              {heading}
            </h2>
          </div>
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[var(--accent-soft)] text-[var(--accent-bright)] text-[10px] font-bold uppercase tracking-wider shrink-0">
            <Trophy className="w-3 h-3" />
            1 · 2 · 3
          </span>
        </div>

        {standings.length === 0 ? (
          <div className="p-8 text-center text-sm text-[var(--ink-muted)] rounded-2xl bg-[var(--bg-canvas)] border border-[var(--border-line)]">
            No teams configured yet.
          </div>
        ) : (
          <div className={compact ? 'space-y-3' : 'grid grid-cols-1 md:grid-cols-3 gap-4'}>
            {standings.slice(0, 3).map((item, idx) => {
              const style = rankStyles[idx] || rankStyles[2];
              const RIcon = style.icon;
              const pct = item.points > 0 ? Math.max(8, Math.round((item.points / maxPts) * 100)) : 4;
              return (
                <button
                  key={item.team.id}
                  type="button"
                  onClick={() => {
                    clearDetails();
                    setEnteredTeamId(item.team.id);
                    setSubPage('teams');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className={`text-left rounded-2xl border p-4 transition-all hover:-translate-y-0.5 hover:shadow-md cursor-pointer ${style.card}`}
                >
                  <div className="flex items-center gap-3.5">
                    <div
                      className={`w-11 h-11 rounded-xl border flex flex-col items-center justify-center shrink-0 shadow-xs ${style.badge}`}
                    >
                      <RIcon className="w-4 h-4" />
                      <span className="font-mono text-[9px] font-extrabold leading-none mt-0.5">
                        #{idx + 1}
                      </span>
                    </div>

                    <div className="w-11 h-11 rounded-xl overflow-hidden bg-[var(--bg-subtle)] border border-[var(--border-line)] shrink-0">
                      <MediaFrame
                        src={item.team.photoUrl}
                        alt={item.team.name}
                        className="w-full h-full"
                        fallbackTitle={item.team.name}
                      />
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="font-display text-lg font-bold text-[var(--ink-main)] truncate leading-tight">
                        {item.team.name}
                      </div>
                      <div className="text-[11px] text-[var(--ink-muted)] mt-0.5">
                        {item.wins} gold{item.wins === 1 ? '' : 's'} · {item.podiums} podium{item.podiums === 1 ? '' : 's'}
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <div className="font-display text-2xl sm:text-3xl font-bold text-[var(--accent-bright)] tabular-nums leading-none">
                        {item.points}
                      </div>
                      <div className="font-mono text-[10px] uppercase tracking-wider text-[var(--ink-muted)] mt-0.5">
                        pts
                      </div>
                    </div>
                  </div>

                  <div className="mt-3.5 h-2 rounded-full bg-[var(--bg-subtle)] overflow-hidden">
                    <div
                      className={`h-full rounded-full bg-gradient-to-r transition-all duration-700 ${style.bar}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>
    );
  };

  const wallResults =
    wallFilter === 'Sports'
      ? sportsResults
      : wallFilter === 'Arts'
      ? artsResults
      : sortedResults;

  const activeResultTabList =
    resultTab === 'Sports'
      ? sportsResults
      : resultTab === 'Arts'
      ? artsResults
      : sortedResults;

  const activeResultStandings =
    resultTab === 'Sports'
      ? sportsStandings
      : resultTab === 'Arts'
      ? artsStandings
      : teamStandings;

  const activeResultHeading =
    resultTab === 'Sports'
      ? 'Sports Team Leaderboard'
      : resultTab === 'Arts'
      ? 'Arts Team Leaderboard'
      : 'Overall Team Leaderboard';

  return (
    <div className="space-y-6 pb-14">
      {/* Compact sub-nav strip ONLY when rendered inline without left sidebar (e.g. Admin preview) */}
      {!hideSubNav && (
        <nav
          className="flex gap-1.5 overflow-x-auto pb-1"
          aria-label="Housing sub-portal navigation"
        >
          {SUB_NAV.map((item) => {
            const Icon = item.icon;
            const active = subPage === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  clearDetails();
                  setSubPage(item.id);
                  if (item.id !== 'teams') setEnteredTeamId(null);
                }}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors border ${
                  active
                    ? 'bg-[var(--accent)] border-[var(--accent)] text-white font-semibold shadow-sm'
                    : 'bg-[var(--bg-surface)] border-[var(--border-line)] text-[var(--ink-muted)] hover:text-[var(--ink-main)]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>
      )}

      {/* 1. HOUSING HOME — Independent Housing landing page */}
      {subPage === 'home' && (
        <div className="space-y-8">
          {/* Housing Hero */}
          <section className="relative rounded-3xl overflow-hidden min-h-[340px] sm:min-h-[420px] xl:min-h-[460px] flex items-end bg-[var(--accent-deep)] border border-[var(--border-line)] shadow-lg">
            {isSafeMediaUrl(heroBg) ? (
              <img
                src={heroBg}
                alt="Housing Championship"
                referrerPolicy="no-referrer"
                className="absolute inset-0 w-full h-full object-cover"
              />
            ) : (
              <div className="absolute inset-0 bg-gradient-to-br from-[var(--accent-deep)] via-[var(--accent-mid)] to-[#1C160C]" />
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/45 to-black/20" />

            <div className="relative z-10 w-full p-6 sm:p-10 lg:p-12 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
              <div className="space-y-3 max-w-3xl">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 backdrop-blur-md border border-white/20 text-[#F3D58D] text-[11px] font-mono uppercase tracking-widest">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                  <span>Housing Championship Live</span>
                </div>
                <h1 className="font-display text-4xl sm:text-5xl xl:text-6xl font-bold text-white tracking-tight leading-[1.05]">
                  AL-Misbah Housing Portal
                </h1>
                <p className="text-sm sm:text-base text-white/85 max-w-2xl leading-relaxed">
                  Three spirited houses competing across Sports, Arts, quizzes, and evening fellowships — track live standings, toppers, schedules, and every full program result.
                </p>
                <div className="flex flex-wrap gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setSubPage('wall')}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#F3D58D] hover:bg-[#f6df9e] text-[#1C160C] text-sm font-semibold transition-colors cursor-pointer"
                  >
                    <Sparkles className="w-4 h-4" />
                    <span>Open Live Wall</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setSubPage('results')}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 backdrop-blur-sm border border-white/25 text-white text-sm font-semibold transition-colors cursor-pointer"
                  >
                    <Trophy className="w-4 h-4" />
                    <span>Explore Results</span>
                  </button>
                  {isHousingAdmin && onOpenHousingBoard && (
                    <button
                      type="button"
                      onClick={onOpenHousingBoard}
                      className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-black/45 hover:bg-black/65 border border-white/20 text-white text-sm font-medium transition-colors cursor-pointer"
                    >
                      <span>Housing Admin Board</span>
                    </button>
                  )}
                </div>
              </div>

              {leadTeam && (
                <div className="bg-black/55 backdrop-blur-md border border-[#F3D58D]/40 rounded-2xl p-4 sm:p-5 min-w-[230px] text-white shrink-0">
                  <div className="flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-widest text-[#F3D58D]">
                    <Crown className="w-3.5 h-3.5" />
                    <span>Leading House</span>
                  </div>
                  <div className="font-display text-2xl font-bold mt-1">{leadTeam.team.name}</div>
                  <div className="flex items-baseline gap-2 mt-1">
                    <span className="font-display text-3xl font-bold text-[#F3D58D] tabular-nums">
                      {leadTeam.points}
                    </span>
                    <span className="text-xs text-white/75">pts · {leadTeam.wins} gold{leadTeam.wins === 1 ? '' : 's'}</span>
                  </div>
                </div>
              )}
            </div>
          </section>

          {/* KPI Strip */}
          <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { label: 'Competing Houses', value: portal.teams.length, icon: Building2, page: 'teams' as HousingSubPage },
              { label: 'Residents', value: portal.students.length, icon: Users, page: 'students' as HousingSubPage },
              { label: 'Programs', value: portal.programs.length, icon: Calendar, page: 'programs' as HousingSubPage },
              { label: 'Published Results', value: portal.results.length, icon: Trophy, page: 'results' as HousingSubPage },
            ].map((stat) => {
              const Icon = stat.icon;
              return (
                <button
                  key={stat.label}
                  type="button"
                  onClick={() => setSubPage(stat.page)}
                  className="text-left p-5 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-line)] hover:border-[var(--accent-border)] transition-all hover:-translate-y-0.5 cursor-pointer"
                >
                  <Icon className="w-5 h-5 text-[var(--accent-bright)] mb-3" strokeWidth={1.8} />
                  <div className="font-display text-3xl font-bold text-[var(--ink-main)] tabular-nums">
                    {stat.value}
                  </div>
                  <div className="text-xs text-[var(--ink-muted)] mt-1">{stat.label}</div>
                </button>
              );
            })}
          </section>

          {/* Overall Standings Snapshot */}
          {renderLeaderboardList(teamStandings, 'Current House Standings', 'Overall Ranking')}

          {/* Quick Links + Upcoming Notices */}
          <section className="grid grid-cols-1 xl:grid-cols-12 gap-6">
            <div className="xl:col-span-7 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-2xl font-semibold text-[var(--ink-main)]">
                  Explore Housing
                </h2>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {(
                  [
                    { id: 'teams', label: 'Teams', desc: '3 Houses & rosters', icon: Building2 },
                    { id: 'programs', label: 'Programs', desc: 'Events schedule', icon: Calendar },
                    { id: 'announcements', label: 'Notices', desc: 'Latest updates', icon: Megaphone },
                    { id: 'results', label: 'Results', desc: 'Overall, Sports & Arts', icon: Trophy },
                    { id: 'students', label: 'Students', desc: 'Chest numbers', icon: Users },
                    { id: 'gallery', label: 'Gallery', desc: 'Captured moments', icon: ImageIcon },
                    { id: 'search', label: 'Search', desc: 'Find by chest no.', icon: Search },
                    { id: 'wall', label: 'Live Wall', desc: 'Board & toppers', icon: Sparkles },
                  ] as Array<{ id: HousingSubPage; label: string; desc: string; icon: typeof Home }>
                ).map((tile) => {
                  const Icon = tile.icon;
                  return (
                    <button
                      key={tile.id}
                      type="button"
                      onClick={() => setSubPage(tile.id)}
                      className="text-left p-4 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-line)] hover:border-[var(--accent-border)] transition-all hover:-translate-y-0.5 cursor-pointer group"
                    >
                      <Icon className="w-5 h-5 text-[var(--accent-bright)] mb-2.5 group-hover:scale-110 transition-transform" />
                      <div className="font-display text-base font-semibold text-[var(--ink-main)]">
                        {tile.label}
                      </div>
                      <div className="text-[11px] text-[var(--ink-muted)] mt-0.5">{tile.desc}</div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="xl:col-span-5 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-line)] p-6 flex flex-col">
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-display text-xl font-semibold text-[var(--ink-main)]">
                  Latest Announcements
                </h2>
                <button
                  type="button"
                  onClick={() => setSubPage('announcements')}
                  className="inline-flex items-center gap-1 text-xs font-medium text-[var(--accent-bright)] hover:underline cursor-pointer"
                >
                  <span>View All</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
              {housingAnnouncements.length === 0 ? (
                <p className="text-sm text-[var(--ink-muted)]">No housing announcements yet.</p>
              ) : (
                <div className="divide-y divide-[var(--border-line)]">
                  {housingAnnouncements.slice(0, 4).map((ann) => (
                    <button
                      key={ann.id}
                      type="button"
                      onClick={() => {
                        clearDetails();
                        setSelectedAnnouncement(ann);
                        setSubPage('announcements');
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      className="w-full text-left py-3 first:pt-0 last:pb-0 hover:text-[var(--accent-bright)] transition-colors cursor-pointer"
                    >
                      <div className="text-[11px] font-mono text-[var(--ink-muted)]">
                        {ann.date} · {ann.category}
                      </div>
                      <div className="font-semibold text-sm text-[var(--ink-main)] mt-0.5">
                        {ann.title}
                      </div>
                      <div className="text-xs text-[var(--ink-muted)] truncate mt-0.5">
                        {ann.venue}
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </section>
        </div>
      )}

      {/* 2. DASHBOARD */}
      {subPage === 'dashboard' && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { label: 'Teams', value: portal.teams.length, page: 'teams' as HousingSubPage },
              { label: 'Housing Students', value: portal.students.length, page: 'students' as HousingSubPage },
              { label: 'Programs', value: portal.programs.length, page: 'programs' as HousingSubPage },
              { label: 'Results Published', value: portal.results.length, page: 'results' as HousingSubPage },
            ].map((card) => (
              <button
                key={card.label}
                type="button"
                onClick={() => setSubPage(card.page)}
                className="text-left p-5 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-line)] hover:border-[var(--accent-border)] cursor-pointer"
              >
                <div className="text-xs text-[var(--ink-muted)] mb-1.5">{card.label}</div>
                <div className="font-display text-3xl font-semibold text-[var(--ink-main)] tabular-nums">{card.value}</div>
              </button>
            ))}
          </div>

          <div className="bg-[var(--bg-surface)] border border-[var(--border-line)] rounded-2xl p-6">
            <h2 className="font-display text-2xl font-semibold text-[var(--ink-main)] mb-4">
              Team Points Comparison
            </h2>
            <div className="w-full h-[260px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={teamStandings.map((s) => ({ name: s.team.name, points: s.points, id: s.team.id, color: s.team.accentColor }))}>
                  <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                  <XAxis dataKey="name" tick={{ fill: axisColor, fontSize: 12, fontWeight: 600 }} axisLine={{ stroke: gridColor }} tickLine={false} />
                  <YAxis tick={{ fill: axisColor, fontSize: 12, fontFamily: 'IBM Plex Mono' }} axisLine={false} tickLine={false} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: isDark ? '#141e1a' : '#FFFFFF',
                      borderColor: isDark ? '#263830' : '#DCE4DF',
                      borderRadius: '12px',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="points" radius={[10, 10, 0, 0]} barSize={56}>
                    {teamStandings.map((entry, idx) => (
                      <Cell key={entry.team.id} fill={idx === 0 ? 'var(--chart-1)' : idx === 1 ? 'var(--chart-2)' : 'var(--chart-3)'} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div>
            <h2 className="font-display text-2xl font-semibold text-[var(--ink-main)] mb-4">
              Latest Podium Results
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
              {sortedResults.slice(0, 4).map((r) => (
                <HousingPodiumCard
                  key={r.id}
                  result={r}
                  subtitle={getHousingResultCategory(r, portal.programs)}
                  avatarByName={avatarByName}
                  onOpenResult={() => openResultDetail(r)}
                  compact
                />
              ))}
            </div>
          </div>
        </div>
      )}

      {/* 3. TEAMS — Top view shows ONLY Team Name & Photo; clicking enters team member list */}
      {subPage === 'teams' && (
        <div className="space-y-6">
          {!enteredTeam ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {portal.teams.map((team) => (
                <button
                  key={team.id}
                  type="button"
                  onClick={() => setEnteredTeamId(team.id)}
                  className="group relative aspect-[4/3] rounded-3xl overflow-hidden bg-[var(--bg-subtle)] border border-[var(--border-line)] hover:border-[#D4AF37]/70 shadow-md transition-all duration-300 hover:-translate-y-1 cursor-pointer text-left"
                >
                  <MediaFrame
                    src={team.photoUrl}
                    alt={team.name}
                    className="w-full h-full"
                    imgClassName="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                    fallbackTitle={team.name}
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-transparent" />
                  <div className="absolute inset-x-0 bottom-0 p-6">
                    <h2 className="font-display text-2xl sm:text-3xl font-bold text-white tracking-wide uppercase drop-shadow-sm">
                      {team.name}
                    </h2>
                  </div>
                </button>
              ))}
            </div>
          ) : (
            <div className="space-y-6">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setEnteredTeamId(null)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-xl bg-[var(--bg-surface)] border border-[var(--border-line)] text-[var(--ink-main)] cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>All 3 Teams</span>
                </button>
                <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[var(--ink-main)]">
                  {enteredTeam.name} Members ({enteredTeamMembers.length})
                </h2>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
                {enteredTeamMembers.map((stu) => (
                  <button
                    key={stu.id}
                    type="button"
                    onClick={() => {
                      clearDetails();
                      setSelectedStudent(stu);
                      setSubPage('students');
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className="group text-left rounded-2xl overflow-hidden bg-[var(--bg-surface)] border border-[var(--border-line)] hover:border-[var(--accent-border)] transition-all hover:-translate-y-0.5 flex flex-col cursor-pointer"
                  >
                    <div className="relative h-48 w-full bg-[var(--bg-subtle)] overflow-hidden">
                      <MediaFrame src={stu.avatarUrl} alt={stu.name} className="w-full h-full" imgClassName="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105" fallbackTitle={stu.name} />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent" />
                      <div className="absolute bottom-3 left-3 right-3 text-white">
                        <div className="font-mono text-[11px] font-bold text-[#F3D58D]">{stu.chestNo}</div>
                        <div className="font-display text-lg font-semibold leading-tight truncate">{stu.name}</div>
                      </div>
                    </div>
                    <div className="p-4 text-xs text-[var(--ink-muted)] space-y-1">
                      {stu.room && <div>Room: <span className="text-[var(--ink-main)] font-medium">{stu.room}</span></div>}
                      {stu.skills && <div>Skills: <span className="text-[var(--ink-main)]">{stu.skills}</span></div>}
                      {stu.bio && <p className="pt-1 leading-relaxed line-clamp-2">{stu.bio}</p>}
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* 4. PROGRAMS */}
      {subPage === 'programs' && (
        selectedProgram ? (
          <DetailView
            backLabel="Back to Housing Programs"
            onBack={() => setSelectedProgram(null)}
            badge={selectedProgram.date > todayStr ? 'Upcoming' : selectedProgram.date === todayStr ? 'Ongoing' : 'Completed'}
            title={selectedProgram.title}
            subtitle={selectedProgram.category}
            imageUrl={selectedProgram.imageUrl}
            description={selectedProgram.description}
            meta={[
              { label: 'Date', value: selectedProgram.date },
              { label: 'Category', value: selectedProgram.category },
              { label: 'Venue', value: selectedProgram.venue || 'Hostel Campus' },
            ]}
            moreHeading="Other Housing Programs"
            moreItems={portal.programs
              .filter((p) => p.id !== selectedProgram.id)
              .map((p) => ({
                id: p.id,
                title: p.title,
                subtitle: p.description,
                badge: p.category,
                imageUrl: p.imageUrl,
                meta: p.date,
                onSelect: () => setSelectedProgram(p),
              }))}
            emptyMoreText="No other housing programs yet."
          />
        ) : (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-display text-2xl font-semibold text-[var(--ink-main)]">
                Housing Programs ({portal.programs.length})
              </h2>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => downloadTablePdf(buildProgramExport())}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-xl border border-[var(--border-line)] bg-[var(--bg-surface)] cursor-pointer"
                >
                  <FileText className="w-3.5 h-3.5 text-[#B47B1D] dark:text-[#E0A947]" />
                  <span>PDF</span>
                </button>
                <button
                  type="button"
                  onClick={() => downloadTableExcel(buildProgramExport())}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-xl bg-[var(--accent)] text-white cursor-pointer"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5" />
                  <span>Excel</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
              {portal.programs.map((p) => {
                const status = p.date > todayStr ? 'Upcoming' : p.date === todayStr ? 'Ongoing' : 'Completed';
                return (
                  <article
                    key={p.id}
                    role="button"
                    tabIndex={0}
                    onClick={() => {
                      setSelectedProgram(p);
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setSelectedProgram(p);
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }
                    }}
                    className="group rounded-2xl overflow-hidden bg-[var(--bg-surface)] border border-[var(--border-line)] hover:border-[var(--accent-border)] transition-all hover:-translate-y-0.5 flex flex-col cursor-pointer"
                  >
                    <div className="relative aspect-[16/10] bg-[var(--bg-subtle)] overflow-hidden">
                      <MediaFrame src={p.imageUrl} alt={p.title} className="w-full h-full" imgClassName="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105" fallbackTitle={p.title} />
                      <span className="absolute top-3 left-3 px-2.5 py-1 rounded-lg bg-[var(--accent)] text-white text-[10px] font-semibold uppercase">
                        {status}
                      </span>
                      <span className="absolute top-3 right-3 px-2.5 py-1 rounded-lg bg-black/70 text-white text-[10px] font-mono">
                        {p.date}
                      </span>
                    </div>
                    <div className="p-5 flex-1 flex flex-col justify-between space-y-2">
                      <div>
                        <div className="text-[11px] font-semibold text-[var(--accent-bright)] mb-1">{p.category}</div>
                        <h3 className="font-display text-lg font-semibold text-[var(--ink-main)] mb-1.5 group-hover:text-[var(--accent-bright)] transition-colors">{p.title}</h3>
                        <p className="text-xs text-[var(--ink-muted)] leading-relaxed line-clamp-3">{p.description}</p>
                      </div>
                      <div className="pt-3 border-t border-[var(--border-line)] text-xs text-[var(--ink-muted)] inline-flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-[var(--accent-bright)]" />
                        <span>{p.venue}</span>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        )
      )}

      {/* 5. ANNOUNCEMENTS */}
      {subPage === 'announcements' && (
        selectedAnnouncement ? (
          <DetailView
            backLabel="Back to Housing Announcements"
            onBack={() => setSelectedAnnouncement(null)}
            badge={selectedAnnouncement.category || 'Announcement'}
            title={selectedAnnouncement.title}
            subtitle={`Housing Notice · ${selectedAnnouncement.date}`}
            imageUrl={selectedAnnouncement.imageUrl}
            description={selectedAnnouncement.description}
            meta={[
              { label: 'Date', value: selectedAnnouncement.date },
              { label: 'Category', value: selectedAnnouncement.category },
              { label: 'Venue', value: selectedAnnouncement.venue || 'Hostel Campus' },
            ]}
            moreHeading="Other Housing Announcements"
            moreItems={housingAnnouncements
              .filter((a) => a.id !== selectedAnnouncement.id)
              .map((a) => ({
                id: a.id,
                title: a.title,
                subtitle: a.description,
                badge: a.category,
                imageUrl: a.imageUrl,
                meta: a.date,
                onSelect: () => setSelectedAnnouncement(a),
              }))}
            emptyMoreText="No other housing announcements yet."
          />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
            {housingAnnouncements.length === 0 ? (
              <div className="col-span-full p-10 text-center text-sm text-[var(--ink-muted)] bg-[var(--bg-surface)] border border-[var(--border-line)] rounded-2xl">
                No housing announcements yet.
              </div>
            ) : (
              housingAnnouncements.map((ann) => (
                <article
                  key={ann.id}
                  role="button"
                  tabIndex={0}
                  onClick={() => {
                    setSelectedAnnouncement(ann);
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setSelectedAnnouncement(ann);
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }
                  }}
                  className="group rounded-2xl overflow-hidden bg-[var(--bg-surface)] border border-[var(--border-line)] hover:border-[var(--accent-border)] transition-all hover:-translate-y-0.5 flex flex-col cursor-pointer"
                >
                  <div className="relative aspect-[16/10] bg-[var(--bg-subtle)] overflow-hidden">
                    <MediaFrame src={ann.imageUrl} alt={ann.title} className="w-full h-full" imgClassName="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105" fallbackTitle={ann.title} />
                    <span className="absolute top-3 right-3 px-2.5 py-1 rounded-lg bg-black/70 text-white text-[10px] font-mono">
                      {ann.date}
                    </span>
                  </div>
                  <div className="p-5 space-y-2">
                    <div className="text-[11px] font-semibold text-[#B47B1D] dark:text-[#E0A947] uppercase">{ann.category}</div>
                    <h3 className="font-display text-lg font-semibold text-[var(--ink-main)] group-hover:text-[var(--accent-bright)] transition-colors">{ann.title}</h3>
                    <p className="text-xs text-[var(--ink-muted)] leading-relaxed line-clamp-3">{ann.description}</p>
                    <div className="text-xs text-[var(--ink-muted)] pt-2 border-t border-[var(--border-line)]">Venue: {ann.venue}</div>
                  </div>
                </article>
              ))
            )}
          </div>
        )
      )}

      {/* 6. RESULTS — Overall / Sports / Arts tabs, each showing Team Leaderboard FIRST then Program Results */}
      {subPage === 'results' && (
        selectedResult ? (
          (() => {
            const resCategory = getHousingResultCategory(selectedResult, portal.programs);
            const podiumRows = [
              {
                place: '1st Place · Gold',
                name: selectedResult.firstPlaceName,
                chestNo: selectedResult.firstPlaceChestNo,
                teamId: selectedResult.firstPlaceTeamId,
                pts: selectedResult.pointsFirst || 50,
              },
              {
                place: '2nd Place · Silver',
                name: selectedResult.secondPlaceName,
                chestNo: selectedResult.secondPlaceChestNo,
                teamId: selectedResult.secondPlaceTeamId,
                pts: selectedResult.pointsSecond || 30,
              },
              {
                place: '3rd Place · Bronze',
                name: selectedResult.thirdPlaceName,
                chestNo: selectedResult.thirdPlaceChestNo,
                teamId: selectedResult.thirdPlaceTeamId,
                pts: selectedResult.pointsThird || 15,
              },
            ].filter((row) => row.name && row.name.trim() && row.name.trim() !== '—');

            return (
              <DetailView
                backLabel="Back to Housing Results"
                onBack={() => setSelectedResult(null)}
                badge={`Housing · ${resCategory}`}
                title={selectedResult.programName}
                subtitle={`Published ${selectedResult.date}`}
                hideHeroImage
                meta={[
                  { label: 'Category', value: resCategory },
                  { label: 'Date', value: selectedResult.date },
                  {
                    label: '1st Place',
                    value: `${selectedResult.firstPlaceName || '—'} (+${selectedResult.pointsFirst || 50} pts)`,
                  },
                  {
                    label: '2nd Place',
                    value: `${selectedResult.secondPlaceName || '—'} (+${selectedResult.pointsSecond || 30} pts)`,
                  },
                  {
                    label: '3rd Place',
                    value: `${selectedResult.thirdPlaceName || '—'} (+${selectedResult.pointsThird || 15} pts)`,
                  },
                ]}
                moreHeading="Other Housing Results"
                moreItems={sortedResults
                  .filter((r) => r.id !== selectedResult.id)
                  .map((r) => ({
                    id: r.id,
                    title: r.programName,
                    subtitle: `1st: ${r.firstPlaceName || '—'} · 2nd: ${r.secondPlaceName || '—'} · 3rd: ${r.thirdPlaceName || '—'}`,
                    badge: getHousingResultCategory(r, portal.programs),
                    imageUrl: r.posterUrl,
                    meta: r.date,
                    onSelect: () => setSelectedResult(r),
                  }))}
                emptyMoreText="No other housing results published yet."
              >
                <div className="space-y-6">
                  <div className="max-w-2xl">
                    <HousingPodiumCard
                      result={selectedResult}
                      subtitle={`Housing · ${resCategory}`}
                      avatarByName={avatarByName}
                      onSelectWinner={openStudentByName}
                    />
                  </div>

                  <div className="space-y-3">
                    <h3 className="font-display text-xl font-semibold text-[var(--ink-main)]">
                      Complete Podium Breakdown
                    </h3>
                    <div className="overflow-x-auto rounded-2xl border border-[var(--border-line)]">
                      <table className="w-full text-left text-sm">
                        <thead className="bg-[var(--bg-canvas)] text-[11px] uppercase tracking-wider text-[var(--ink-muted)]">
                          <tr>
                            <th className="px-4 py-3 font-semibold">Position</th>
                            <th className="px-4 py-3 font-semibold">Student</th>
                            <th className="px-4 py-3 font-semibold">Chest No.</th>
                            <th className="px-4 py-3 font-semibold">House Team</th>
                            <th className="px-4 py-3 font-semibold text-right">Points</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[var(--border-line)]">
                          {podiumRows.map((row) => (
                            <tr key={row.place} className="hover:bg-[var(--bg-subtle)]/50">
                              <td className="px-4 py-3 font-semibold text-[#B47B1D] dark:text-[#E0A947] whitespace-nowrap">
                                {row.place}
                              </td>
                              <td className="px-4 py-3">
                                <button
                                  type="button"
                                  onClick={() => openStudentByName(row.name)}
                                  className="font-semibold text-[var(--ink-main)] hover:text-[var(--accent-bright)] hover:underline cursor-pointer"
                                >
                                  {row.name}
                                </button>
                              </td>
                              <td className="px-4 py-3 font-mono text-xs text-[var(--ink-muted)]">
                                {row.chestNo || '—'}
                              </td>
                              <td className="px-4 py-3 text-[var(--ink-muted)]">
                                {teamMap.get(row.teamId || '')?.name || 'House'}
                              </td>
                              <td className="px-4 py-3 text-right font-mono font-bold text-[var(--accent-bright)]">
                                +{row.pts}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              </DetailView>
            );
          })()
        ) : (
          <div className="space-y-6">
            {/* Overall / Sports / Arts tabs */}
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--border-line)] pb-4">
              <div>
                <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[var(--ink-main)] tracking-tight">
                  Housing Results
                </h1>
                <p className="text-sm text-[var(--ink-muted)] mt-1">
                  Switch between Overall, Sports, and Arts to see each live team leaderboard and every program result.
                </p>
              </div>
              <div className="inline-flex p-1 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-line)] gap-1">
                {(
                  [
                    { id: 'overall', label: 'Overall', count: sortedResults.length, icon: Trophy },
                    { id: 'Sports', label: 'Sports', count: sportsResults.length, icon: Dumbbell },
                    { id: 'Arts', label: 'Arts', count: artsResults.length, icon: Palette },
                  ] as Array<{ id: ResultTab; label: string; count: number; icon: typeof Trophy }>
                ).map((t) => {
                  const Icon = t.icon;
                  const active = resultTab === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setResultTab(t.id)}
                      className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                        active
                          ? 'bg-[var(--accent)] text-white shadow-xs'
                          : 'text-[var(--ink-muted)] hover:text-[var(--ink-main)] hover:bg-[var(--bg-subtle)]'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      <span>{t.label}</span>
                      <span className={`font-mono text-[10px] px-1.5 py-0.5 rounded-full ${active ? 'bg-white/20 text-white' : 'bg-[var(--bg-subtle)]'}`}>
                        {t.count}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 1st: Team Leaderboard for the active tab (Overall / Sports / Arts) */}
            {renderLeaderboardList(
              activeResultStandings,
              activeResultHeading,
              `${resultTab === 'overall' ? 'All Events' : resultTab} Standings`
            )}

            {/* 2nd: Program Results below the leaderboard */}
            <section className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-2xl font-semibold text-[var(--ink-main)]">
                  {resultTab === 'overall'
                    ? 'All Program Results'
                    : `${resultTab} Program Results`}{' '}
                  ({activeResultTabList.length})
                </h2>
              </div>

              {activeResultTabList.length === 0 ? (
                <div className="p-10 text-center text-sm text-[var(--ink-muted)] bg-[var(--bg-surface)] border border-[var(--border-line)] rounded-2xl">
                  No {resultTab === 'overall' ? '' : `${resultTab.toLowerCase()} `}results published yet.
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
                  {activeResultTabList.map((r) => (
                    <div key={r.id} className="flex flex-col gap-2">
                      <HousingPodiumCard
                        result={r}
                        subtitle={getHousingResultCategory(r, portal.programs)}
                        avatarByName={avatarByName}
                        onOpenResult={() => openResultDetail(r)}
                      />
                      <button
                        type="button"
                        onClick={() => openResultDetail(r)}
                        className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[var(--border-line)] bg-[var(--bg-surface)] px-4 py-2 text-xs font-semibold text-[var(--ink-main)] hover:border-[var(--accent-border)] hover:text-[var(--accent-bright)] cursor-pointer"
                      >
                        <span>Open Full Result</span>
                        <ChevronRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        )
      )}

      {/* 7. STUDENTS */}
      {subPage === 'students' && (
        selectedStudent ? (
          (() => {
            const stuTeam = teamMap.get(selectedStudent.teamId);
            const key = selectedStudent.name.trim().toUpperCase();
            const studentWins = sortedResults.flatMap((r) => {
              const hits: Array<{ id: string; result: HousingResult; programName: string; date: string; place: string; pts: number }> = [];
              if (r.firstPlaceName.trim().toUpperCase() === key) hits.push({ id: `${r.id}-1`, result: r, programName: r.programName, date: r.date, place: '1st Place · Gold', pts: r.pointsFirst || 50 });
              if (r.secondPlaceName.trim().toUpperCase() === key) hits.push({ id: `${r.id}-2`, result: r, programName: r.programName, date: r.date, place: '2nd Place · Silver', pts: r.pointsSecond || 30 });
              if (r.thirdPlaceName.trim().toUpperCase() === key) hits.push({ id: `${r.id}-3`, result: r, programName: r.programName, date: r.date, place: '3rd Place · Bronze', pts: r.pointsThird || 15 });
              return hits;
            });
            return (
              <DetailView
                backLabel="Back to Housing Students"
                onBack={() => setSelectedStudent(null)}
                badge={stuTeam?.name || 'Housing'}
                title={selectedStudent.name}
                subtitle={`Chest No. ${selectedStudent.chestNo}`}
                imageUrl={selectedStudent.avatarUrl}
                description={selectedStudent.bio || `${selectedStudent.name} is a resident member of ${stuTeam?.name || 'Housing'}.`}
                meta={[
                  { label: 'Chest No.', value: selectedStudent.chestNo },
                  { label: 'House Team', value: stuTeam?.name || 'House' },
                  ...(selectedStudent.room ? [{ label: 'Room', value: selectedStudent.room }] : []),
                  ...(selectedStudent.skills ? [{ label: 'Skills', value: selectedStudent.skills }] : []),
                  { label: 'Podium Wins', value: String(studentWins.length) },
                ]}
                moreHeading="Other Housing Students"
                moreItems={portal.students
                  .filter((s) => s.id !== selectedStudent.id)
                  .map((s) => ({
                    id: s.id,
                    title: s.name,
                    subtitle: `${s.chestNo} · ${teamMap.get(s.teamId)?.name || 'House'}`,
                    badge: s.chestNo,
                    imageUrl: s.avatarUrl,
                    meta: s.room || '',
                    onSelect: () => setSelectedStudent(s),
                  }))}
                emptyMoreText="No other housing students listed."
              >
                {studentWins.length > 0 && (
                  <div className="space-y-3 pt-2">
                    <h3 className="font-display text-xl font-semibold text-[var(--ink-main)]">
                      Housing Awards Won
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {studentWins.map((w) => (
                        <button
                          key={w.id}
                          type="button"
                          onClick={() => openResultDetail(w.result)}
                          className="text-left rounded-xl border border-[var(--border-line)] bg-[var(--bg-canvas)] hover:border-[var(--accent-border)] transition-colors p-4 cursor-pointer"
                        >
                          <div className="text-xs font-semibold text-[#B47B1D] dark:text-[#E0A947]">{w.place} · +{w.pts} pts</div>
                          <div className="font-display text-base font-semibold text-[var(--ink-main)]">{w.programName}</div>
                          <div className="font-mono text-[11px] text-[var(--ink-muted)] mt-0.5">{w.date}</div>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </DetailView>
            );
          })()
        ) : (
          <div className="space-y-5">
            <div className="flex flex-col sm:flex-row gap-3">
              <div className="relative flex-1 max-w-md">
                <Search className="w-4 h-4 text-[var(--ink-muted)] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={studentQuery}
                  onChange={(e) => setStudentQuery(e.target.value)}
                  placeholder="Search by Chest No. or Name..."
                  className="w-full pl-10 pr-4 py-2.5 text-sm rounded-xl bg-[var(--bg-surface)] border border-[var(--border-line)]"
                />
              </div>
              <select
                value={studentTeamFilter}
                onChange={(e) => setStudentTeamFilter(e.target.value)}
                className="px-4 py-2.5 text-sm rounded-xl bg-[var(--bg-surface)] border border-[var(--border-line)] cursor-pointer"
              >
                <option value="all">All 3 Teams</option>
                {portal.teams.map((t) => (
                  <option key={t.id} value={t.id}>{t.name}</option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
              {filteredStudents.map((stu) => (
                <button
                  key={stu.id}
                  type="button"
                  onClick={() => {
                    setSelectedStudent(stu);
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="group text-left rounded-2xl overflow-hidden bg-[var(--bg-surface)] border border-[var(--border-line)] hover:border-[var(--accent-border)] transition-all hover:-translate-y-0.5 flex flex-col cursor-pointer"
                >
                  <div className="relative h-48 w-full bg-[var(--bg-subtle)] overflow-hidden">
                    <MediaFrame src={stu.avatarUrl} alt={stu.name} className="w-full h-full" imgClassName="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105" fallbackTitle={stu.name} />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/15 to-transparent" />
                    <div className="absolute bottom-3 left-3 right-3 text-white">
                      <div className="font-mono text-[11px] font-bold text-[#F3D58D]">{stu.chestNo} · {teamMap.get(stu.teamId)?.name || 'House'}</div>
                      <div className="font-display text-lg font-semibold leading-tight truncate">{stu.name}</div>
                    </div>
                  </div>
                  <div className="p-4 text-xs text-[var(--ink-muted)] space-y-1">
                    {stu.room && <div>Room: <span className="text-[var(--ink-main)] font-medium">{stu.room}</span></div>}
                    {stu.skills && <div>Skills: <span className="text-[var(--ink-main)]">{stu.skills}</span></div>}
                    {stu.bio && <p className="pt-1 leading-relaxed line-clamp-2">{stu.bio}</p>}
                  </div>
                </button>
              ))}
            </div>
          </div>
        )
      )}

      {/* 8. GALLERY */}
      {subPage === 'gallery' && (
        selectedGalleryItem ? (
          <DetailView
            backLabel="Back to Housing Gallery"
            onBack={() => setSelectedGalleryItem(null)}
            badge="Housing Photo"
            title={selectedGalleryItem.title}
            subtitle={`Captured ${selectedGalleryItem.date}`}
            description={selectedGalleryItem.caption}
            heroSlot={
              <div className="bg-black">
                <MediaFrame
                  src={selectedGalleryItem.imageUrl}
                  alt={selectedGalleryItem.title}
                  className="w-full max-h-[70vh] bg-black"
                  imgClassName="w-full max-h-[70vh] object-contain mx-auto"
                  fallbackTitle={selectedGalleryItem.title}
                />
              </div>
            }
            meta={[{ label: 'Date', value: selectedGalleryItem.date }]}
            moreHeading="More Housing Photos"
            moreItems={portal.gallery
              .filter((g) => g.id !== selectedGalleryItem.id)
              .map((g) => ({
                id: g.id,
                title: g.title,
                subtitle: g.caption,
                imageUrl: g.imageUrl,
                meta: g.date,
                onSelect: () => setSelectedGalleryItem(g),
              }))}
            emptyMoreText="No other photos in the housing gallery."
          />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
            {portal.gallery.map((g) => (
              <button
                key={g.id}
                type="button"
                onClick={() => {
                  setSelectedGalleryItem(g);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="group text-left rounded-2xl overflow-hidden bg-[var(--bg-surface)] border border-[var(--border-line)] hover:border-[var(--accent-border)] cursor-pointer"
              >
                <div className="aspect-[16/10] bg-[var(--bg-subtle)] overflow-hidden">
                  <MediaFrame
                    src={g.imageUrl}
                    alt={g.title}
                    className="w-full h-full"
                    imgClassName="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                    fallbackTitle={g.title}
                  />
                </div>
                <div className="p-4">
                  <div className="text-[11px] font-mono text-[var(--ink-muted)] mb-1">{g.date}</div>
                  <div className="font-display text-base font-semibold text-[var(--ink-main)]">{g.title}</div>
                  {g.caption && <p className="text-xs text-[var(--ink-muted)] mt-1 line-clamp-2">{g.caption}</p>}
                </div>
              </button>
            ))}
          </div>
        )
      )}

      {/* 9. SEARCH (Housing-only: Chest No., Name, or Program Name) */}
      {subPage === 'search' && (
        <div className="space-y-6">
          <div className="max-w-2xl">
            <label className="block text-xs font-medium text-[var(--ink-muted)] mb-2">
              Search Housing by Chest No. (e.g. H-101), Student Name, or Program Name
            </label>
            <div className="relative">
              <Search className="w-4 h-4 text-[var(--ink-muted)] absolute left-4 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={housingSearchQuery}
                onChange={(e) => setHousingSearchQuery(e.target.value)}
                placeholder="Type Chest No., name, or program..."
                className="w-full pl-11 pr-4 py-3 text-sm rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-line)] focus:outline-none focus:border-[var(--accent-border)]"
              />
            </div>
          </div>

          {!hsQ ? (
            <div className="p-10 text-center text-sm text-[var(--ink-muted)] bg-[var(--bg-surface)] border border-[var(--border-line)] rounded-2xl">
              Enter a chest number, resident name, or housing program name above.
            </div>
          ) : (
            <div className="space-y-6">
              {matchedStudents.length > 0 && (
                <section className="space-y-3">
                  <h3 className="font-display text-lg font-semibold text-[var(--ink-main)]">
                    Students ({matchedStudents.length})
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                    {matchedStudents.map((s) => (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => {
                          clearDetails();
                          setSelectedStudent(s);
                          setSubPage('students');
                          window.scrollTo({ top: 0, behavior: 'smooth' });
                        }}
                        className="text-left p-4 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-line)] hover:border-[var(--accent-border)] cursor-pointer"
                      >
                        <div className="font-mono text-xs font-bold text-[#B47B1D] dark:text-[#E0A947]">{s.chestNo}</div>
                        <div className="font-display text-lg font-semibold text-[var(--ink-main)]">{s.name}</div>
                        <div className="text-xs text-[var(--ink-muted)] mt-0.5">{teamMap.get(s.teamId)?.name || 'House'} {s.room ? `· ${s.room}` : ''}</div>
                      </button>
                    ))}
                  </div>
                </section>
              )}

              {matchedPrograms.length > 0 && (
                <section className="space-y-3">
                  <h3 className="font-display text-lg font-semibold text-[var(--ink-main)]">
                    Programs ({matchedPrograms.length})
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                    {matchedPrograms.map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => {
                          clearDetails();
                          setSelectedProgram(p);
                          setSubPage('programs');
                          window.scrollTo({ top: 0, behavior: 'smooth' });
                        }}
                        className="text-left p-4 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-line)] hover:border-[var(--accent-border)] cursor-pointer"
                      >
                        <div className="text-[11px] font-mono text-[var(--accent-bright)]">{p.date} · {p.category}</div>
                        <div className="font-display text-lg font-semibold text-[var(--ink-main)]">{p.title}</div>
                        <div className="text-xs text-[var(--ink-muted)] mt-1 line-clamp-2">{p.description}</div>
                      </button>
                    ))}
                  </div>
                </section>
              )}

              {matchedResults.length > 0 && (
                <section className="space-y-3">
                  <h3 className="font-display text-lg font-semibold text-[var(--ink-main)]">
                    Results ({matchedResults.length})
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
                    {matchedResults.map((r) => (
                      <div key={r.id} className="flex flex-col gap-2">
                        <HousingPodiumCard
                          result={r}
                          subtitle={getHousingResultCategory(r, portal.programs)}
                          avatarByName={avatarByName}
                          onOpenResult={() => openResultDetail(r)}
                        />
                        <button
                          type="button"
                          onClick={() => openResultDetail(r)}
                          className="inline-flex items-center justify-center gap-1 rounded-xl border border-[var(--border-line)] bg-[var(--bg-surface)] px-4 py-2 text-xs font-semibold text-[var(--ink-main)] hover:border-[var(--accent-border)] hover:text-[var(--accent-bright)] cursor-pointer"
                        >
                          <span>Open Full Result</span>
                          <ChevronRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {matchedStudents.length === 0 && matchedPrograms.length === 0 && matchedResults.length === 0 && (
                <div className="p-10 text-center text-sm text-[var(--ink-muted)] bg-[var(--bg-surface)] border border-[var(--border-line)] rounded-2xl">
                  No housing matches found for &ldquo;{housingSearchQuery.trim()}&rdquo;.
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* 10. WALL (Bottom item in sidebar) — Live Championship Wall: Left Team Leaderboard (1,2,3), Right Toppers, Below Filterable All Results / Sports / Arts */}
      {subPage === 'wall' && (
        <div className="space-y-7">
          {/* Live Status Bar */}
          <div className="rounded-3xl bg-gradient-to-r from-[var(--accent-deep)] via-[var(--accent-mid)] to-[#1C160C] text-white p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border border-white/10 shadow-md">
            <div className="space-y-1">
              <div className="inline-flex items-center gap-2 text-[11px] font-mono uppercase tracking-widest text-[#F3D58D]">
                <span className="relative flex h-2.5 w-2.5">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                  <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-400" />
                </span>
                <span>Live Housing Championship Wall</span>
              </div>
              <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight">
                Scoreboard & Live Results
              </h1>
            </div>
            <div className="flex flex-wrap gap-2.5">
              <div className="px-4 py-2 rounded-xl bg-white/10 backdrop-blur-sm border border-white/15 text-center">
                <div className="font-display text-xl font-bold tabular-nums leading-none">{sortedResults.length}</div>
                <div className="text-[10px] uppercase tracking-wider text-white/75 mt-1">Results</div>
              </div>
              <div className="px-4 py-2 rounded-xl bg-white/10 backdrop-blur-sm border border-white/15 text-center">
                <div className="font-display text-xl font-bold tabular-nums leading-none text-[#F3D58D]">{sportsResults.length}</div>
                <div className="text-[10px] uppercase tracking-wider text-white/75 mt-1">Sports</div>
              </div>
              <div className="px-4 py-2 rounded-xl bg-white/10 backdrop-blur-sm border border-white/15 text-center">
                <div className="font-display text-xl font-bold tabular-nums leading-none text-emerald-300">{artsResults.length}</div>
                <div className="text-[10px] uppercase tracking-wider text-white/75 mt-1">Arts</div>
              </div>
            </div>
          </div>

          {/* Main 2-Column Live Split: Left = Team Leaderboard (1, 2, 3), Right = Toppers */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            {/* LEFT BOX — Team Leaderboard 1, 2, 3 */}
            <div className="lg:col-span-6 flex flex-col">
              {renderLeaderboardList(
                teamStandings,
                'Team Leaderboard',
                'Live Rankings',
                true
              )}
            </div>

            {/* RIGHT BOX — Toppers */}
            <div className="lg:col-span-6 rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-line)] p-5 sm:p-6 flex flex-col">
              <div className="flex items-start justify-between gap-3 mb-5">
                <div>
                  <div className="text-[11px] font-mono uppercase tracking-widest text-[#B47B1D] dark:text-[#E0A947]">
                    Individual Champions
                  </div>
                  <h2 className="font-display text-2xl font-bold text-[var(--ink-main)] mt-0.5">
                    Toppers
                  </h2>
                </div>
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-500/15 text-[#B47B1D] dark:text-[#E0A947] text-[10px] font-bold uppercase tracking-wider shrink-0">
                  <Crown className="w-3 h-3" />
                  Top Scorers
                </span>
              </div>

              {toppers.length === 0 ? (
                <div className="p-8 text-center text-sm text-[var(--ink-muted)] rounded-2xl bg-[var(--bg-canvas)] border border-[var(--border-line)]">
                  Toppers will appear once results are published.
                </div>
              ) : (
                <div className="space-y-3">
                  {toppers.slice(0, 5).map((tp, idx) => {
                    const photo = avatarByName.get(tp.name.trim().toUpperCase());
                    const isFirst = idx === 0;
                    return (
                      <button
                        key={tp.name}
                        type="button"
                        onClick={() => openStudentByName(tp.name)}
                        className={`w-full text-left flex items-center gap-3.5 p-3.5 rounded-2xl border transition-all hover:-translate-y-0.5 cursor-pointer ${
                          isFirst
                            ? 'border-[#D4AF37]/60 bg-gradient-to-r from-[#FEF3C7]/20 via-[var(--bg-canvas)] to-[var(--bg-canvas)]'
                            : 'border-[var(--border-line)] bg-[var(--bg-canvas)] hover:border-[var(--accent-border)]'
                        }`}
                      >
                        <div
                          className={`w-8 h-8 rounded-xl flex items-center justify-center font-mono text-xs font-extrabold shrink-0 ${
                            idx === 0
                              ? 'bg-[#F59E0B] text-[#3B1F02]'
                              : idx === 1
                              ? 'bg-slate-300 text-slate-900'
                              : idx === 2
                              ? 'bg-[#CD7F32] text-[#2C1404]'
                              : 'bg-[var(--bg-subtle)] text-[var(--ink-muted)]'
                          }`}
                        >
                          #{idx + 1}
                        </div>

                        <div className="w-11 h-11 rounded-full overflow-hidden bg-[var(--accent-soft)] text-[var(--accent-bright)] border border-[var(--border-line)] shrink-0 flex items-center justify-center font-display font-bold text-sm">
                          {isSafeMediaUrl(photo) && photo ? (
                            <img
                              src={photo}
                              alt={tp.name}
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover object-top"
                            />
                          ) : (
                            initialsOf(tp.name)
                          )}
                        </div>

                        <div className="min-w-0 flex-1">
                          <div className="font-display text-base font-bold text-[var(--ink-main)] truncate">
                            {tp.name}
                          </div>
                          <div className="text-[11px] text-[var(--ink-muted)] truncate">
                            {tp.chestNo ? `${tp.chestNo} · ` : ''}
                            {teamMap.get(tp.teamId)?.name || 'House'} · {tp.wins} gold{tp.wins === 1 ? '' : 's'}
                          </div>
                        </div>

                        <div className="text-right shrink-0">
                          <div className="font-display text-xl font-bold text-[var(--accent-bright)] tabular-nums leading-none">
                            {tp.points}
                          </div>
                          <div className="font-mono text-[10px] uppercase tracking-wider text-[var(--ink-muted)] mt-0.5">
                            pts
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* BELOW — All Results / Sports / Arts filterable live feed */}
          <section className="space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[var(--border-line)] pb-4">
              <div>
                <h2 className="font-display text-2xl font-bold text-[var(--ink-main)]">
                  {wallFilter === 'all'
                    ? 'All Live Results'
                    : wallFilter === 'Sports'
                    ? 'Sports Results'
                    : 'Arts Results'}
                </h2>
                <p className="text-xs text-[var(--ink-muted)] mt-0.5">
                  Click any result card to open the complete program result page.
                </p>
              </div>
              <div className="inline-flex p-1 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-line)] gap-1 self-start sm:self-auto">
                {(
                  [
                    { id: 'all', label: 'All Results', count: sortedResults.length, icon: Trophy },
                    { id: 'Sports', label: 'Sports', count: sportsResults.length, icon: Dumbbell },
                    { id: 'Arts', label: 'Arts', count: artsResults.length, icon: Palette },
                  ] as Array<{ id: WallFilter; label: string; count: number; icon: typeof Trophy }>
                ).map((tab) => {
                  const Icon = tab.icon;
                  const active = wallFilter === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setWallFilter(tab.id)}
                      className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                        active
                          ? 'bg-[var(--accent)] text-white shadow-xs'
                          : 'text-[var(--ink-muted)] hover:text-[var(--ink-main)] hover:bg-[var(--bg-subtle)]'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      <span>{tab.label}</span>
                      <span className={`font-mono text-[10px] px-1.5 py-0.5 rounded-full ${active ? 'bg-white/20 text-white' : 'bg-[var(--bg-subtle)]'}`}>
                        {tab.count}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {wallResults.length === 0 ? (
              <div className="p-10 text-center text-sm text-[var(--ink-muted)] bg-[var(--bg-surface)] border border-[var(--border-line)] rounded-2xl">
                No {wallFilter === 'all' ? '' : `${wallFilter.toLowerCase()} `}results published yet.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
                {wallResults.map((r) => (
                  <div key={r.id} className="flex flex-col gap-2">
                    <HousingPodiumCard
                      result={r}
                      subtitle={getHousingResultCategory(r, portal.programs)}
                      avatarByName={avatarByName}
                      onOpenResult={() => openResultDetail(r)}
                    />
                    <button
                      type="button"
                      onClick={() => openResultDetail(r)}
                      className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[var(--border-line)] bg-[var(--bg-surface)] px-4 py-2 text-xs font-semibold text-[var(--ink-main)] hover:border-[var(--accent-border)] hover:text-[var(--accent-bright)] cursor-pointer"
                    >
                      <span>Open Full Result</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
