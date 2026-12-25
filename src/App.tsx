import { onAuthStateChanged, signOut } from 'firebase/auth';
import {
  ArrowLeft,
  Award,
  BookOpen,
  Building2,
  CalendarDays,
  Compass,
  FileSpreadsheet,
  Globe,
  Home,
  Image as ImageIcon,
  KeyRound,
  Layers,
  LayoutDashboard,
  Lock,
  LogOut,
  Medal,
  Megaphone,
  Menu,
  Moon,
  Palette,
  Printer,
  Search,
  Settings,
  Shield,
  ShieldCheck,
  Sparkles,
  Sun,
  Trophy,
  Users,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { BrandLogo } from './components/BrandLogo';
import { ColorThemePicker } from './components/ColorThemePicker';
import { ErrorBoundary } from './components/ErrorBoundary';
import { GlobalSearch } from './components/GlobalSearch';
import { TopLoginMenu } from './components/TopLoginMenu';
import { INITIAL_CLASS_DATA } from './data/seedData';
import { fetchClassOverrides } from './lib/api';
import { auth, testFirestoreConnection, VERIFIED_ADMIN_EMAIL } from './lib/firebase';
import { getWeeklyStyle } from './lib/weeklyStyle';
import { AchievementsPage } from './pages/AchievementsPage';
import { AdminPage, type AdminTab } from './pages/AdminPage';
import { AnnouncementsPage } from './pages/AnnouncementsPage';
import { AuthPage } from './pages/AuthPage';
import { AwardsPage } from './pages/AwardsPage';
import { ClubBoardPage, type ClubBoardTab } from './pages/ClubBoardPage';
import { ClubsPage } from './pages/ClubsPage';
import { DashboardPage } from './pages/DashboardPage';
import { DirectoryPage } from './pages/DirectoryPage';
import { GalleryPage } from './pages/GalleryPage';
import { HighlightsBoardPage } from './pages/HighlightsBoardPage';
import { HighlightsPage } from './pages/HighlightsPage';
import { HomePage } from './pages/HomePage';
import { HousingBoardPage, type HousingBoardTab } from './pages/HousingBoardPage';
import { HousingPage, type HousingSubPage } from './pages/HousingPage';
import { LibraryPage } from './pages/LibraryPage';
import { MemberProfilePage } from './pages/MemberProfilePage';
import { OutreachBoardPage } from './pages/OutreachBoardPage';
import { OutreachPage } from './pages/OutreachPage';
import { ProgramsPage } from './pages/ProgramsPage';
import { ResultsPage } from './pages/ResultsPage';
import { RoleLoginPage, type RoleSession } from './pages/RoleLoginPage';
import { SettingsPage } from './pages/SettingsPage';
import type {
  AccentTheme,
  AppUser,
  ClassDataState,
  Member,
  PageRoute,
  PortalLoginRole,
} from './types';

const THEME_STORAGE_KEY = 'al-misbah-theme';
const ACCENT_STORAGE_KEY = 'al-misbah-accent';
const WEEKLY_PREVIEW_KEY = 'al-misbah-weekly-preview';
const VALID_ACCENTS: AccentTheme[] = ['emerald', 'sapphire', 'burgundy', 'indigo', 'bronze'];

const ROUTE_LABELS: Record<PageRoute, string> = {
  home: 'Home',
  dashboard: 'Dashboard',
  core: 'Core Committee',
  sub: 'Sub Committee',
  clubs: 'Clubs',
  students: 'Students',
  programs: 'Programs',
  announcements: 'Announcements',
  results: 'Results',
  highlights: 'Highlights',
  outreach: 'Outreach',
  awards: 'Awards',
  library: 'Library',
  achievements: 'Achievements',
  gallery: 'Gallery',
  housing: 'Housing',
  settings: 'Settings',
  auth: 'Sign In',
  admin: 'Admin Panel',
  clubBoard: 'Club Board',
  highlightsBoard: 'Highlights Board',
  outreachBoard: 'Outreach Board',
  housingBoard: 'Housing Board',
  profile: 'Profile',
};

const NAV_GROUPS: Array<{
  title: string;
  items: Array<{ id: PageRoute; label: string; icon: typeof Home }>;
}> = [
  {
    title: 'Overview',
    items: [
      { id: 'home', label: 'Home', icon: Home },
      { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    ],
  },
  {
    title: 'People & Wings',
    items: [
      { id: 'core', label: 'Core Committee', icon: Shield },
      { id: 'sub', label: 'Sub Committee', icon: Layers },
      { id: 'clubs', label: 'Clubs', icon: Compass },
      { id: 'students', label: 'Students', icon: Users },
    ],
  },
  {
    title: 'Chronicle',
    items: [
      { id: 'programs', label: 'Programs', icon: CalendarDays },
      { id: 'announcements', label: 'Announcements', icon: Megaphone },
      { id: 'results', label: 'Results', icon: Trophy },
      { id: 'awards', label: 'Awards', icon: Award },
      { id: 'highlights', label: 'Highlights', icon: Sparkles },
      { id: 'outreach', label: 'Outreach', icon: Globe },
      { id: 'library', label: 'Library', icon: BookOpen },
      { id: 'achievements', label: 'Achievements', icon: Medal },
      { id: 'gallery', label: 'Gallery', icon: ImageIcon },
    ],
  },
  {
    title: 'Preferences',
    items: [{ id: 'settings', label: 'Settings', icon: Settings }],
  },
];

const HOUSING_SIDEBAR_ITEMS: Array<{ id: HousingSubPage; label: string; icon: typeof Home }> = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'teams', label: 'Teams', icon: Building2 },
  { id: 'programs', label: 'Programs', icon: CalendarDays },
  { id: 'announcements', label: 'Announcements', icon: Megaphone },
  { id: 'results', label: 'Results', icon: Trophy },
  { id: 'students', label: 'Students', icon: Users },
  { id: 'gallery', label: 'Gallery', icon: ImageIcon },
  { id: 'search', label: 'Search', icon: Search },
  { id: 'wall', label: 'Wall', icon: Sparkles },
];

export default function App() {
  const [route, setRoute] = useState<PageRoute>('home');
  const [selectedClubId, setSelectedClubId] = useState<string | null>(null);
  const [selectedMember, setSelectedMember] = useState<Member | null>(null);
  const [profileReturnRoute, setProfileReturnRoute] = useState<PageRoute>('students');
  const [profileReturnClubId, setProfileReturnClubId] = useState<string | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Day & Night Theme synced with localStorage and html.dark class
  const [isDark, setIsDark] = useState<boolean>(() => {
    try {
      return localStorage.getItem(THEME_STORAGE_KEY) === 'dark';
    } catch {
      return false;
    }
  });

  // Accent Color Theme synced with localStorage and html[data-accent]
  const [accentTheme, setAccentTheme] = useState<AccentTheme>(() => {
    try {
      const saved = localStorage.getItem(ACCENT_STORAGE_KEY) as AccentTheme | null;
      return saved && VALID_ACCENTS.includes(saved) ? saved : 'emerald';
    } catch {
      return 'emerald';
    }
  });

  // Optional Weekly Style Preview (1–500; null = auto weekly rotation)
  const [weeklyStyleOverride, setWeeklyStyleOverride] = useState<number | null>(() => {
    try {
      const raw = localStorage.getItem(WEEKLY_PREVIEW_KEY);
      if (!raw) return null;
      const num = Number(raw);
      return Number.isInteger(num) && num >= 1 && num <= 500 ? num : null;
    } catch {
      return null;
    }
  });

  const weeklyStyle = useMemo(
    () => getWeeklyStyle(weeklyStyleOverride ?? undefined),
    [weeklyStyleOverride]
  );

  // Class data state (hydrated with server-saved overrides)
  const [classData, setClassData] = useState<ClassDataState>(INITIAL_CLASS_DATA);

  // Student Portal / Firebase Auth session (memory only for token)
  const [user, setUser] = useState<AppUser | null>(null);
  const [portalToken, setPortalToken] = useState<string | null>(null);

  // Multi-role login session (admin | club | highlights | outreach | housing) — strictly in memory
  const [roleAuth, setRoleAuth] = useState<RoleSession | null>(null);
  const [pendingLoginRole, setPendingLoginRole] = useState<PortalLoginRole | null>(null);

  // Per-portal left-sidebar active sections
  const [adminTab, setAdminTab] = useState<AdminTab>('branding');
  const [housingBoardTab, setHousingBoardTab] = useState<HousingBoardTab>('teams');
  const [clubBoardTab, setClubBoardTab] = useState<ClubBoardTab>('programs');
  const [housingSubPage, setHousingSubPage] = useState<HousingSubPage>('home');
  const [pendingResultId, setPendingResultId] = useState<string | null>(null);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark);
    try {
      localStorage.setItem(THEME_STORAGE_KEY, isDark ? 'dark' : 'light');
    } catch {
      // ignore storage errors
    }
  }, [isDark]);

  useEffect(() => {
    if (accentTheme === 'emerald') {
      document.documentElement.removeAttribute('data-accent');
    } else {
      document.documentElement.setAttribute('data-accent', accentTheme);
    }
    try {
      localStorage.setItem(ACCENT_STORAGE_KEY, accentTheme);
    } catch {
      // ignore storage errors
    }
  }, [accentTheme]);

  useEffect(() => {
    try {
      if (weeklyStyleOverride === null) {
        localStorage.removeItem(WEEKLY_PREVIEW_KEY);
      } else {
        localStorage.setItem(WEEKLY_PREVIEW_KEY, String(weeklyStyleOverride));
      }
    } catch {
      // ignore storage errors
    }
  }, [weeklyStyleOverride]);

  useEffect(() => {
    testFirestoreConnection();
    fetchClassOverrides()
      .then((overrides) => {
        setClassData((prev) => ({
          ...prev,
          ...overrides,
        }));
      })
      .catch(() => {
        // Keep bundled realistic seed data if offline
      });
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (fbUser) => {
      if (fbUser) {
        setUser({
          uid: fbUser.uid,
          displayName: fbUser.displayName || fbUser.email || 'Class Member',
          email: fbUser.email || '',
          adNo: '',
          about: '',
          notifyAnnouncements: true,
          notifyResults: true,
          authSource: 'firebase',
          isAdmin: Boolean(fbUser.emailVerified && fbUser.email === VERIFIED_ADMIN_EMAIL),
        });
      }
    });
    return unsubscribe;
  }, []);

  const handleNavigate = (page: PageRoute, clubId?: string) => {
    setPendingLoginRole(null);
    setRoute(page);
    if (page !== 'results') {
      setPendingResultId(null);
    }
    if (page === 'clubs') {
      setSelectedClubId(clubId ?? null);
    } else if (page !== 'profile') {
      setSelectedClubId(null);
    }
    if (page !== 'profile') {
      setSelectedMember(null);
    }
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenResult = (resultId: string) => {
    setPendingLoginRole(null);
    setPendingResultId(resultId);
    setRoute('results');
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectTopLogin = (target: PortalLoginRole | 'student') => {
    setMobileMenuOpen(false);
    if (target === 'student') {
      setPendingLoginRole(null);
      setRoute('auth');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    if (roleAuth && roleAuth.role === target) {
      const board: PageRoute =
        target === 'admin'
          ? 'admin'
          : target === 'club'
          ? 'clubBoard'
          : target === 'highlights'
          ? 'highlightsBoard'
          : target === 'outreach'
          ? 'outreachBoard'
          : 'housingBoard';
      handleNavigate(board);
      return;
    }
    setPendingLoginRole(target);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleRoleLoginSuccess = (session: RoleSession) => {
    setRoleAuth(session);
    setPendingLoginRole(null);
    const board: PageRoute =
      session.role === 'admin'
        ? 'admin'
        : session.role === 'club'
        ? 'clubBoard'
        : session.role === 'highlights'
        ? 'highlightsBoard'
        : session.role === 'outreach'
        ? 'outreachBoard'
        : 'housingBoard';
    handleNavigate(board);
  };

  const handleLogoutRole = () => {
    setRoleAuth(null);
    setPendingLoginRole(null);
    if (
      route === 'admin' ||
      route === 'clubBoard' ||
      route === 'highlightsBoard' ||
      route === 'outreachBoard' ||
      route === 'housingBoard'
    ) {
      handleNavigate('home');
    }
  };

  const handleOpenMember = (member: Member, returnFrom?: PageRoute) => {
    const source = returnFrom || (route === 'profile' ? profileReturnRoute : route);
    setProfileReturnRoute(source);
    setProfileReturnClubId(source === 'clubs' ? selectedClubId : null);
    setSelectedMember(member);
    setPendingLoginRole(null);
    setRoute('profile');
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectPersonByName = (name: string, adNo?: string) => {
    const targetAd = (adNo || '').trim().toLowerCase();
    const targetName = name.trim().toLowerCase();
    const pool = [...classData.coreCommittee, ...classData.subCommittee, ...classData.students];
    const match = pool.find(
      (m) =>
        (targetAd && m.adNo.trim().toLowerCase() === targetAd) ||
        m.name.trim().toLowerCase() === targetName
    );
    if (match) {
      handleOpenMember(match);
    } else {
      handleOpenMember({
        id: `guest-${targetAd || targetName.replace(/[^a-z0-9]+/g, '-')}`,
        name: name.toUpperCase(),
        adNo: adNo || 'AMF',
        role: 'Member',
        tier: 'student',
        about: 'Recognized participant of AL-Misbah Friends programs and activities.',
        address: 'Campus Residence',
        expertise: '',
      });
    }
  };

  const handleReturnFromProfile = () => {
    setSelectedMember(null);
    setRoute(profileReturnRoute);
    if (profileReturnRoute === 'clubs') {
      setSelectedClubId(profileReturnClubId);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSignOut = async () => {
    if (user?.authSource === 'firebase') {
      await signOut(auth).catch(() => undefined);
    }
    setUser(null);
    setPortalToken(null);
    handleNavigate('home');
  };

  const handleUpdateSection = <K extends keyof ClassDataState>(
    section: K,
    items: ClassDataState[K]
  ) => {
    setClassData((prev) => ({
      ...prev,
      [section]: items,
    }));
  };

  const avatarByName = useMemo(() => {
    const map = new Map<string, string>();
    for (const m of [...classData.coreCommittee, ...classData.subCommittee, ...classData.students]) {
      if (m.avatarUrl && m.avatarUrl.trim()) {
        map.set(m.name.trim().toUpperCase(), m.avatarUrl.trim());
      }
    }
    return map;
  }, [classData.coreCommittee, classData.subCommittee, classData.students]);

  const activeBoardRoute: PageRoute | null =
    roleAuth?.role === 'admin'
      ? 'admin'
      : roleAuth?.role === 'club'
      ? 'clubBoard'
      : roleAuth?.role === 'highlights'
      ? 'highlightsBoard'
      : roleAuth?.role === 'outreach'
      ? 'outreachBoard'
      : roleAuth?.role === 'housing'
      ? 'housingBoard'
      : null;

  const inAdminSidebar =
    !pendingLoginRole &&
    ((route === 'admin' && roleAuth?.role === 'admin') ||
      (route === 'housingBoard' && roleAuth?.role === 'housing') ||
      (route === 'clubBoard' && roleAuth?.role === 'club') ||
      (route === 'highlightsBoard' && roleAuth?.role === 'highlights') ||
      (route === 'outreachBoard' && roleAuth?.role === 'outreach'));

  const ADMIN_SIDEBAR_GROUPS: Array<{
    title: string;
    items: Array<{ id: AdminTab; label: string; icon: typeof Home }>;
  }> = [
    {
      title: 'Portal Control',
      items: [
        { id: 'branding', label: 'Home & Branding', icon: Palette },
        { id: 'housing', label: 'Housing Portal', icon: Building2 },
        { id: 'credentials', label: 'Credentials', icon: KeyRound },
        { id: 'periods', label: 'Award Periods', icon: CalendarDays },
        { id: 'reports', label: 'Print & Excel CV', icon: Printer },
      ],
    },
    {
      title: 'Clubs & Results',
      items: [
        { id: 'clubs', label: 'Clubs', icon: Compass },
        { id: 'results', label: 'Results', icon: Trophy },
        { id: 'highlights', label: 'Highlights', icon: Sparkles },
        { id: 'outreach', label: 'Outreach', icon: Globe },
      ],
    },
    {
      title: 'People',
      items: [
        { id: 'core', label: 'Core Committee', icon: Shield },
        { id: 'sub', label: 'Sub Committee', icon: Layers },
        { id: 'students', label: 'Students', icon: Users },
      ],
    },
    {
      title: 'Content & Media',
      items: [
        { id: 'announcements', label: 'Announcements', icon: Megaphone },
        { id: 'library', label: 'Library', icon: BookOpen },
        { id: 'achievements', label: 'Achievements', icon: Medal },
        { id: 'gallery', label: 'Gallery', icon: ImageIcon },
      ],
    },
  ];

  const renderSidebarContent = () => (
    <div className="flex flex-col h-full">
      {/* Brand Header */}
      <button
        onClick={() => handleNavigate('home')}
        className="flex items-center gap-3 px-5 py-5 border-b border-[var(--border-line)] text-left cursor-pointer"
      >
        <BrandLogo size={36} inverted={isDark} src={classData.siteConfig?.logoUrl} />
        <div className="min-w-0">
          <div className="font-display font-semibold text-base text-[var(--ink-main)] leading-tight truncate">
            {inAdminSidebar ? roleAuth?.label || 'Admin Portal' : 'AL-Misbah Friends'}
          </div>
          <div className="text-[11px] text-[var(--ink-muted)] truncate">
            {inAdminSidebar ? 'Management Sidebar' : 'Class & Club Portal'}
          </div>
        </div>
      </button>

      {inAdminSidebar ? (
        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5" aria-label="Admin portal navigation">
          {/* Back to Public Site */}
          <button
            type="button"
            onClick={() => handleNavigate('home')}
            className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium rounded-xl bg-[var(--bg-subtle)] text-[var(--ink-main)] hover:bg-[var(--accent-soft)] hover:text-[var(--accent-bright)] transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4 shrink-0" />
            <span>Back to Public Site</span>
          </button>

          {/* MAIN ADMIN SIDEBAR */}
          {route === 'admin' &&
            ADMIN_SIDEBAR_GROUPS.map((group) => (
              <div key={group.title}>
                <div className="px-3 mb-1.5 text-[11px] font-semibold tracking-wider text-[var(--ink-muted)]">
                  {group.title}
                </div>
                <div className="space-y-0.5">
                  {group.items.map((item) => {
                    const Icon = item.icon;
                    const active = adminTab === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          setAdminTab(item.id);
                          setMobileMenuOpen(false);
                          window.scrollTo({ top: 0, behavior: 'smooth' });
                        }}
                        className={`w-full flex items-center gap-3 px-3 py-2 text-sm rounded-xl transition-colors cursor-pointer whitespace-nowrap ${
                          active
                            ? 'bg-[var(--accent)] text-white font-medium'
                            : 'text-[var(--ink-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--ink-main)]'
                        }`}
                      >
                        <Icon className="w-4 h-4 shrink-0" strokeWidth={1.8} />
                        <span className="truncate">{item.label}</span>
                        {item.id === 'housing' && classData.siteConfig?.housingLocked !== false && (
                          <Lock className="w-3 h-3 ml-auto opacity-75" />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}

          {/* HOUSING ADMIN SIDEBAR */}
          {route === 'housingBoard' && (
            <div>
              <div className="px-3 mb-1.5 text-[11px] font-semibold tracking-wider text-[var(--ink-muted)]">
                Housing Admin
              </div>
              <div className="space-y-0.5">
                {(
                  [
                    { id: 'teams', label: 'Teams (3)', icon: Building2 },
                    { id: 'students', label: 'Students', icon: Users },
                    { id: 'programs', label: 'Programs & Notices', icon: CalendarDays },
                    { id: 'results', label: 'Results', icon: Trophy },
                    { id: 'gallery', label: 'Gallery', icon: ImageIcon },
                  ] as Array<{ id: HousingBoardTab; label: string; icon: typeof Building2 }>
                ).map((item) => {
                  const Icon = item.icon;
                  const active = housingBoardTab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setHousingBoardTab(item.id);
                        setMobileMenuOpen(false);
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      className={`w-full flex items-center gap-3 px-3 py-2 text-sm rounded-xl transition-colors cursor-pointer whitespace-nowrap ${
                        active
                          ? 'bg-[var(--accent)] text-white font-medium'
                          : 'text-[var(--ink-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--ink-main)]'
                      }`}
                    >
                      <Icon className="w-4 h-4 shrink-0" strokeWidth={1.8} />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
                <button
                  type="button"
                  onClick={() => handleNavigate('housing')}
                  className="w-full flex items-center gap-3 px-3 py-2 text-sm rounded-xl text-[var(--accent-bright)] hover:bg-[var(--accent-soft)] transition-colors cursor-pointer whitespace-nowrap mt-2"
                >
                  <Globe className="w-4 h-4 shrink-0" strokeWidth={1.8} />
                  <span>Open Housing Site</span>
                </button>
              </div>
            </div>
          )}

          {/* CLUB BOARD SIDEBAR */}
          {route === 'clubBoard' && (
            <div>
              <div className="px-3 mb-1.5 text-[11px] font-semibold tracking-wider text-[var(--ink-muted)]">
                Club Portal
              </div>
              <div className="space-y-0.5">
                {(
                  [
                    { id: 'programs', label: 'Programs & Results', icon: Trophy },
                    { id: 'excel', label: 'Import Excel', icon: FileSpreadsheet },
                    { id: 'credentials', label: 'Club Login', icon: KeyRound },
                  ] as Array<{ id: ClubBoardTab; label: string; icon: typeof Trophy }>
                ).map((item) => {
                  const Icon = item.icon;
                  const active = clubBoardTab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setClubBoardTab(item.id);
                        setMobileMenuOpen(false);
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      className={`w-full flex items-center gap-3 px-3 py-2 text-sm rounded-xl transition-colors cursor-pointer whitespace-nowrap ${
                        active
                          ? 'bg-[var(--accent)] text-white font-medium'
                          : 'text-[var(--ink-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--ink-main)]'
                      }`}
                    >
                      <Icon className="w-4 h-4 shrink-0" strokeWidth={1.8} />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* HIGHLIGHTS BOARD SIDEBAR */}
          {route === 'highlightsBoard' && (
            <div>
              <div className="px-3 mb-1.5 text-[11px] font-semibold tracking-wider text-[var(--ink-muted)]">
                Highlights Desk
              </div>
              <div className="space-y-0.5">
                <div className="w-full flex items-center gap-3 px-3 py-2 text-sm rounded-xl bg-[var(--accent)] text-white font-medium">
                  <Sparkles className="w-4 h-4 shrink-0" strokeWidth={1.8} />
                  <span>Manage Highlights</span>
                </div>
                <button
                  type="button"
                  onClick={() => handleNavigate('highlights')}
                  className="w-full flex items-center gap-3 px-3 py-2 text-sm rounded-xl text-[var(--ink-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--ink-main)] cursor-pointer"
                >
                  <Globe className="w-4 h-4 shrink-0" />
                  <span>View Highlights Page</span>
                </button>
              </div>
            </div>
          )}

          {/* OUTREACH BOARD SIDEBAR */}
          {route === 'outreachBoard' && (
            <div>
              <div className="px-3 mb-1.5 text-[11px] font-semibold tracking-wider text-[var(--ink-muted)]">
                Outreach Desk
              </div>
              <div className="space-y-0.5">
                <div className="w-full flex items-center gap-3 px-3 py-2 text-sm rounded-xl bg-[var(--accent)] text-white font-medium">
                  <Globe className="w-4 h-4 shrink-0" strokeWidth={1.8} />
                  <span>Manage Publications</span>
                </div>
                <button
                  type="button"
                  onClick={() => handleNavigate('outreach')}
                  className="w-full flex items-center gap-3 px-3 py-2 text-sm rounded-xl text-[var(--ink-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--ink-main)] cursor-pointer"
                >
                  <BookOpen className="w-4 h-4 shrink-0" />
                  <span>View Outreach Page</span>
                </button>
              </div>
            </div>
          )}

          <div className="pt-2 border-t border-[var(--border-line)]">
            <button
              type="button"
              onClick={handleLogoutRole}
              className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium rounded-xl text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 cursor-pointer"
            >
              <LogOut className="w-4 h-4 shrink-0" />
              <span>Sign Out {roleAuth?.label}</span>
            </button>
          </div>
        </nav>
      ) : (
        /* Public Nav Groups */
        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5" aria-label="Main navigation">
          {NAV_GROUPS.map((group) => (
            <div key={group.title}>
              <div className="px-3 mb-1.5 text-[11px] font-semibold tracking-wider text-[var(--ink-muted)]">
                {group.title}
              </div>
              <div className="space-y-0.5">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const active =
                    !pendingLoginRole &&
                    (route === item.id || (route === 'profile' && profileReturnRoute === item.id));
                  return (
                    <button
                      key={item.id}
                      onClick={() => handleNavigate(item.id)}
                      className={`w-full flex items-center gap-3 px-3 py-2 text-sm rounded-xl transition-colors cursor-pointer whitespace-nowrap ${
                        active
                          ? 'bg-[var(--accent)] text-white font-medium'
                          : 'text-[var(--ink-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--ink-main)]'
                      }`}
                    >
                      <Icon className="w-4 h-4 shrink-0" strokeWidth={1.8} />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </div>

              {/* Dedicated Housing section right after Chronicle — hides all inner links when locked */}
              {group.title === 'Chronicle' && (
                <div className="mt-5">
                  <div className="px-3 mb-1.5 flex items-center justify-between text-[11px] font-semibold tracking-wider text-[var(--ink-muted)]">
                    <span>Housing</span>
                    {classData.siteConfig?.housingLocked !== false && (
                      <Lock className="w-3 h-3 opacity-70" />
                    )}
                  </div>
                  {classData.siteConfig?.housingLocked !== false ? (
                    <button
                      type="button"
                      onClick={() => handleNavigate('housing')}
                      className={`w-full flex items-center gap-3 px-3 py-2 text-sm rounded-xl transition-colors cursor-pointer whitespace-nowrap ${
                        !pendingLoginRole && route === 'housing'
                          ? 'bg-[var(--accent)] text-white font-medium'
                          : 'text-[var(--ink-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--ink-main)]'
                      }`}
                    >
                      <Lock className="w-4 h-4 shrink-0" strokeWidth={1.8} />
                      <span>Housing (Locked)</span>
                    </button>
                  ) : (
                    <div className="space-y-0.5">
                      {HOUSING_SIDEBAR_ITEMS.map((hItem) => {
                        const HIcon = hItem.icon;
                        const active = !pendingLoginRole && route === 'housing' && housingSubPage === hItem.id;
                        return (
                          <button
                            key={hItem.id}
                            type="button"
                            onClick={() => {
                              setHousingSubPage(hItem.id);
                              handleNavigate('housing');
                            }}
                            className={`w-full flex items-center gap-3 px-3 py-2 text-sm rounded-xl transition-colors cursor-pointer whitespace-nowrap ${
                              active
                                ? 'bg-[var(--accent)] text-white font-medium'
                                : 'text-[var(--ink-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--ink-main)]'
                            }`}
                          >
                            <HIcon className="w-4 h-4 shrink-0" strokeWidth={1.8} />
                            <span>{hItem.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
            </div>
          ))}

          {/* Active Role Board shortcut shown ONLY after signing in via top-right menu */}
          {roleAuth && activeBoardRoute && (
            <div>
              <div className="px-3 mb-1.5 text-[11px] font-semibold tracking-wider text-[var(--ink-muted)]">
                Active Board
              </div>
              <button
                onClick={() => handleNavigate(activeBoardRoute)}
                className="w-full flex items-center gap-3 px-3 py-2 text-sm rounded-xl transition-colors cursor-pointer whitespace-nowrap bg-[var(--accent-soft)] text-[var(--accent-bright)] font-medium"
              >
                <ShieldCheck className="w-4 h-4 shrink-0" strokeWidth={1.8} />
                <span className="truncate">{roleAuth.label} Board</span>
              </button>
            </div>
          )}
        </nav>
      )}

      {/* Quiet Footer */}
      <div className="px-5 py-4 border-t border-[var(--border-line)] text-xs text-[var(--ink-muted)]">
        © {new Date().getFullYear()} AL-Misbah Friends
      </div>
    </div>
  );

  return (
    <ErrorBoundary>
      <div className="min-h-screen flex bg-[var(--bg-canvas)] text-[var(--ink-main)] transition-colors duration-200">
        {/* Desktop Sidebar */}
        <aside className="print:hidden hidden lg:flex lg:flex-col lg:w-64 lg:shrink-0 sticky top-0 h-screen bg-[var(--bg-surface)] border-r border-[var(--border-line)]">
          {renderSidebarContent()}
        </aside>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="print:hidden fixed inset-0 z-50 lg:hidden flex">
            <div
              className="fixed inset-0 bg-black/50 backdrop-blur-xs"
              onClick={() => setMobileMenuOpen(false)}
            />
            <aside className="relative z-10 w-72 max-w-[82vw] h-full bg-[var(--bg-surface)] border-r border-[var(--border-line)]">
              <button
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close navigation menu"
                className="absolute top-4 right-4 p-2 rounded-lg text-[var(--ink-muted)] hover:bg-[var(--bg-subtle)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
              {renderSidebarContent()}
            </aside>
          </div>
        )}

        {/* Main Column */}
        <div className="flex-1 min-w-0 flex flex-col">
          {/* Clean Top Navbar — Responsive for Mobile, Tablet & Widescreen PC */}
          <header className="print:hidden sticky top-0 z-30 bg-[var(--bg-canvas)]/92 backdrop-blur-md border-b border-[var(--border-line)]">
            <div className="h-14 sm:h-16 px-3.5 sm:px-6 lg:px-8 xl:px-10 flex items-center justify-between gap-2.5 sm:gap-4">
              <div className="flex items-center gap-2.5 sm:gap-3 flex-1 min-w-0">
                <button
                  onClick={() => setMobileMenuOpen(true)}
                  aria-label="Open navigation menu"
                  className="lg:hidden p-2 -ml-1.5 rounded-lg text-[var(--ink-muted)] hover:bg-[var(--bg-subtle)] cursor-pointer shrink-0"
                >
                  <Menu className="w-5 h-5" />
                </button>
                <button
                  onClick={() => handleNavigate('home')}
                  className="lg:hidden font-display font-semibold text-base text-[var(--ink-main)] whitespace-nowrap truncate cursor-pointer shrink-0"
                >
                  AL-Misbah
                </button>

                {route !== 'housing' && route !== 'housingBoard' && (
                  <div className="hidden sm:flex flex-1 min-w-0">
                    <GlobalSearch
                      data={classData}
                      onNavigate={handleNavigate}
                      onOpenMember={handleOpenMember}
                    />
                  </div>
                )}
              </div>

              <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
                <ColorThemePicker
                  accent={accentTheme}
                  isDark={isDark}
                  onChange={setAccentTheme}
                />

                <button
                  onClick={() => setIsDark((prev) => !prev)}
                  aria-label={isDark ? 'Switch to Day Mode' : 'Switch to Night Mode'}
                  className="inline-flex items-center justify-center w-9 h-9 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-line)] text-[var(--ink-muted)] dark:text-[#E0A947] hover:border-[var(--accent-border)] transition-colors cursor-pointer shrink-0"
                >
                  {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
                </button>

                {user && (
                  <button
                    onClick={handleSignOut}
                    title="Sign out student account"
                    className="inline-flex items-center gap-1.5 h-9 px-2.5 sm:px-3 text-xs font-medium rounded-xl border border-[var(--border-line)] text-[var(--ink-muted)] hover:text-[var(--ink-main)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span className="hidden md:inline">{user.displayName}</span>
                  </button>
                )}

                <TopLoginMenu
                  activeRole={roleAuth?.role || null}
                  activeLabel={roleAuth?.label || ''}
                  onSelectLogin={handleSelectTopLogin}
                  onOpenBoard={(page) => handleNavigate(page)}
                  onLogoutRole={handleLogoutRole}
                />
              </div>
            </div>

            {/* Dedicated Mobile Search Row so narrow phones never cram inputs beside icons */}
            {route !== 'housing' && route !== 'housingBoard' && (
              <div className="sm:hidden px-3.5 pb-2.5">
                <GlobalSearch
                  data={classData}
                  onNavigate={handleNavigate}
                  onOpenMember={handleOpenMember}
                />
              </div>
            )}
          </header>

          {/* Full-Width Responsive Page Viewport (fills wide PC monitors cleanly) */}
          <main className="flex-1 w-full max-w-none px-3.5 sm:px-6 lg:px-8 xl:px-10 pt-5 sm:pt-7 pb-24 lg:pb-10 print:max-w-none print:p-0">
            {pendingLoginRole ? (
              <RoleLoginPage
                role={pendingLoginRole}
                clubs={classData.clubs}
                onSuccess={handleRoleLoginSuccess}
                onCancel={() => setPendingLoginRole(null)}
              />
            ) : (
              <div key={route} className="animate-page-reveal">
                {route === 'home' && (
                  <HomePage
                    data={classData}
                    weeklyStyle={weeklyStyle}
                    onNavigate={handleNavigate}
                    onSelectPerson={handleSelectPersonByName}
                  />
                )}
                {route === 'dashboard' && (
                  <DashboardPage
                    data={classData}
                    isDark={isDark}
                    weeklyStyle={weeklyStyle}
                    onNavigate={handleNavigate}
                    onSelectPerson={handleSelectPersonByName}
                    onOpenResult={handleOpenResult}
                  />
                )}
                {route === 'core' && (
                  <DirectoryPage
                    variant="core"
                    members={classData.coreCommittee}
                    onOpenMember={(m) => handleOpenMember(m, 'core')}
                  />
                )}
                {route === 'sub' && (
                  <DirectoryPage
                    variant="sub"
                    members={classData.subCommittee}
                    onOpenMember={(m) => handleOpenMember(m, 'sub')}
                  />
                )}
                {route === 'students' && (
                  <DirectoryPage
                    variant="students"
                    members={classData.students}
                    onOpenMember={(m) => handleOpenMember(m, 'students')}
                  />
                )}
                {route === 'clubs' && (
                  <ClubsPage
                    clubs={classData.clubs}
                    announcements={classData.announcements}
                    results={classData.results}
                    avatarByName={avatarByName}
                    selectedClubId={selectedClubId}
                    onSelectClub={setSelectedClubId}
                    onSelectPerson={handleSelectPersonByName}
                    onOpenResult={handleOpenResult}
                  />
                )}
                {route === 'programs' && (
                  <ProgramsPage
                    announcements={classData.announcements}
                    results={classData.results}
                    highlights={classData.highlights}
                    clubs={classData.clubs}
                    housingPrograms={classData.housingPortal?.programs || []}
                    onNavigate={handleNavigate}
                  />
                )}
                {route === 'announcements' && (
                  <AnnouncementsPage
                    announcements={classData.announcements}
                    clubs={classData.clubs}
                    highlights={classData.highlights}
                  />
                )}
                {route === 'results' && (
                  <ResultsPage
                    results={classData.results}
                    clubs={classData.clubs}
                    students={classData.students}
                    periods={classData.periods}
                    onSelectPerson={handleSelectPersonByName}
                    initialResultId={pendingResultId}
                    onConsumeInitialResult={() => setPendingResultId(null)}
                  />
                )}
                {route === 'highlights' && (
                  <HighlightsPage
                    items={classData.highlights}
                    onSelectPerson={handleSelectPersonByName}
                  />
                )}
                {route === 'outreach' && (
                  <OutreachPage
                    items={classData.outreach}
                    onSelectPerson={handleSelectPersonByName}
                  />
                )}
                {route === 'library' && (
                  <LibraryPage items={classData.library} />
                )}
                {route === 'achievements' && (
                  <AchievementsPage achievements={classData.achievements} />
                )}
                {route === 'gallery' && (
                  <GalleryPage items={classData.gallery} />
                )}
                {route === 'awards' && (
                  <AwardsPage
                    data={classData}
                    onSelectPerson={handleSelectPersonByName}
                    onNavigate={handleNavigate}
                  />
                )}
                {route === 'housing' && (
                  <HousingPage
                    entries={classData.housing || []}
                    housingPortal={
                      classData.housingPortal || {
                        teams: [],
                        students: [],
                        programs: [],
                        results: [],
                        gallery: [],
                      }
                    }
                    locked={classData.siteConfig?.housingLocked !== false}
                    lockMessage={classData.siteConfig?.housingMessage}
                    isDark={isDark}
                    isAdmin={roleAuth?.role === 'admin'}
                    isHousingAdmin={roleAuth?.role === 'housing' || roleAuth?.role === 'admin'}
                    onOpenAdmin={() => {
                      if (roleAuth?.role === 'admin') {
                        handleNavigate('admin');
                      } else {
                        setPendingLoginRole('admin');
                      }
                    }}
                    onOpenHousingBoard={() => {
                      if (roleAuth?.role === 'housing') {
                        handleNavigate('housingBoard');
                      } else {
                        setPendingLoginRole('housing');
                      }
                    }}
                    activeSubPage={housingSubPage}
                    onChangeSubPage={setHousingSubPage}
                    hideSubNav
                  />
                )}
                {route === 'settings' && (
                  <SettingsPage
                    user={user}
                    portalToken={portalToken}
                    isDark={isDark}
                    accent={accentTheme}
                    weeklyStyleIndex={weeklyStyleOverride}
                    autoWeeklyStyleLabel={weeklyStyle.label}
                    onToggleTheme={setIsDark}
                    onChangeAccent={setAccentTheme}
                    onChangeWeeklyStyle={setWeeklyStyleOverride}
                    onUpdateUser={setUser}
                    onNavigate={handleNavigate}
                  />
                )}
                {route === 'profile' && selectedMember && (
                  <MemberProfilePage
                    member={selectedMember}
                    data={classData}
                    returnLabel={ROUTE_LABELS[profileReturnRoute]}
                    onReturn={handleReturnFromProfile}
                    onNavigateClub={(clubId) => handleNavigate('clubs', clubId)}
                    onNavigatePage={(page) => handleNavigate(page)}
                    onSelectMember={(m) => handleOpenMember(m, profileReturnRoute)}
                  />
                )}
                {route === 'auth' && (
                  <AuthPage
                    onSuccess={(nextUser, token) => {
                      setUser(nextUser);
                      if (token) setPortalToken(token);
                      handleNavigate('dashboard');
                    }}
                  />
                )}
                {route === 'clubBoard' && roleAuth?.role === 'club' && (
                  <ClubBoardPage
                    data={classData}
                    session={roleAuth}
                    onUpdateResults={(next) => handleUpdateSection('results', next)}
                    onUpdateUsername={(u) =>
                      setRoleAuth((prev) => (prev ? { ...prev, username: u } : null))
                    }
                    onLogout={handleLogoutRole}
                    activeSection={clubBoardTab}
                  />
                )}
                {route === 'highlightsBoard' && roleAuth?.role === 'highlights' && (
                  <HighlightsBoardPage
                    data={classData}
                    session={roleAuth}
                    onUpdateHighlights={(next) => handleUpdateSection('highlights', next)}
                    onLogout={handleLogoutRole}
                  />
                )}
                {route === 'outreachBoard' && roleAuth?.role === 'outreach' && (
                  <OutreachBoardPage
                    data={classData}
                    session={roleAuth}
                    onUpdateOutreach={(next) => handleUpdateSection('outreach', next)}
                    onLogout={handleLogoutRole}
                  />
                )}
                {route === 'housingBoard' && roleAuth?.role === 'housing' && (
                  <HousingBoardPage
                    housingPortal={
                      classData.housingPortal || {
                        teams: [],
                        students: [],
                        programs: [],
                        results: [],
                        gallery: [],
                      }
                    }
                    session={roleAuth}
                    onUpdateHousingPortal={(next) => handleUpdateSection('housingPortal', next)}
                    onOpenHousingSite={() => handleNavigate('housing')}
                    onLogout={handleLogoutRole}
                    activeTab={housingBoardTab}
                    onChangeTab={setHousingBoardTab}
                    hideTabs
                  />
                )}
                {route === 'admin' && (
                  <AdminPage
                    data={classData}
                    session={roleAuth?.role === 'admin' ? roleAuth : null}
                    onUpdateSection={handleUpdateSection}
                    onUpdateSiteConfig={(siteConfig) =>
                      setClassData((prev) => ({ ...prev, siteConfig }))
                    }
                    onRequestLogin={() => setPendingLoginRole('admin')}
                    onLogout={handleLogoutRole}
                    activeTab={adminTab}
                    onChangeTab={setAdminTab}
                    isDark={isDark}
                  />
                )}
              </div>
            )}
          </main>

          {/* Mobile & Tablet Bottom Quick Navigation Bar */}
          <nav
            aria-label="Mobile quick navigation"
            className="print:hidden lg:hidden fixed bottom-0 inset-x-0 z-30 bg-[var(--bg-surface)]/95 backdrop-blur-md border-t border-[var(--border-line)] px-2 pt-1.5 pb-safe grid grid-cols-5 gap-1 shadow-[0_-4px_20px_rgba(0,0,0,0.08)]"
          >
            {(
              [
                { id: 'home', label: 'Home', icon: Home },
                { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
                { id: 'results', label: 'Results', icon: Trophy },
                { id: 'programs', label: 'Programs', icon: CalendarDays },
              ] as Array<{ id: PageRoute; label: string; icon: typeof Home }>
            ).map((tab) => {
              const Icon = tab.icon;
              const active = !pendingLoginRole && route === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => handleNavigate(tab.id)}
                  className={`flex flex-col items-center justify-center gap-0.5 py-1.5 rounded-xl text-[10px] font-medium transition-colors cursor-pointer ${
                    active
                      ? 'text-[var(--accent-bright)] bg-[var(--accent-soft)]'
                      : 'text-[var(--ink-muted)] hover:text-[var(--ink-main)]'
                  }`}
                >
                  <Icon className="w-4 h-4" strokeWidth={active ? 2.2 : 1.8} />
                  <span className="truncate">{tab.label}</span>
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="flex flex-col items-center justify-center gap-0.5 py-1.5 rounded-xl text-[10px] font-medium text-[var(--ink-muted)] hover:text-[var(--ink-main)] transition-colors cursor-pointer"
            >
              <Menu className="w-4 h-4" strokeWidth={1.8} />
              <span>Menu</span>
            </button>
          </nav>
        </div>
      </div>
    </ErrorBoundary>
  );
}
