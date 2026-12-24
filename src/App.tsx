import { onAuthStateChanged, signOut } from 'firebase/auth';
import {
  Award,
  BookOpen,
  Compass,
  Globe,
  Home,
  Image as ImageIcon,
  Layers,
  LayoutDashboard,
  LogOut,
  Megaphone,
  Menu,
  Moon,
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
import { TopLoginMenu } from './components/TopLoginMenu';
import { WelcomeSplash } from './components/WelcomeSplash';
import { INITIAL_CLASS_DATA } from './data/seedData';
import { fetchClassOverrides } from './lib/api';
import { auth, testFirestoreConnection, VERIFIED_ADMIN_EMAIL } from './lib/firebase';
import { getWeeklyStyle } from './lib/weeklyStyle';
import { AchievementsPage } from './pages/AchievementsPage';
import { AdminPage } from './pages/AdminPage';
import { AnnouncementsPage } from './pages/AnnouncementsPage';
import { AuthPage } from './pages/AuthPage';
import { ClubBoardPage } from './pages/ClubBoardPage';
import { ClubsPage } from './pages/ClubsPage';
import { DashboardPage } from './pages/DashboardPage';
import { DirectoryPage } from './pages/DirectoryPage';
import { GalleryPage } from './pages/GalleryPage';
import { HighlightsBoardPage } from './pages/HighlightsBoardPage';
import { HighlightsPage } from './pages/HighlightsPage';
import { HomePage } from './pages/HomePage';
import { LibraryPage } from './pages/LibraryPage';
import { MemberProfilePage } from './pages/MemberProfilePage';
import { OutreachBoardPage } from './pages/OutreachBoardPage';
import { OutreachPage } from './pages/OutreachPage';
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
const SPLASH_SESSION_KEY = 'al-misbah-splash-seen';
const VALID_ACCENTS: AccentTheme[] = ['emerald', 'sapphire', 'burgundy', 'indigo', 'bronze'];

const ROUTE_LABELS: Record<PageRoute, string> = {
  home: 'Home',
  dashboard: 'Dashboard',
  core: 'Core Committee',
  sub: 'Sub Committee',
  clubs: 'Clubs',
  students: 'Students',
  announcements: 'Announcements',
  results: 'Results',
  highlights: 'Highlights',
  outreach: 'Outreach',
  library: 'Library',
  achievements: 'Achievements',
  gallery: 'Gallery',
  settings: 'Settings',
  auth: 'Sign In',
  admin: 'Admin Panel',
  clubBoard: 'Club Board',
  highlightsBoard: 'Highlights Board',
  outreachBoard: 'Outreach Board',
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
      { id: 'announcements', label: 'Announcements', icon: Megaphone },
      { id: 'results', label: 'Results', icon: Trophy },
      { id: 'highlights', label: 'Highlights', icon: Sparkles },
      { id: 'outreach', label: 'Outreach', icon: Globe },
      { id: 'library', label: 'Library', icon: BookOpen },
      { id: 'achievements', label: 'Achievements', icon: Award },
      { id: 'gallery', label: 'Gallery', icon: ImageIcon },
    ],
  },
  {
    title: 'Preferences',
    items: [{ id: 'settings', label: 'Settings', icon: Settings }],
  },
];

export default function App() {
  const [route, setRoute] = useState<PageRoute>('home');
  const [selectedClubId, setSelectedClubId] = useState<string | null>(null);
  const [selectedMember, setSelectedMember] = useState<Member | null>(null);
  const [profileReturnRoute, setProfileReturnRoute] = useState<PageRoute>('students');
  const [profileReturnClubId, setProfileReturnClubId] = useState<string | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Welcome splash shown once per browser session
  const [showSplash, setShowSplash] = useState<boolean>(() => {
    try {
      return sessionStorage.getItem(SPLASH_SESSION_KEY) !== '1';
    } catch {
      return true;
    }
  });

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

  // Multi-role login session (admin | club | highlights | outreach) — strictly in memory
  const [roleAuth, setRoleAuth] = useState<RoleSession | null>(null);
  const [pendingLoginRole, setPendingLoginRole] = useState<PortalLoginRole | null>(null);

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

  const dismissSplash = () => {
    setShowSplash(false);
    try {
      sessionStorage.setItem(SPLASH_SESSION_KEY, '1');
    } catch {
      // ignore
    }
  };

  const handleNavigate = (page: PageRoute, clubId?: string) => {
    setPendingLoginRole(null);
    setRoute(page);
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
          : 'outreachBoard';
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
        : 'outreachBoard';
    handleNavigate(board);
  };

  const handleLogoutRole = () => {
    setRoleAuth(null);
    setPendingLoginRole(null);
    if (
      route === 'admin' ||
      route === 'clubBoard' ||
      route === 'highlightsBoard' ||
      route === 'outreachBoard'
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

  const activeBoardRoute: PageRoute | null =
    roleAuth?.role === 'admin'
      ? 'admin'
      : roleAuth?.role === 'club'
      ? 'clubBoard'
      : roleAuth?.role === 'highlights'
      ? 'highlightsBoard'
      : roleAuth?.role === 'outreach'
      ? 'outreachBoard'
      : null;

  const renderSidebarContent = () => (
    <div className="flex flex-col h-full">
      {/* Brand Header */}
      <button
        onClick={() => handleNavigate('home')}
        className="flex items-center gap-3 px-5 py-5 border-b border-[var(--border-line)] text-left cursor-pointer"
      >
        <BrandLogo size={36} inverted={isDark} />
        <div className="min-w-0">
          <div className="font-display font-semibold text-base text-[var(--ink-main)] leading-tight truncate">
            AL-Misbah Friends
          </div>
          <div className="text-[11px] text-[var(--ink-muted)] truncate">
            Class & Club Portal
          </div>
        </div>
      </button>

      {/* Nav Groups */}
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
              className={`w-full flex items-center gap-3 px-3 py-2 text-sm rounded-xl transition-colors cursor-pointer whitespace-nowrap ${
                route === activeBoardRoute
                  ? 'bg-[var(--accent)] text-white font-medium'
                  : 'bg-[var(--accent-soft)] text-[var(--accent-bright)] font-medium'
              }`}
            >
              <ShieldCheck className="w-4 h-4 shrink-0" strokeWidth={1.8} />
              <span className="truncate">{roleAuth.label} Board</span>
            </button>
          </div>
        )}
      </nav>

      {/* Quiet Footer */}
      <div className="px-5 py-4 border-t border-[var(--border-line)] text-xs text-[var(--ink-muted)]">
        © {new Date().getFullYear()} AL-Misbah Friends
      </div>
    </div>
  );

  return (
    <ErrorBoundary>
      {showSplash && (
        <WelcomeSplash onEnter={dismissSplash} styleLabel={weeklyStyle.label} />
      )}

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
          {/* Clean Top Navbar */}
          <header className="print:hidden sticky top-0 z-30 h-16 px-4 sm:px-8 flex items-center justify-between gap-4 bg-[var(--bg-canvas)]/90 backdrop-blur-md border-b border-[var(--border-line)]">
            <div className="flex items-center gap-3 min-w-0">
              <button
                onClick={() => setMobileMenuOpen(true)}
                aria-label="Open navigation menu"
                className="lg:hidden p-2 -ml-2 rounded-lg text-[var(--ink-muted)] hover:bg-[var(--bg-subtle)] cursor-pointer"
              >
                <Menu className="w-5 h-5" />
              </button>
              <button
                onClick={() => handleNavigate('home')}
                className="lg:hidden font-display font-semibold text-base text-[var(--ink-main)] whitespace-nowrap truncate cursor-pointer"
              >
                AL-Misbah Friends
              </button>
            </div>

            <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
              <ColorThemePicker
                accent={accentTheme}
                isDark={isDark}
                onChange={setAccentTheme}
              />

              <button
                onClick={() => setIsDark((prev) => !prev)}
                aria-label={isDark ? 'Switch to Day Mode' : 'Switch to Night Mode'}
                className="inline-flex items-center justify-center w-9 h-9 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-line)] text-[var(--ink-muted)] dark:text-[#E0A947] hover:border-[var(--accent-border)] transition-colors cursor-pointer"
              >
                {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              </button>

              {user && (
                <button
                  onClick={handleSignOut}
                  title="Sign out student account"
                  className="inline-flex items-center gap-1.5 h-9 px-3 text-xs font-medium rounded-xl border border-[var(--border-line)] text-[var(--ink-muted)] hover:text-[var(--ink-main)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">{user.displayName}</span>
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
          </header>

          {/* Page Viewport */}
          <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-8 pt-6 sm:pt-8 print:max-w-none print:p-0">
            {pendingLoginRole ? (
              <RoleLoginPage
                role={pendingLoginRole}
                onSuccess={handleRoleLoginSuccess}
                onCancel={() => setPendingLoginRole(null)}
              />
            ) : (
              <>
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
                    selectedClubId={selectedClubId}
                    onSelectClub={setSelectedClubId}
                    onSelectPerson={handleSelectPersonByName}
                  />
                )}
                {route === 'announcements' && (
                  <AnnouncementsPage
                    announcements={classData.announcements}
                    clubs={classData.clubs}
                  />
                )}
                {route === 'results' && (
                  <ResultsPage
                    results={classData.results}
                    clubs={classData.clubs}
                    students={classData.students}
                    periods={classData.periods}
                    onSelectPerson={handleSelectPersonByName}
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
                {route === 'admin' && (
                  <AdminPage
                    data={classData}
                    session={roleAuth?.role === 'admin' ? roleAuth : null}
                    onUpdateSection={handleUpdateSection}
                    onRequestLogin={() => setPendingLoginRole('admin')}
                    onLogout={handleLogoutRole}
                  />
                )}
              </>
            )}
          </main>
        </div>
      </div>
    </ErrorBoundary>
  );
}
