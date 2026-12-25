import {
  FileSpreadsheet,
  KeyRound,
  Lock,
  LogOut,
  Plus,
  Printer,
  Trash2,
  Unlock,
  Upload,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import * as XLSX from 'xlsx';
import { MediaFrame } from '../components/MediaFrame';
import {
  addAdminCredential,
  deleteAdminCredential,
  fetchAdminCredentials,
  saveClassSection,
  saveHighlights,
  saveOutreach,
  saveSiteConfig,
  updateAdminCredential,
  uploadGalleryMedia,
} from '../lib/api';
import {
  assignRanksWithTies,
  computeClubStandings,
  computeTopPerformers,
  getProgramClubPoints,
} from '../lib/scoring';
import type {
  Achievement,
  Announcement,
  ClassDataState,
  Club,
  CredentialSummary,
  GalleryItem,
  HighlightEntry,
  HousingEntry,
  LibraryCategory,
  LibraryItem,
  Member,
  OutreachEntry,
  PortalLoginRole,
  ResultPeriod,
  SiteConfig,
} from '../types';
import { HousingBoardPage } from './HousingBoardPage';
import { HousingPage } from './HousingPage';
import type { RoleSession } from './RoleLoginPage';

interface AdminPageProps {
  data: ClassDataState;
  session: RoleSession | null;
  onUpdateSection: <K extends keyof ClassDataState>(section: K, items: ClassDataState[K]) => void;
  onUpdateSiteConfig: (config: SiteConfig) => void;
  onRequestLogin: () => void;
  onLogout: () => void;
  activeTab?: AdminTab;
  onChangeTab?: (tab: AdminTab) => void;
  isDark?: boolean;
}

export type AdminTab =
  | 'branding'
  | 'clubs'
  | 'periods'
  | 'credentials'
  | 'reports'
  | 'core'
  | 'sub'
  | 'students'
  | 'results'
  | 'highlights'
  | 'outreach'
  | 'announcements'
  | 'library'
  | 'achievements'
  | 'gallery'
  | 'housing';

export const ADMIN_TABS: Array<{ id: AdminTab; label: string }> = [
  { id: 'branding', label: 'Home & Branding' },
  { id: 'housing', label: 'Housing Portal' },
  { id: 'clubs', label: 'Clubs' },
  { id: 'periods', label: 'Award Periods' },
  { id: 'credentials', label: 'Credentials' },
  { id: 'reports', label: 'Print & Excel CV' },
  { id: 'results', label: 'Results' },
  { id: 'highlights', label: 'Highlights' },
  { id: 'outreach', label: 'Outreach' },
  { id: 'core', label: 'Core Committee' },
  { id: 'sub', label: 'Sub Committee' },
  { id: 'students', label: 'Students' },
  { id: 'announcements', label: 'Announcements' },
  { id: 'library', label: 'Library' },
  { id: 'achievements', label: 'Achievements' },
  { id: 'gallery', label: 'Gallery' },
];

export function AdminPage({
  data,
  session,
  onUpdateSection,
  onUpdateSiteConfig,
  onRequestLogin,
  onLogout,
  activeTab,
  onChangeTab,
  isDark = false,
}: AdminPageProps) {
  const [internalTab, setInternalTab] = useState<AdminTab>('branding');
  const tab = activeTab ?? internalTab;
  const setTab = (next: AdminTab) => {
    setInternalTab(next);
    onChangeTab?.(next);
  };
  const [housingAdminMode, setHousingAdminMode] = useState<'pages' | 'manage'>('pages');
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [saving, setSaving] = useState(false);

  // Home & Branding (siteConfig) draft
  const [brandingDraft, setBrandingDraft] = useState<SiteConfig>({
    logoUrl: data.siteConfig?.logoUrl || '',
    heroImageUrl: data.siteConfig?.heroImageUrl || '',
    chronicleImageUrl: data.siteConfig?.chronicleImageUrl || '',
    homeTitle: data.siteConfig?.homeTitle || '',
    homeTagline: data.siteConfig?.homeTagline || '',
    homeDescription: data.siteConfig?.homeDescription || '',
    housingLocked: data.siteConfig?.housingLocked !== false,
    housingMessage: data.siteConfig?.housingMessage || '',
  });

  useEffect(() => {
    setBrandingDraft({
      logoUrl: data.siteConfig?.logoUrl || '',
      heroImageUrl: data.siteConfig?.heroImageUrl || '',
      chronicleImageUrl: data.siteConfig?.chronicleImageUrl || '',
      homeTitle: data.siteConfig?.homeTitle || '',
      homeTagline: data.siteConfig?.homeTagline || '',
      homeDescription: data.siteConfig?.homeDescription || '',
      housingLocked: data.siteConfig?.housingLocked !== false,
      housingMessage: data.siteConfig?.housingMessage || '',
    });
  }, [data.siteConfig]);

  // Selected club detail view inside Admin > Clubs
  const [inspectedClubId, setInspectedClubId] = useState<string>(data.clubs[0]?.id || '');

  // Credentials state (default to 'all' so Admin sees & edits every account at once)
  const [credentials, setCredentials] = useState<CredentialSummary[]>([]);
  const [credRoleFilter, setCredRoleFilter] = useState<'all' | PortalLoginRole>('all');
  const [newCredRole, setNewCredRole] = useState<PortalLoginRole>('admin');
  const [newCredUser, setNewCredUser] = useState('');
  const [newCredPass, setNewCredPass] = useState('');
  const [newCredClubId, setNewCredClubId] = useState(data.clubs[0]?.id || '');
  const [newCredLabel, setNewCredLabel] = useState('');
  const [editingCredId, setEditingCredId] = useState<string | null>(null);
  const [editCredUser, setEditCredUser] = useState('');
  const [editCredPass, setEditCredPass] = useState('');

  // Print & Excel report filters
  const [reportPeriodId, setReportPeriodId] = useState<string>(
    data.periods.find((p) => p.kind === 'active')?.id || 'all'
  );
  const [reportClubId, setReportClubId] = useState<string>('all');

  // Club add/edit form
  const [clubFormId, setClubFormId] = useState<string | null>(null);
  const [clubName, setClubName] = useState('');
  const [clubShort, setClubShort] = useState('');
  const [clubTagline, setClubTagline] = useState('');
  const [clubDesc, setClubDesc] = useState('');
  const [clubChair, setClubChair] = useState('');
  const [clubChairAvatar, setClubChairAvatar] = useState('');
  const [clubConvener, setClubConvener] = useState('');
  const [clubConvenerAvatar, setClubConvenerAvatar] = useState('');

  // Member add/edit form (core / sub / students)
  const [memberFormId, setMemberFormId] = useState<string | null>(null);
  const [memberName, setMemberName] = useState('');
  const [memberAdNo, setMemberAdNo] = useState('');
  const [memberRole, setMemberRole] = useState('');
  const [memberAbout, setMemberAbout] = useState('');
  const [memberAddress, setMemberAddress] = useState('');
  const [memberExpertise, setMemberExpertise] = useState('');
  const [memberAvatar, setMemberAvatar] = useState('');
  const [memberEmail, setMemberEmail] = useState('');
  const [memberPhone, setMemberPhone] = useState('');

  // Announcement form
  const [annTitle, setAnnTitle] = useState('');
  const [annClubId, setAnnClubId] = useState(data.clubs[0]?.id || '');
  const [annDate, setAnnDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [annVenue, setAnnVenue] = useState('');
  const [annCat, setAnnCat] = useState('Literary');
  const [annDesc, setAnnDesc] = useState('');
  const [annImg, setAnnImg] = useState('');

  // Library form
  const [libTitle, setLibTitle] = useState('');
  const [libAuthor, setLibAuthor] = useState('');
  const [libCat, setLibCat] = useState<LibraryCategory>('Articles');
  const [libYear, setLibYear] = useState('2026');
  const [libSummary, setLibSummary] = useState('');
  const [libContent, setLibContent] = useState('');
  const [libUrl, setLibUrl] = useState('');

  // Housing form
  const [hsUnit, setHsUnit] = useState('');
  const [hsResident, setHsResident] = useState('');
  const [hsRole, setHsRole] = useState('');
  const [hsContact, setHsContact] = useState('');
  const [hsDesc, setHsDesc] = useState('');
  const [hsImg, setHsImg] = useState('');

  // Achievement form
  const [achTitle, setAchTitle] = useState('');
  const [achDate, setAchDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [achType, setAchType] = useState('First Place');
  const [achDesc, setAchDesc] = useState('');
  const [achImg, setAchImg] = useState('');

  // Gallery form
  const [galTitle, setGalTitle] = useState('');
  const [galCaption, setGalCaption] = useState('');
  const [galDate, setGalDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [galUrl, setGalUrl] = useState('');
  const [galType, setGalType] = useState<'photo' | 'video'>('photo');

  // Highlights / Outreach quick add
  const [hlProg, setHlProg] = useState('');
  const [hlStudent, setHlStudent] = useState(data.students[0]?.name || '');
  const [hlDate, setHlDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [hlPrize, setHlPrize] = useState('');
  const [hlPoints, setHlPoints] = useState(20);
  const [hlPoster, setHlPoster] = useState('');

  const [outStudent, setOutStudent] = useState(data.students[0]?.name || '');
  const [outTopic, setOutTopic] = useState('');
  const [outPlatform, setOutPlatform] = useState('');
  const [outType, setOutType] = useState('Article');
  const [outDate, setOutDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [outPoints, setOutPoints] = useState(10);
  const [outImg, setOutImg] = useState('');

  // Periods local editor
  const [periodsDraft, setPeriodsDraft] = useState<ResultPeriod[]>(data.periods);

  useEffect(() => {
    setPeriodsDraft(data.periods);
  }, [data.periods]);

  useEffect(() => {
    if (session?.role === 'admin' && session.token) {
      fetchAdminCredentials(session.token)
        .then(setCredentials)
        .catch(() => undefined);
    }
  }, [session]);

  const clubMap = useMemo(() => new Map(data.clubs.map((c) => [c.id, c.name])), [data.clubs]);
  const studentNames = useMemo(
    () => Array.from(new Set(data.students.map((s) => s.name.trim().toUpperCase()))).sort(),
    [data.students]
  );

  if (!session || session.role !== 'admin') {
    return (
      <div className="max-w-md mx-auto py-16 text-center bg-[var(--bg-surface)] border border-[var(--border-line)] rounded-3xl p-8 space-y-4">
        <KeyRound className="w-8 h-8 mx-auto text-[var(--accent-bright)]" />
        <h1 className="font-display text-2xl font-semibold text-[var(--ink-main)]">
          Admin Access Required
        </h1>
        <p className="text-sm text-[var(--ink-muted)]">
          Sign in through the top-right Portal Login menu to manage clubs, credentials, periods, printable reports, and Excel CV exports.
        </p>
        <button
          onClick={onRequestLogin}
          className="px-5 py-2.5 text-sm font-medium rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white cursor-pointer"
        >
          Go to Admin Login
        </button>
      </div>
    );
  }

  const adminToken = session.token;

  const notify = (msg: string) => {
    setErrorMsg('');
    setStatusMsg(msg);
  };

  const fail = (err: unknown) => {
    setStatusMsg('');
    setErrorMsg(err instanceof Error ? err.message : 'Action failed.');
  };

  const persistSection = async <K extends keyof ClassDataState>(
    section: K,
    items: ClassDataState[K],
    msg: string
  ) => {
    setSaving(true);
    try {
      await saveClassSection(section, items, adminToken);
      onUpdateSection(section, items);
      notify(msg);
    } catch (err) {
      fail(err);
    } finally {
      setSaving(false);
    }
  };

  const handleUploadAsset = async (file: File | null, onUrl: (url: string, mediaType?: 'photo' | 'video') => void) => {
    if (!file) return;
    setSaving(true);
    try {
      const up = await uploadGalleryMedia(file, adminToken);
      onUrl(up.url, up.mediaType);
      notify('Media uploaded successfully.');
    } catch (err) {
      fail(err);
    } finally {
      setSaving(false);
    }
  };

  // Club save
  const handleSaveClub = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = clubName.trim().toUpperCase();
    if (!cleanName) return;
    const existing = data.clubs.find((c) => c.id === clubFormId);
    const club: Club = {
      id: clubFormId || `club-${Date.now()}`,
      name: cleanName,
      shortName: (clubShort.trim() || cleanName.split(' ')[0]).toUpperCase(),
      tagline: clubTagline.trim() || 'AL-Misbah Friends Fellowship Wing',
      description: clubDesc.trim() || 'Student-led wing conducting programs and competitions.',
      chairmanName: (clubChair.trim() || existing?.chairmanName || 'CHAIRMAN').toUpperCase(),
      chairmanAdNo: existing?.chairmanAdNo || '',
      chairmanAvatar: clubChairAvatar.trim() || undefined,
      convenerName: (clubConvener.trim() || existing?.convenerName || 'CONVENER').toUpperCase(),
      convenerAdNo: existing?.convenerAdNo || '',
      convenerAvatar: clubConvenerAvatar.trim() || undefined,
      points: existing?.points || 0,
      accentColor: existing?.accentColor || '#0F5132',
    };
    const next = clubFormId
      ? data.clubs.map((c) => (c.id === clubFormId ? club : c))
      : [...data.clubs, club];
    await persistSection('clubs', next, clubFormId ? 'Club updated.' : 'Club added.');
    setClubFormId(null);
    setClubName('');
    setClubShort('');
    setClubTagline('');
    setClubDesc('');
    setClubChair('');
    setClubChairAvatar('');
    setClubConvener('');
    setClubConvenerAvatar('');
    setInspectedClubId(club.id);
  };

  const handleDeleteClub = async (clubId: string) => {
    const next = data.clubs.filter((c) => c.id !== clubId);
    await persistSection('clubs', next, 'Club deleted.');
  };

  // Member save for core/sub/students
  const handleSaveMember = async (
    e: React.FormEvent,
    section: 'coreCommittee' | 'subCommittee' | 'students',
    tier: 'core' | 'sub' | 'student'
  ) => {
    e.preventDefault();
    const list = data[section];
    const m: Member = {
      id: memberFormId || `${tier}-${Date.now()}`,
      name: memberName.trim().toUpperCase(),
      adNo: memberAdNo.trim().toUpperCase() || 'AMF-0000',
      role: memberRole.trim() || (tier === 'student' ? 'Student' : 'Member'),
      tier,
      about: memberAbout.trim() || 'Active member of AL-Misbah Friends.',
      address: memberAddress.trim() || 'Campus Residence',
      expertise: memberExpertise.trim(),
      avatarUrl: memberAvatar.trim() || undefined,
      email: memberEmail.trim() || undefined,
      phone: memberPhone.trim() || undefined,
    };
    const next = memberFormId ? list.map((x) => (x.id === memberFormId ? m : x)) : [m, ...list];
    await persistSection(section, next, memberFormId ? 'Profile updated.' : 'Profile added.');
    setMemberFormId(null);
    setMemberName('');
    setMemberAdNo('');
    setMemberRole('');
    setMemberAbout('');
    setMemberAddress('');
    setMemberExpertise('');
    setMemberAvatar('');
    setMemberEmail('');
    setMemberPhone('');
  };

  // Credential CRUD
  const handleAddCred = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const updated = await addAdminCredential(adminToken, {
        role: newCredRole,
        username: newCredUser.trim(),
        password: newCredPass,
        clubId: newCredRole === 'club' ? newCredClubId : undefined,
        label: newCredLabel.trim() || undefined,
      });
      setCredentials(updated);
      setNewCredUser('');
      setNewCredPass('');
      setNewCredLabel('');
      notify('Account credential created (password securely hashed).');
    } catch (err) {
      fail(err);
    } finally {
      setSaving(false);
    }
  };

  const handleUpdateCred = async (id: string) => {
    setSaving(true);
    try {
      const updated = await updateAdminCredential(adminToken, id, {
        username: editCredUser.trim() || undefined,
        password: editCredPass || undefined,
      });
      setCredentials(updated);
      setEditingCredId(null);
      setEditCredPass('');
      notify('Credential updated.');
    } catch (err) {
      fail(err);
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteCred = async (id: string) => {
    setSaving(true);
    try {
      const updated = await deleteAdminCredential(adminToken, id);
      setCredentials(updated);
      notify('Credential deleted.');
    } catch (err) {
      fail(err);
    } finally {
      setSaving(false);
    }
  };

  // Report computations
  const filteredReportResults = useMemo(() => {
    return [...data.results]
      .sort((a, b) => b.date.localeCompare(a.date))
      .filter((r) => {
        if (reportPeriodId !== 'all' && r.periodId !== reportPeriodId) return false;
        if (reportClubId !== 'all' && r.clubId !== reportClubId) return false;
        return true;
      });
  }, [data.results, reportPeriodId, reportClubId]);

  const reportPeriodObj = data.periods.find((p) => p.id === reportPeriodId);
  const reportTotalPoints = filteredReportResults.reduce((sum, r) => sum + getProgramClubPoints(r), 0);

  const handleExportExcelCV = () => {
    const standings = computeClubStandings(
      data.clubs,
      data.results,
      reportPeriodId === 'all' ? undefined : reportPeriodId
    );
    const performers = computeTopPerformers(data.results, data.highlights, data.outreach);

    // 1. Student Combined CV Sheet
    const cvRows = performers.map((p, idx) => ({
      Rank: idx + 1,
      'Student Name': p.studentName,
      'Total Events': p.eventCount,
      'Total Points': p.totalPoints,
      'Average Score': p.averageScore,
      'Club Wins': data.results.reduce((acc, r) => {
        const ranked = assignRanksWithTies(r.entries || []);
        const hit = ranked.find((e) => e.studentName.trim().toUpperCase() === p.studentName && e.rank && e.rank <= 3);
        return hit ? acc + 1 : acc;
      }, 0),
      Highlights: data.highlights.filter((h) => h.studentName.trim().toUpperCase() === p.studentName).length,
      'Outreach Published': data.outreach.filter((o) => o.studentName.trim().toUpperCase() === p.studentName).length,
    }));

    // 2. Club Results Sheet
    const clubResultRows: Array<Record<string, string | number>> = [];
    for (const r of filteredReportResults) {
      const ranked = assignRanksWithTies(r.entries || []);
      const cName = clubMap.get(r.clubId) || 'Club';
      const pName = data.periods.find((p) => p.id === r.periodId)?.name || 'Period';
      if (ranked.length === 0) {
        clubResultRows.push({
          Period: pName,
          Club: cName,
          Program: r.programName,
          Date: r.date,
          'Conducted By': r.conductedBy || '',
          Poster: r.posterUrl ? 'Yes (8 pts)' : 'No (5 pts)',
          Student: '',
          Marks: '',
          Total: '',
          Grade: '',
          Rank: '',
        });
      } else {
        for (const en of ranked) {
          clubResultRows.push({
            Period: pName,
            Club: cName,
            Program: r.programName,
            Date: r.date,
            'Conducted By': r.conductedBy || '',
            Poster: r.posterUrl ? 'Yes (8 pts)' : 'No (5 pts)',
            Student: en.studentName,
            Marks: en.marks ?? '',
            Total: en.totalMarks ?? '',
            Grade: en.grade || '',
            Rank: en.rank ?? '',
          });
        }
      }
    }

    // 3. Club Standings Sheet
    const standingRows = standings.map((s, idx) => ({
      Rank: idx + 1,
      Club: s.club.name,
      'Programs Conducted': s.programCount,
      'With Poster (8 pts)': s.posterCount,
      'Total Award Points': s.totalPoints,
    }));

    // 4. Highlights Sheet
    const highlightRows = data.highlights.map((h) => ({
      Program: h.programName,
      Student: h.studentName,
      Date: h.date,
      Prize: h.prize,
      Points: h.points,
      Notes: h.notes || '',
    }));

    // 5. Outreach Sheet
    const outreachRows = data.outreach.map((o) => ({
      Student: o.studentName,
      Date: o.date,
      Topic: o.topic,
      Platform: o.platform,
      Type: o.workType,
      Points: o.points,
      Link: o.linkUrl || '',
    }));

    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(cvRows), 'Student CV Summary');
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(standingRows), 'Club Standings');
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(clubResultRows), 'Club Results');
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(highlightRows), 'Highlights');
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(outreachRows), 'Outreach Published');
    XLSX.writeFile(wb, `AL_Misbah_Friends_Student_CV_${new Date().toISOString().slice(0, 10)}.xlsx`);
    notify('Excel CV Workbook downloaded.');
  };

  const renderMemberManager = (
    section: 'coreCommittee' | 'subCommittee' | 'students',
    tier: 'core' | 'sub' | 'student',
    title: string
  ) => {
    const list = data[section];
    return (
      <div className="space-y-6">
        <form
          onSubmit={(e) => handleSaveMember(e, section, tier)}
          className="rounded-2xl bg-[var(--bg-canvas)] border border-[var(--border-line)] p-5 space-y-4"
        >
          <h3 className="font-display text-lg font-semibold text-[var(--ink-main)]">
            {memberFormId ? `Edit ${title}` : `Add ${title}`}
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            <input required value={memberName} onChange={(e) => setMemberName(e.target.value)} placeholder="FULL NAME" className="px-3 py-2 text-sm uppercase rounded-xl bg-[var(--bg-surface)] border border-[var(--border-line)]" />
            <input value={memberAdNo} onChange={(e) => setMemberAdNo(e.target.value)} placeholder="Ad. No. (AMF-2401)" className="px-3 py-2 text-sm font-mono rounded-xl bg-[var(--bg-surface)] border border-[var(--border-line)]" />
            <input value={memberRole} onChange={(e) => setMemberRole(e.target.value)} placeholder="Role / Designation" className="px-3 py-2 text-sm rounded-xl bg-[var(--bg-surface)] border border-[var(--border-line)]" />
            <input value={memberAddress} onChange={(e) => setMemberAddress(e.target.value)} placeholder="Address" className="px-3 py-2 text-sm rounded-xl bg-[var(--bg-surface)] border border-[var(--border-line)]" />
            <input value={memberExpertise} onChange={(e) => setMemberExpertise(e.target.value)} placeholder="Expertise / Skills" className="px-3 py-2 text-sm rounded-xl bg-[var(--bg-surface)] border border-[var(--border-line)]" />
            <input type="email" value={memberEmail} onChange={(e) => setMemberEmail(e.target.value)} placeholder="Email (Optional)" className="px-3 py-2 text-sm rounded-xl bg-[var(--bg-surface)] border border-[var(--border-line)]" />
            <input type="tel" value={memberPhone} onChange={(e) => setMemberPhone(e.target.value)} placeholder="Phone No. (Optional)" className="px-3 py-2 text-sm rounded-xl bg-[var(--bg-surface)] border border-[var(--border-line)]" />
            <div className="flex gap-2">
              <input value={memberAvatar} onChange={(e) => setMemberAvatar(e.target.value)} placeholder="Photo URL" className="flex-1 px-3 py-2 text-sm rounded-xl bg-[var(--bg-surface)] border border-[var(--border-line)]" />
              <label className="inline-flex items-center px-3 py-2 text-xs font-medium rounded-xl border border-[var(--border-line)] bg-[var(--bg-surface)] cursor-pointer shrink-0">
                <Upload className="w-3.5 h-3.5" />
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => handleUploadAsset(e.target.files?.[0] || null, (url) => setMemberAvatar(url))}
                />
              </label>
            </div>
          </div>
          <textarea rows={2} value={memberAbout} onChange={(e) => setMemberAbout(e.target.value)} placeholder="Short bio" className="w-full px-3 py-2 text-sm rounded-xl bg-[var(--bg-surface)] border border-[var(--border-line)]" />
          <div className="flex justify-end gap-2">
            {memberFormId && (
              <button type="button" onClick={() => setMemberFormId(null)} className="px-3 py-1.5 text-xs rounded-lg border border-[var(--border-line)] cursor-pointer">
                Cancel
              </button>
            )}
            <button disabled={saving} type="submit" className="px-4 py-2 text-xs font-medium rounded-xl bg-[var(--accent)] text-white cursor-pointer">
              {memberFormId ? 'Update' : 'Add Member'}
            </button>
          </div>
        </form>

        <div className="max-h-96 overflow-y-auto space-y-2 pr-1">
          {list.map((m) => (
            <div key={m.id} className="flex items-center justify-between gap-3 p-3.5 rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-line)]">
              <div className="flex items-center gap-3 min-w-0">
                {m.avatarUrl ? (
                  <img src={m.avatarUrl} alt={m.name} referrerPolicy="no-referrer" className="w-9 h-9 rounded-full object-cover shrink-0" />
                ) : (
                  <div className="w-9 h-9 rounded-full bg-[var(--accent-soft)] text-[var(--accent-bright)] flex items-center justify-center text-xs font-bold shrink-0">
                    {m.name.slice(0, 2)}
                  </div>
                )}
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-[var(--ink-main)] truncate">{m.name}</div>
                  <div className="text-xs text-[var(--ink-muted)] truncate">{m.adNo} · {m.role}</div>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setMemberFormId(m.id);
                    setMemberName(m.name);
                    setMemberAdNo(m.adNo);
                    setMemberRole(m.role);
                    setMemberAbout(m.about);
                    setMemberAddress(m.address);
                    setMemberExpertise(m.expertise);
                    setMemberAvatar(m.avatarUrl || '');
                    setMemberEmail(m.email || '');
                    setMemberPhone(m.phone || '');
                  }}
                  className="px-2.5 py-1 text-xs rounded-lg border border-[var(--border-line)] cursor-pointer"
                >
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() => persistSection(section, list.filter((x) => x.id !== m.id), 'Removed.')}
                  className="p-1.5 text-red-500 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  };

  const inspectedClub = data.clubs.find((c) => c.id === inspectedClubId) || data.clubs[0];
  const inspectedClubResults = inspectedClub
    ? data.results.filter((r) => r.clubId === inspectedClub.id).sort((a, b) => b.date.localeCompare(a.date))
    : [];
  const inspectedClubPoints = inspectedClubResults.reduce((sum, r) => sum + getProgramClubPoints(r), 0);

  return (
    <div className="space-y-6 pb-16">
      {/* Header (hidden when printing A4 report) */}
      <div className="print:hidden rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-line)] p-6 sm:p-7 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="text-xs font-mono uppercase tracking-wider text-[var(--accent-bright)] mb-1">
            Admin Console · {session.username}
          </div>
          <h1 className="font-display text-3xl font-semibold text-[var(--ink-main)]">
            Portal Administration
          </h1>
        </div>
        <button
          onClick={onLogout}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-xl border border-[var(--border-line)] text-red-600 dark:text-red-400 cursor-pointer"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>Sign Out</span>
        </button>
      </div>

      {/* Active Admin Section Heading (tabs live in the left sidebar) */}
      <div className="print:hidden flex items-center justify-between gap-2 px-1">
        <div className="text-xs font-mono uppercase tracking-wider text-[var(--accent-bright)]">
          Section: {ADMIN_TABS.find((t) => t.id === tab)?.label || tab}
        </div>
      </div>

      {statusMsg && (
        <div className="print:hidden p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900 text-xs font-medium text-emerald-800 dark:text-emerald-300">
          {statusMsg}
        </div>
      )}
      {errorMsg && (
        <div className="print:hidden p-3.5 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-xs font-medium text-red-700 dark:text-red-300">
          {errorMsg}
        </div>
      )}

      {/* Main Content Card */}
      <section className="rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-line)] p-5 sm:p-7 print:border-0 print:p-0 print:bg-white">
        {/* 0. HOME & BRANDING */}
        {tab === 'branding' && (
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              setSaving(true);
              try {
                const saved = await saveSiteConfig(brandingDraft, adminToken);
                onUpdateSiteConfig(saved);
                notify('Home page logo, photos, and text updated.');
              } catch (err) {
                fail(err);
              } finally {
                setSaving(false);
              }
            }}
            className="space-y-6"
          >
            <div>
              <h2 className="font-display text-2xl font-semibold text-[var(--ink-main)]">
                Home Page Logo, Photos & Text
              </h2>
              <p className="text-xs text-[var(--ink-muted)] mt-1">
                Upload new images or paste URLs to update the logo, hero background photo, and courtyard showcase photo across the portal.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {/* Logo */}
              <div className="rounded-2xl bg-[var(--bg-canvas)] border border-[var(--border-line)] p-4 space-y-3">
                <div className="text-xs font-semibold text-[var(--ink-main)]">Class Logo</div>
                <div className="h-28 rounded-xl bg-[var(--bg-subtle)] border border-[var(--border-line)] flex items-center justify-center overflow-hidden">
                  {brandingDraft.logoUrl ? (
                    <img src={brandingDraft.logoUrl} alt="Logo preview" referrerPolicy="no-referrer" className="h-20 w-20 object-cover rounded-xl" />
                  ) : (
                    <span className="text-xs text-[var(--ink-muted)]">Default Lantern Logo</span>
                  )}
                </div>
                <div className="flex gap-2">
                  <input
                    value={brandingDraft.logoUrl || ''}
                    onChange={(e) => setBrandingDraft((prev) => ({ ...prev, logoUrl: e.target.value }))}
                    placeholder="Logo URL"
                    className="flex-1 min-w-0 px-3 py-2 text-xs rounded-xl bg-[var(--bg-surface)] border border-[var(--border-line)]"
                  />
                  <label className="inline-flex items-center px-3 py-2 text-xs font-medium rounded-xl border border-[var(--border-line)] bg-[var(--bg-surface)] cursor-pointer shrink-0">
                    <Upload className="w-3.5 h-3.5" />
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) =>
                        handleUploadAsset(e.target.files?.[0] || null, (url) =>
                          setBrandingDraft((prev) => ({ ...prev, logoUrl: url }))
                        )
                      }
                    />
                  </label>
                </div>
                {brandingDraft.logoUrl && (
                  <button
                    type="button"
                    onClick={() => setBrandingDraft((prev) => ({ ...prev, logoUrl: '' }))}
                    className="text-[11px] text-red-500 hover:underline cursor-pointer"
                  >
                    Reset to default logo
                  </button>
                )}
              </div>

              {/* Hero Background */}
              <div className="rounded-2xl bg-[var(--bg-canvas)] border border-[var(--border-line)] p-4 space-y-3">
                <div className="text-xs font-semibold text-[var(--ink-main)]">Hero Background Photo</div>
                <div className="h-28 rounded-xl bg-[var(--bg-subtle)] border border-[var(--border-line)] overflow-hidden flex items-center justify-center">
                  {brandingDraft.heroImageUrl ? (
                    <img src={brandingDraft.heroImageUrl} alt="Hero preview" referrerPolicy="no-referrer" className="w-full h-full object-cover" />
                  ) : (
                    <span className="text-xs text-[var(--ink-muted)]">Default Hero Photo</span>
                  )}
                </div>
                <div className="flex gap-2">
                  <input
                    value={brandingDraft.heroImageUrl || ''}
                    onChange={(e) => setBrandingDraft((prev) => ({ ...prev, heroImageUrl: e.target.value }))}
                    placeholder="Hero photo URL"
                    className="flex-1 min-w-0 px-3 py-2 text-xs rounded-xl bg-[var(--bg-surface)] border border-[var(--border-line)]"
                  />
                  <label className="inline-flex items-center px-3 py-2 text-xs font-medium rounded-xl border border-[var(--border-line)] bg-[var(--bg-surface)] cursor-pointer shrink-0">
                    <Upload className="w-3.5 h-3.5" />
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) =>
                        handleUploadAsset(e.target.files?.[0] || null, (url) =>
                          setBrandingDraft((prev) => ({ ...prev, heroImageUrl: url }))
                        )
                      }
                    />
                  </label>
                </div>
                {brandingDraft.heroImageUrl && (
                  <button
                    type="button"
                    onClick={() => setBrandingDraft((prev) => ({ ...prev, heroImageUrl: '' }))}
                    className="text-[11px] text-red-500 hover:underline cursor-pointer"
                  >
                    Reset to default hero photo
                  </button>
                )}
              </div>

              {/* Chronicle Courtyard Photo */}
              <div className="rounded-2xl bg-[var(--bg-canvas)] border border-[var(--border-line)] p-4 space-y-3">
                <div className="text-xs font-semibold text-[var(--ink-main)]">Chronicle Courtyard Photo</div>
                <div className="h-28 rounded-xl bg-[var(--bg-subtle)] border border-[var(--border-line)] overflow-hidden flex items-center justify-center">
                  {brandingDraft.chronicleImageUrl ? (
                    <img src={brandingDraft.chronicleImageUrl} alt="Chronicle preview" referrerPolicy="no-referrer" className="w-full h-full object-cover" />
                  ) : (
                    <span className="text-xs text-[var(--ink-muted)]">Default Courtyard Photo</span>
                  )}
                </div>
                <div className="flex gap-2">
                  <input
                    value={brandingDraft.chronicleImageUrl || ''}
                    onChange={(e) => setBrandingDraft((prev) => ({ ...prev, chronicleImageUrl: e.target.value }))}
                    placeholder="Courtyard photo URL"
                    className="flex-1 min-w-0 px-3 py-2 text-xs rounded-xl bg-[var(--bg-surface)] border border-[var(--border-line)]"
                  />
                  <label className="inline-flex items-center px-3 py-2 text-xs font-medium rounded-xl border border-[var(--border-line)] bg-[var(--bg-surface)] cursor-pointer shrink-0">
                    <Upload className="w-3.5 h-3.5" />
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) =>
                        handleUploadAsset(e.target.files?.[0] || null, (url) =>
                          setBrandingDraft((prev) => ({ ...prev, chronicleImageUrl: url }))
                        )
                      }
                    />
                  </label>
                </div>
                {brandingDraft.chronicleImageUrl && (
                  <button
                    type="button"
                    onClick={() => setBrandingDraft((prev) => ({ ...prev, chronicleImageUrl: '' }))}
                    className="text-[11px] text-red-500 hover:underline cursor-pointer"
                  >
                    Reset to default photo
                  </button>
                )}
              </div>
            </div>

            <div className="rounded-2xl bg-[var(--bg-canvas)] border border-[var(--border-line)] p-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-medium text-[var(--ink-muted)] mb-1">Home Title</label>
                <input
                  value={brandingDraft.homeTitle || ''}
                  onChange={(e) => setBrandingDraft((prev) => ({ ...prev, homeTitle: e.target.value }))}
                  placeholder="AL-MISBAH FRIENDS"
                  className="w-full px-3 py-2 text-xs rounded-xl bg-[var(--bg-surface)] border border-[var(--border-line)]"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-[var(--ink-muted)] mb-1">Tagline</label>
                <input
                  value={brandingDraft.homeTagline || ''}
                  onChange={(e) => setBrandingDraft((prev) => ({ ...prev, homeTagline: e.target.value }))}
                  placeholder="Illumination in Knowledge, Grace in Brotherhood"
                  className="w-full px-3 py-2 text-xs rounded-xl bg-[var(--bg-surface)] border border-[var(--border-line)]"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-[11px] font-medium text-[var(--ink-muted)] mb-1">Short Description</label>
                <textarea
                  rows={2}
                  value={brandingDraft.homeDescription || ''}
                  onChange={(e) => setBrandingDraft((prev) => ({ ...prev, homeDescription: e.target.value }))}
                  placeholder="Brief class welcome paragraph..."
                  className="w-full px-3 py-2 text-xs rounded-xl bg-[var(--bg-surface)] border border-[var(--border-line)]"
                />
              </div>
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={saving}
                className="px-5 py-2.5 text-sm font-medium rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white cursor-pointer"
              >
                {saving ? 'Saving...' : 'Save Home & Branding'}
              </button>
            </div>
          </form>
        )}

        {/* 1. CLUBS */}
        {tab === 'clubs' && (
          <div className="space-y-6">
            <form onSubmit={handleSaveClub} className="rounded-2xl bg-[var(--bg-canvas)] border border-[var(--border-line)] p-5 space-y-3">
              <h2 className="font-display text-lg font-semibold text-[var(--ink-main)]">
                {clubFormId ? 'Rename / Edit Club' : 'Add New Club'}
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                <input required value={clubName} onChange={(e) => setClubName(e.target.value)} placeholder="CLUB NAME" className="px-3 py-2 text-sm uppercase rounded-xl bg-[var(--bg-surface)] border border-[var(--border-line)]" />
                <input value={clubShort} onChange={(e) => setClubShort(e.target.value)} placeholder="Short Label" className="px-3 py-2 text-sm uppercase rounded-xl bg-[var(--bg-surface)] border border-[var(--border-line)]" />
                <input value={clubTagline} onChange={(e) => setClubTagline(e.target.value)} placeholder="Tagline" className="px-3 py-2 text-sm rounded-xl bg-[var(--bg-surface)] border border-[var(--border-line)]" />
                <input value={clubChair} onChange={(e) => setClubChair(e.target.value)} placeholder="Chairman Name" className="px-3 py-2 text-sm uppercase rounded-xl bg-[var(--bg-surface)] border border-[var(--border-line)]" />
                <input value={clubConvener} onChange={(e) => setClubConvener(e.target.value)} placeholder="Convener Name" className="px-3 py-2 text-sm uppercase rounded-xl bg-[var(--bg-surface)] border border-[var(--border-line)]" />
                <input value={clubDesc} onChange={(e) => setClubDesc(e.target.value)} placeholder="Description" className="px-3 py-2 text-sm rounded-xl bg-[var(--bg-surface)] border border-[var(--border-line)]" />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                <div className="flex items-center gap-2">
                  {clubChairAvatar ? (
                    <img src={clubChairAvatar} alt="Chairman preview" referrerPolicy="no-referrer" className="w-9 h-9 rounded-full object-cover shrink-0 border border-[var(--border-line)]" />
                  ) : (
                    <div className="w-9 h-9 rounded-full bg-[var(--bg-subtle)] border border-[var(--border-line)] shrink-0 flex items-center justify-center text-[10px] text-[var(--ink-muted)]">CH</div>
                  )}
                  <input value={clubChairAvatar} onChange={(e) => setClubChairAvatar(e.target.value)} placeholder="Chairman Photo URL" className="flex-1 min-w-0 px-3 py-2 text-xs rounded-xl bg-[var(--bg-surface)] border border-[var(--border-line)]" />
                  <label className="inline-flex items-center px-3 py-2 text-xs font-medium rounded-xl border border-[var(--border-line)] bg-[var(--bg-surface)] cursor-pointer shrink-0">
                    <Upload className="w-3.5 h-3.5" />
                    <input type="file" accept="image/*" className="hidden" onChange={(e) => handleUploadAsset(e.target.files?.[0] || null, (url) => setClubChairAvatar(url))} />
                  </label>
                </div>

                <div className="flex items-center gap-2">
                  {clubConvenerAvatar ? (
                    <img src={clubConvenerAvatar} alt="Convener preview" referrerPolicy="no-referrer" className="w-9 h-9 rounded-full object-cover shrink-0 border border-[var(--border-line)]" />
                  ) : (
                    <div className="w-9 h-9 rounded-full bg-[var(--bg-subtle)] border border-[var(--border-line)] shrink-0 flex items-center justify-center text-[10px] text-[var(--ink-muted)]">CV</div>
                  )}
                  <input value={clubConvenerAvatar} onChange={(e) => setClubConvenerAvatar(e.target.value)} placeholder="Convener Photo URL" className="flex-1 min-w-0 px-3 py-2 text-xs rounded-xl bg-[var(--bg-surface)] border border-[var(--border-line)]" />
                  <label className="inline-flex items-center px-3 py-2 text-xs font-medium rounded-xl border border-[var(--border-line)] bg-[var(--bg-surface)] cursor-pointer shrink-0">
                    <Upload className="w-3.5 h-3.5" />
                    <input type="file" accept="image/*" className="hidden" onChange={(e) => handleUploadAsset(e.target.files?.[0] || null, (url) => setClubConvenerAvatar(url))} />
                  </label>
                </div>
              </div>

              <div className="flex justify-end gap-2">
                {clubFormId && (
                  <button
                    type="button"
                    onClick={() => {
                      setClubFormId(null);
                      setClubName('');
                      setClubShort('');
                      setClubTagline('');
                      setClubDesc('');
                      setClubChair('');
                      setClubChairAvatar('');
                      setClubConvener('');
                      setClubConvenerAvatar('');
                    }}
                    className="px-3 py-1.5 text-xs rounded-lg border border-[var(--border-line)] cursor-pointer"
                  >
                    Cancel
                  </button>
                )}
                <button disabled={saving} type="submit" className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-xl bg-[var(--accent)] text-white cursor-pointer">
                  <Plus className="w-3.5 h-3.5" />
                  <span>{clubFormId ? 'Save Club' : 'Add Club'}</span>
                </button>
              </div>
            </form>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              {/* Club Selector List */}
              <div className="lg:col-span-5 space-y-2 max-h-96 overflow-y-auto pr-1">
                {data.clubs.map((c) => {
                  const count = data.results.filter((r) => r.clubId === c.id).length;
                  const pts = data.results
                    .filter((r) => r.clubId === c.id)
                    .reduce((s, r) => s + getProgramClubPoints(r), 0);
                  const active = inspectedClub?.id === c.id;
                  return (
                    <div
                      key={c.id}
                      onClick={() => setInspectedClubId(c.id)}
                      className={`p-3.5 rounded-xl border cursor-pointer transition-colors ${
                        active
                          ? 'bg-[var(--accent-soft)] border-[var(--accent-border)]'
                          : 'bg-[var(--bg-canvas)] border-[var(--border-line)]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="font-semibold text-sm text-[var(--ink-main)]">{c.name}</div>
                        <span className="font-mono text-xs font-semibold text-[var(--accent-bright)]">{pts} pts</span>
                      </div>
                      <div className="flex items-center justify-between gap-2 mt-1 text-xs text-[var(--ink-muted)]">
                        <span>{count} program(s)</span>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setClubFormId(c.id);
                              setClubName(c.name);
                              setClubShort(c.shortName);
                              setClubTagline(c.tagline);
                              setClubDesc(c.description);
                              setClubChair(c.chairmanName);
                              setClubChairAvatar(c.chairmanAvatar || '');
                              setClubConvener(c.convenerName);
                              setClubConvenerAvatar(c.convenerAvatar || '');
                            }}
                            className="hover:underline text-[var(--ink-main)] cursor-pointer"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDeleteClub(c.id);
                            }}
                            className="text-red-500 hover:underline cursor-pointer"
                          >
                            Delete
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Inspected Club Programs & Total Points at Bottom */}
              <div className="lg:col-span-7 rounded-2xl bg-[var(--bg-canvas)] border border-[var(--border-line)] p-5 flex flex-col justify-between">
                <div>
                  <h3 className="font-display text-xl font-semibold text-[var(--ink-main)]">
                    {inspectedClub?.name} — Programs ({inspectedClubResults.length})
                  </h3>
                  <p className="text-xs text-[var(--ink-muted)] mt-0.5 mb-4">
                    5 pts per conducted program · 8 pts with poster uploaded.
                  </p>
                  <div className="max-h-60 overflow-y-auto space-y-2 pr-1">
                    {inspectedClubResults.length === 0 ? (
                      <p className="text-xs text-[var(--ink-muted)] py-6 text-center">No programs conducted yet.</p>
                    ) : (
                      inspectedClubResults.map((r) => {
                        const pts = getProgramClubPoints(r);
                        return (
                          <div key={r.id} className="flex items-center justify-between gap-3 p-3 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-line)] text-xs">
                            <div className="min-w-0">
                              <div className="font-semibold text-[var(--ink-main)] truncate">{r.programName}</div>
                              <div className="text-[var(--ink-muted)]">
                                {r.date} {r.conductedBy ? `· By ${r.conductedBy}` : ''}
                              </div>
                            </div>
                            <span className="font-mono font-semibold text-[var(--accent-bright)] shrink-0">
                              {pts === 8 ? 'Poster · 8 pts' : 'No Poster · 5 pts'}
                            </span>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
                <div className="mt-4 pt-3 border-t border-[var(--border-line)] flex items-center justify-between text-sm font-semibold">
                  <span className="text-[var(--ink-muted)]">Total Club Award Points</span>
                  <span className="font-display text-2xl text-[var(--accent-bright)] tabular-nums">
                    {inspectedClubPoints} pts
                  </span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* 2. TWO FIXED AWARD PERIODS */}
        {tab === 'periods' && (
          <div className="space-y-5">
            <div>
              <h2 className="font-display text-2xl font-semibold text-[var(--ink-main)]">
                Fixed Result & Award Periods
              </h2>
              <p className="text-xs text-[var(--ink-muted)] mt-1">
                Customize the Archive period and Active Best Club Award period dates below.
              </p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {periodsDraft.map((p, idx) => (
                <div key={p.id} className="rounded-2xl bg-[var(--bg-canvas)] border border-[var(--border-line)] p-5 space-y-3">
                  <div className="text-xs font-mono uppercase tracking-wider text-[var(--accent-bright)]">
                    {p.kind === 'active' ? 'Period 2 · Active Award Period' : 'Period 1 · Archive / Previous'}
                  </div>
                  <input
                    value={p.name}
                    onChange={(e) =>
                      setPeriodsDraft((prev) =>
                        prev.map((item, i) => (i === idx ? { ...item, name: e.target.value.toUpperCase() } : item))
                      )
                    }
                    className="w-full px-3.5 py-2 text-sm uppercase font-medium rounded-xl bg-[var(--bg-surface)] border border-[var(--border-line)]"
                  />
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] text-[var(--ink-muted)] mb-1">Start Date</label>
                      <input
                        type="date"
                        value={p.startDate}
                        onChange={(e) =>
                          setPeriodsDraft((prev) =>
                            prev.map((item, i) => (i === idx ? { ...item, startDate: e.target.value } : item))
                          )
                        }
                        className="w-full px-3 py-2 text-xs rounded-xl bg-[var(--bg-surface)] border border-[var(--border-line)]"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-[var(--ink-muted)] mb-1">End Date</label>
                      <input
                        type="date"
                        value={p.endDate}
                        onChange={(e) =>
                          setPeriodsDraft((prev) =>
                            prev.map((item, i) => (i === idx ? { ...item, endDate: e.target.value } : item))
                          )
                        }
                        className="w-full px-3 py-2 text-xs rounded-xl bg-[var(--bg-surface)] border border-[var(--border-line)]"
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
            <button
              type="button"
              disabled={saving}
              onClick={() => persistSection('periods', periodsDraft, 'Award periods saved.')}
              className="px-5 py-2.5 text-sm font-medium rounded-xl bg-[var(--accent)] text-white cursor-pointer"
            >
              Save Periods
            </button>
          </div>
        )}

        {/* 3. CREDENTIALS (masked ••••••) */}
        {tab === 'credentials' && (
          <div className="space-y-6">
            <form onSubmit={handleAddCred} className="rounded-2xl bg-[var(--bg-canvas)] border border-[var(--border-line)] p-5 space-y-3">
              <h2 className="font-display text-lg font-semibold text-[var(--ink-main)]">
                All Portal Accounts & Passwords
              </h2>
              <p className="text-xs text-[var(--ink-muted)]">
                Every portal username (Admin, Housing Admin, all Clubs, Highlights, Outreach) is listed below. Click Edit on any account to change its username or password immediately. Passwords are stored securely hashed on the server and masked as ••••••.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                <select
                  value={newCredRole}
                  onChange={(e) => setNewCredRole(e.target.value as PortalLoginRole)}
                  className="px-3 py-2 text-sm rounded-xl bg-[var(--bg-surface)] border border-[var(--border-line)]"
                >
                  <option value="admin">Admin</option>
                  <option value="club">Club</option>
                  <option value="highlights">Highlights</option>
                  <option value="outreach">Outreach</option>
                  <option value="housing">Housing Admin</option>
                </select>
                <input required value={newCredUser} onChange={(e) => setNewCredUser(e.target.value)} placeholder="Username" className="px-3 py-2 text-sm rounded-xl bg-[var(--bg-surface)] border border-[var(--border-line)]" />
                <input required type="password" minLength={4} value={newCredPass} onChange={(e) => setNewCredPass(e.target.value)} placeholder="Password" className="px-3 py-2 text-sm rounded-xl bg-[var(--bg-surface)] border border-[var(--border-line)]" />
                {newCredRole === 'club' ? (
                  <select
                    value={newCredClubId}
                    onChange={(e) => setNewCredClubId(e.target.value)}
                    className="px-3 py-2 text-sm rounded-xl bg-[var(--bg-surface)] border border-[var(--border-line)]"
                  >
                    {data.clubs.map((c) => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                ) : (
                  <input value={newCredLabel} onChange={(e) => setNewCredLabel(e.target.value)} placeholder="Display Label" className="px-3 py-2 text-sm rounded-xl bg-[var(--bg-surface)] border border-[var(--border-line)]" />
                )}
                <button disabled={saving} type="submit" className="px-4 py-2 text-xs font-medium rounded-xl bg-[var(--accent)] text-white cursor-pointer">
                  Create Account
                </button>
              </div>
            </form>

            <div className="flex flex-wrap gap-2">
              {(['all', 'admin', 'club', 'highlights', 'outreach', 'housing'] as const).map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setCredRoleFilter(r)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-lg capitalize cursor-pointer ${
                    credRoleFilter === r
                      ? 'bg-[var(--accent-soft)] text-[var(--accent-bright)]'
                      : 'bg-[var(--bg-canvas)] text-[var(--ink-muted)]'
                  }`}
                >
                  {r} ({r === 'all' ? credentials.length : credentials.filter((c) => c.role === r).length})
                </button>
              ))}
            </div>

            <div className="max-h-96 overflow-y-auto space-y-2 pr-1">
              {credentials
                .filter((c) => credRoleFilter === 'all' || c.role === credRoleFilter)
                .map((c) => (
                  <div key={c.id} className="p-3.5 rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-line)] flex flex-wrap items-center justify-between gap-3">
                    {editingCredId === c.id ? (
                      <div className="flex flex-wrap items-center gap-2 flex-1">
                        <input value={editCredUser} onChange={(e) => setEditCredUser(e.target.value)} className="px-2.5 py-1.5 text-xs rounded-lg bg-[var(--bg-surface)] border border-[var(--border-line)]" />
                        <input type="password" value={editCredPass} onChange={(e) => setEditCredPass(e.target.value)} placeholder="New password (optional)" className="px-2.5 py-1.5 text-xs rounded-lg bg-[var(--bg-surface)] border border-[var(--border-line)]" />
                        <button type="button" onClick={() => handleUpdateCred(c.id)} className="px-3 py-1.5 text-xs rounded-lg bg-[var(--accent)] text-white cursor-pointer">Save</button>
                        <button type="button" onClick={() => setEditingCredId(null)} className="px-2.5 py-1.5 text-xs rounded-lg border border-[var(--border-line)] cursor-pointer">Cancel</button>
                      </div>
                    ) : (
                      <>
                        <div>
                          <div className="flex flex-wrap items-center gap-2 text-sm font-semibold text-[var(--ink-main)]">
                            <span>{c.username}</span>
                            <span className="text-[10px] font-mono uppercase px-1.5 py-0.5 rounded bg-[var(--accent-soft)] text-[var(--accent-bright)]">
                              {c.role}
                            </span>
                            {c.clubId && (
                              <span className="text-xs font-normal text-[var(--accent-bright)]">
                                ({clubMap.get(c.clubId) || c.clubId})
                              </span>
                            )}
                          </div>
                          <div className="text-xs font-mono text-[var(--ink-muted)]">
                            Password: •••••• {c.label ? `· ${c.label}` : ''}
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingCredId(c.id);
                              setEditCredUser(c.username);
                              setEditCredPass('');
                            }}
                            className="px-2.5 py-1 text-xs rounded-lg border border-[var(--border-line)] cursor-pointer"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteCred(c.id)}
                            className="p-1.5 text-red-500 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                ))}
            </div>
          </div>
        )}

        {/* 4. PRINTABLE A4 SHEET & EXCEL CV EXPORT */}
        {tab === 'reports' && (
          <div className="space-y-6">
            <div className="print:hidden flex flex-wrap items-end justify-between gap-4">
              <div className="flex flex-wrap gap-3">
                <div>
                  <label className="block text-[11px] font-medium text-[var(--ink-muted)] mb-1">Period</label>
                  <select
                    value={reportPeriodId}
                    onChange={(e) => setReportPeriodId(e.target.value)}
                    className="px-3 py-2 text-xs rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-line)]"
                  >
                    <option value="all">All Periods</option>
                    {data.periods.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} ({p.startDate} → {p.endDate})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-[var(--ink-muted)] mb-1">Club</label>
                  <select
                    value={reportClubId}
                    onChange={(e) => setReportClubId(e.target.value)}
                    className="px-3 py-2 text-xs rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-line)]"
                  >
                    <option value="all">All Clubs</option>
                    {data.clubs.map((c) => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-xl border border-[var(--border-line)] bg-[var(--bg-canvas)] hover:border-[var(--accent-border)] cursor-pointer"
                >
                  <Printer className="w-4 h-4" />
                  <span>Print A4 Sheet</span>
                </button>
                <button
                  type="button"
                  onClick={handleExportExcelCV}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-xl bg-[var(--accent)] text-white cursor-pointer"
                >
                  <FileSpreadsheet className="w-4 h-4" />
                  <span>Download Excel CV (.xlsx)</span>
                </button>
              </div>
            </div>

            {/* A4 Printable Sheet */}
            <div className="print-sheet rounded-2xl border border-[var(--border-line)] bg-white text-black p-6 overflow-x-auto">
              <div className="text-center border-b-2 border-black pb-3 mb-4">
                <div className="font-display text-2xl font-bold tracking-wide uppercase">
                  AL-MISBAH FRIENDS · CLUB & PORTAL REPORT
                </div>
                <div className="text-xs mt-1">
                  {reportPeriodObj ? `${reportPeriodObj.name} (${reportPeriodObj.startDate} to ${reportPeriodObj.endDate})` : 'All Award Periods'}{' '}
                  · {reportClubId === 'all' ? 'All Clubs' : clubMap.get(reportClubId)}
                </div>
              </div>

              <table className="w-full border-collapse text-xs">
                <thead>
                  <tr className="bg-neutral-100">
                    <th className="border border-neutral-400 px-2 py-2 text-left">#</th>
                    <th className="border border-neutral-400 px-2 py-2 text-left">Program Name</th>
                    <th className="border border-neutral-400 px-2 py-2 text-left">Club</th>
                    <th className="border border-neutral-400 px-2 py-2 text-left">Date</th>
                    <th className="border border-neutral-400 px-2 py-2 text-left">Conducted By</th>
                    <th className="border border-neutral-400 px-2 py-2 text-center">Poster</th>
                    <th className="border border-neutral-400 px-2 py-2 text-right">Pts</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredReportResults.map((r, i) => {
                    const pts = getProgramClubPoints(r);
                    return (
                      <tr key={r.id}>
                        <td className="border border-neutral-300 px-2 py-1.5 font-mono">{i + 1}</td>
                        <td className="border border-neutral-300 px-2 py-1.5 font-medium">{r.programName}</td>
                        <td className="border border-neutral-300 px-2 py-1.5">{clubMap.get(r.clubId) || 'Club'}</td>
                        <td className="border border-neutral-300 px-2 py-1.5 font-mono">{r.date}</td>
                        <td className="border border-neutral-300 px-2 py-1.5">{r.conductedBy || '—'}</td>
                        <td className="border border-neutral-300 px-2 py-1.5 text-center">{r.posterUrl ? 'Yes' : 'No'}</td>
                        <td className="border border-neutral-300 px-2 py-1.5 text-right font-mono font-semibold">{pts}</td>
                      </tr>
                    );
                  })}
                  <tr className="bg-neutral-100 font-bold">
                    <td colSpan={6} className="border border-neutral-400 px-2 py-2 text-right">
                      Total Programs: {filteredReportResults.length} · Total Award Points
                    </td>
                    <td className="border border-neutral-400 px-2 py-2 text-right font-mono">
                      {reportTotalPoints}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* 5. RESULTS (Inspect/Delete) */}
        {tab === 'results' && (
          <div className="space-y-3">
            <h2 className="font-display text-xl font-semibold text-[var(--ink-main)]">
              All Published Club Results ({data.results.length})
            </h2>
            <div className="max-h-96 overflow-y-auto space-y-2 pr-1">
              {data.results.map((r) => (
                <div key={r.id} className="flex items-center justify-between gap-3 p-3.5 rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-line)] text-xs">
                  <div className="min-w-0">
                    <div className="font-semibold text-sm text-[var(--ink-main)] truncate">{r.programName}</div>
                    <div className="text-[var(--ink-muted)]">
                      {clubMap.get(r.clubId)} · {r.date} · {r.entries?.length || 0} entries · {getProgramClubPoints(r)} pts
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => persistSection('results', data.results.filter((x) => x.id !== r.id), 'Result deleted.')}
                    className="p-1.5 text-red-500 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 6. HIGHLIGHTS */}
        {tab === 'highlights' && (
          <div className="space-y-5">
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const entry: HighlightEntry = {
                  id: `hl-${Date.now()}`,
                  programName: hlProg.trim().toUpperCase(),
                  studentName: hlStudent.trim().toUpperCase(),
                  date: hlDate,
                  prize: hlPrize.trim(),
                  points: Number(hlPoints) || 20,
                  posterUrl: hlPoster.trim() || undefined,
                };
                const next = [entry, ...data.highlights];
                setSaving(true);
                try {
                  await saveHighlights(next, adminToken);
                  onUpdateSection('highlights', next);
                  setHlProg('');
                  setHlPrize('');
                  setHlPoster('');
                  notify('Highlight added.');
                } catch (err) {
                  fail(err);
                } finally {
                  setSaving(false);
                }
              }}
              className="rounded-2xl bg-[var(--bg-canvas)] border border-[var(--border-line)] p-4 space-y-3"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                <input required value={hlProg} onChange={(e) => setHlProg(e.target.value)} placeholder="PROGRAM NAME" className="px-3 py-2 text-xs uppercase rounded-xl bg-[var(--bg-surface)] border border-[var(--border-line)]" />
                <select value={hlStudent} onChange={(e) => setHlStudent(e.target.value)} className="px-3 py-2 text-xs rounded-xl bg-[var(--bg-surface)] border border-[var(--border-line)]">
                  {studentNames.map((n) => <option key={n} value={n}>{n}</option>)}
                </select>
                <input required value={hlPrize} onChange={(e) => setHlPrize(e.target.value)} placeholder="Prize" className="px-3 py-2 text-xs rounded-xl bg-[var(--bg-surface)] border border-[var(--border-line)]" />
                <input type="date" value={hlDate} onChange={(e) => setHlDate(e.target.value)} className="px-3 py-2 text-xs rounded-xl bg-[var(--bg-surface)] border border-[var(--border-line)]" />
                <input type="number" value={hlPoints} onChange={(e) => setHlPoints(Number(e.target.value))} placeholder="Points" className="px-3 py-2 text-xs rounded-xl bg-[var(--bg-surface)] border border-[var(--border-line)]" />
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {hlPoster && (
                  <img src={hlPoster} alt="Highlight preview" referrerPolicy="no-referrer" className="w-10 h-10 rounded-lg object-cover border border-[var(--border-line)]" />
                )}
                <input value={hlPoster} onChange={(e) => setHlPoster(e.target.value)} placeholder="Poster / Photo URL (optional)" className="flex-1 min-w-[180px] px-3 py-2 text-xs rounded-xl bg-[var(--bg-surface)] border border-[var(--border-line)]" />
                <label className="inline-flex items-center px-3 py-2 text-xs font-medium rounded-xl border border-[var(--border-line)] bg-[var(--bg-surface)] cursor-pointer shrink-0">
                  <Upload className="w-3.5 h-3.5 mr-1" /> Photo
                  <input type="file" accept="image/*" className="hidden" onChange={(e) => handleUploadAsset(e.target.files?.[0] || null, (url) => setHlPoster(url))} />
                </label>
                <button type="submit" disabled={saving} className="px-4 py-2 text-xs font-medium rounded-xl bg-[var(--accent)] text-white cursor-pointer">Add Highlight</button>
              </div>
            </form>
            <div className="max-h-80 overflow-y-auto space-y-2 pr-1">
              {data.highlights.map((h) => (
                <div key={h.id} className="flex items-center justify-between gap-3 p-3 rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-line)] text-xs">
                  <div className="flex items-center gap-3 min-w-0">
                    {h.posterUrl && (
                      <img src={h.posterUrl} alt={h.programName} referrerPolicy="no-referrer" className="w-10 h-10 rounded-lg object-cover shrink-0 border border-[var(--border-line)]" />
                    )}
                    <span className="truncate"><strong>{h.programName}</strong> — {h.studentName} ({h.prize}, +{h.points} pts)</span>
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      const next = data.highlights.filter((x) => x.id !== h.id);
                      await saveHighlights(next, adminToken);
                      onUpdateSection('highlights', next);
                      notify('Highlight deleted.');
                    }}
                    className="p-1 text-red-500 cursor-pointer shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 7. OUTREACH */}
        {tab === 'outreach' && (
          <div className="space-y-5">
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const entry: OutreachEntry = {
                  id: `out-${Date.now()}`,
                  studentName: outStudent.trim().toUpperCase(),
                  topic: outTopic.trim(),
                  platform: outPlatform.trim(),
                  workType: outType,
                  date: outDate,
                  points: Number(outPoints) || 10,
                  imageUrl: outImg.trim() || undefined,
                };
                const next = [entry, ...data.outreach];
                setSaving(true);
                try {
                  await saveOutreach(next, adminToken);
                  onUpdateSection('outreach', next);
                  setOutTopic('');
                  setOutPlatform('');
                  setOutImg('');
                  notify('Outreach entry added.');
                } catch (err) {
                  fail(err);
                } finally {
                  setSaving(false);
                }
              }}
              className="rounded-2xl bg-[var(--bg-canvas)] border border-[var(--border-line)] p-4 space-y-3"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2.5">
                <select value={outStudent} onChange={(e) => setOutStudent(e.target.value)} className="px-3 py-2 text-xs rounded-xl bg-[var(--bg-surface)] border border-[var(--border-line)]">
                  {studentNames.map((n) => <option key={n} value={n}>{n}</option>)}
                </select>
                <input required value={outTopic} onChange={(e) => setOutTopic(e.target.value)} placeholder="Topic" className="px-3 py-2 text-xs rounded-xl bg-[var(--bg-surface)] border border-[var(--border-line)]" />
                <input required value={outPlatform} onChange={(e) => setOutPlatform(e.target.value)} placeholder="Web / App" className="px-3 py-2 text-xs rounded-xl bg-[var(--bg-surface)] border border-[var(--border-line)]" />
                <input value={outType} onChange={(e) => setOutType(e.target.value)} placeholder="Poem/Article" className="px-3 py-2 text-xs rounded-xl bg-[var(--bg-surface)] border border-[var(--border-line)]" />
                <input type="date" value={outDate} onChange={(e) => setOutDate(e.target.value)} className="px-3 py-2 text-xs rounded-xl bg-[var(--bg-surface)] border border-[var(--border-line)]" />
                <input type="number" value={outPoints} onChange={(e) => setOutPoints(Number(e.target.value))} placeholder="Pts" className="px-3 py-2 text-xs rounded-xl bg-[var(--bg-surface)] border border-[var(--border-line)]" />
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {outImg && (
                  <img src={outImg} alt="Outreach preview" referrerPolicy="no-referrer" className="w-10 h-10 rounded-lg object-cover border border-[var(--border-line)]" />
                )}
                <input value={outImg} onChange={(e) => setOutImg(e.target.value)} placeholder="Photo URL (optional)" className="flex-1 min-w-[180px] px-3 py-2 text-xs rounded-xl bg-[var(--bg-surface)] border border-[var(--border-line)]" />
                <label className="inline-flex items-center px-3 py-2 text-xs font-medium rounded-xl border border-[var(--border-line)] bg-[var(--bg-surface)] cursor-pointer shrink-0">
                  <Upload className="w-3.5 h-3.5 mr-1" /> Photo
                  <input type="file" accept="image/*" className="hidden" onChange={(e) => handleUploadAsset(e.target.files?.[0] || null, (url) => setOutImg(url))} />
                </label>
                <button type="submit" disabled={saving} className="px-4 py-2 text-xs font-medium rounded-xl bg-[var(--accent)] text-white cursor-pointer">Add Outreach</button>
              </div>
            </form>
            <div className="max-h-80 overflow-y-auto space-y-2 pr-1">
              {data.outreach.map((o) => (
                <div key={o.id} className="flex items-center justify-between gap-3 p-3 rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-line)] text-xs">
                  <div className="flex items-center gap-3 min-w-0">
                    {o.imageUrl && (
                      <img src={o.imageUrl} alt={o.topic} referrerPolicy="no-referrer" className="w-10 h-10 rounded-lg object-cover shrink-0 border border-[var(--border-line)]" />
                    )}
                    <span className="truncate"><strong>{o.topic}</strong> — {o.studentName} ({o.platform}, +{o.points} pts)</span>
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      const next = data.outreach.filter((x) => x.id !== o.id);
                      await saveOutreach(next, adminToken);
                      onUpdateSection('outreach', next);
                      notify('Outreach deleted.');
                    }}
                    className="p-1 text-red-500 cursor-pointer shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 8-10. PEOPLE */}
        {tab === 'core' && renderMemberManager('coreCommittee', 'core', 'Core Committee Member')}
        {tab === 'sub' && renderMemberManager('subCommittee', 'sub', 'Sub Committee Member')}
        {tab === 'students' && renderMemberManager('students', 'student', 'Student')}

        {/* 11. ANNOUNCEMENTS */}
        {tab === 'announcements' && (
          <div className="space-y-5">
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const item: Announcement = {
                  id: `ann-${Date.now()}`,
                  title: annTitle.trim().toUpperCase(),
                  clubId: annClubId,
                  date: annDate,
                  venue: annVenue.trim() || 'Main Auditorium',
                  category: annCat,
                  description: annDesc.trim(),
                  imageUrl: annImg.trim() || undefined,
                };
                await persistSection('announcements', [item, ...data.announcements], 'Announcement published.');
                setAnnTitle('');
                setAnnVenue('');
                setAnnDesc('');
                setAnnImg('');
              }}
              className="rounded-2xl bg-[var(--bg-canvas)] border border-[var(--border-line)] p-4 space-y-3"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <input required value={annTitle} onChange={(e) => setAnnTitle(e.target.value)} placeholder="TITLE" className="px-3 py-2 text-xs uppercase rounded-xl bg-[var(--bg-surface)] border border-[var(--border-line)]" />
                <select value={annClubId} onChange={(e) => setAnnClubId(e.target.value)} className="px-3 py-2 text-xs rounded-xl bg-[var(--bg-surface)] border border-[var(--border-line)]">
                  {data.clubs.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
                <input type="date" value={annDate} onChange={(e) => setAnnDate(e.target.value)} className="px-3 py-2 text-xs rounded-xl bg-[var(--bg-surface)] border border-[var(--border-line)]" />
                <input value={annVenue} onChange={(e) => setAnnVenue(e.target.value)} placeholder="Venue" className="px-3 py-2 text-xs rounded-xl bg-[var(--bg-surface)] border border-[var(--border-line)]" />
              </div>
              <input value={annDesc} onChange={(e) => setAnnDesc(e.target.value)} placeholder="Short description" className="w-full px-3 py-2 text-xs rounded-xl bg-[var(--bg-surface)] border border-[var(--border-line)]" />
              <div className="flex flex-wrap items-center gap-2">
                {annImg && (
                  <img src={annImg} alt="Announcement preview" referrerPolicy="no-referrer" className="w-10 h-10 rounded-lg object-cover border border-[var(--border-line)]" />
                )}
                <input value={annCat} onChange={(e) => setAnnCat(e.target.value)} placeholder="Category" className="w-36 px-3 py-2 text-xs rounded-xl bg-[var(--bg-surface)] border border-[var(--border-line)]" />
                <input value={annImg} onChange={(e) => setAnnImg(e.target.value)} placeholder="Photo URL (optional)" className="flex-1 min-w-[160px] px-3 py-2 text-xs rounded-xl bg-[var(--bg-surface)] border border-[var(--border-line)]" />
                <label className="inline-flex items-center px-3 py-2 text-xs font-medium rounded-xl border border-[var(--border-line)] bg-[var(--bg-surface)] cursor-pointer shrink-0">
                  <Upload className="w-3.5 h-3.5 mr-1" /> Photo
                  <input type="file" accept="image/*" className="hidden" onChange={(e) => handleUploadAsset(e.target.files?.[0] || null, (url) => setAnnImg(url))} />
                </label>
                <button type="submit" disabled={saving} className="px-4 py-2 text-xs font-medium rounded-xl bg-[var(--accent)] text-white cursor-pointer">Add Announcement</button>
              </div>
            </form>
            <div className="max-h-80 overflow-y-auto space-y-2 pr-1">
              {data.announcements.map((a) => (
                <div key={a.id} className="flex items-center justify-between gap-3 p-3 rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-line)] text-xs">
                  <div className="flex items-center gap-3 min-w-0">
                    {a.imageUrl && (
                      <img src={a.imageUrl} alt={a.title} referrerPolicy="no-referrer" className="w-12 h-9 rounded-lg object-cover shrink-0 border border-[var(--border-line)]" />
                    )}
                    <span className="truncate"><strong>{a.title}</strong> · {clubMap.get(a.clubId)} · {a.date}</span>
                  </div>
                  <button type="button" onClick={() => persistSection('announcements', data.announcements.filter((x) => x.id !== a.id), 'Deleted.')} className="p-1 text-red-500 cursor-pointer shrink-0"><Trash2 className="w-3.5 h-3.5" /></button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 12. LIBRARY */}
        {tab === 'library' && (
          <div className="space-y-5">
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const item: LibraryItem = {
                  id: `lib-${Date.now()}`,
                  title: libTitle.trim(),
                  author: libAuthor.trim().toUpperCase(),
                  category: libCat,
                  year: libYear,
                  summary: libSummary.trim(),
                  content: libContent.trim() || undefined,
                  downloadUrl: libUrl.trim() || undefined,
                };
                await persistSection('library', [item, ...data.library], 'Library item added.');
                setLibTitle('');
                setLibAuthor('');
                setLibSummary('');
                setLibContent('');
                setLibUrl('');
              }}
              className="rounded-2xl bg-[var(--bg-canvas)] border border-[var(--border-line)] p-4 space-y-3"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <input required value={libTitle} onChange={(e) => setLibTitle(e.target.value)} placeholder="Title" className="px-3 py-2 text-xs rounded-xl bg-[var(--bg-surface)] border border-[var(--border-line)]" />
                <input required value={libAuthor} onChange={(e) => setLibAuthor(e.target.value)} placeholder="Author" className="px-3 py-2 text-xs uppercase rounded-xl bg-[var(--bg-surface)] border border-[var(--border-line)]" />
                <select value={libCat} onChange={(e) => setLibCat(e.target.value as LibraryCategory)} className="px-3 py-2 text-xs rounded-xl bg-[var(--bg-surface)] border border-[var(--border-line)]">
                  <option value="Books">Books</option>
                  <option value="Articles">Articles</option>
                  <option value="Essays">Essays</option>
                  <option value="Study Notes">Study Notes</option>
                </select>
                <input value={libYear} onChange={(e) => setLibYear(e.target.value)} placeholder="Year" className="px-3 py-2 text-xs rounded-xl bg-[var(--bg-surface)] border border-[var(--border-line)]" />
              </div>
              <input value={libSummary} onChange={(e) => setLibSummary(e.target.value)} placeholder="Short summary" className="w-full px-3 py-2 text-xs rounded-xl bg-[var(--bg-surface)] border border-[var(--border-line)]" />
              <textarea rows={4} value={libContent} onChange={(e) => setLibContent(e.target.value)} placeholder="Full readable text (shown inside Read modal and exported into PDF download)" className="w-full px-3 py-2 text-xs rounded-xl bg-[var(--bg-surface)] border border-[var(--border-line)]" />
              <div className="flex gap-2">
                <input value={libUrl} onChange={(e) => setLibUrl(e.target.value)} placeholder="External PDF / link URL (optional)" className="flex-1 px-3 py-2 text-xs rounded-xl bg-[var(--bg-surface)] border border-[var(--border-line)]" />
                <button type="submit" disabled={saving} className="px-4 py-2 text-xs font-medium rounded-xl bg-[var(--accent)] text-white cursor-pointer">Add Item</button>
              </div>
            </form>
            <div className="max-h-80 overflow-y-auto space-y-2 pr-1">
              {data.library.map((l) => (
                <div key={l.id} className="flex items-center justify-between p-3 rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-line)] text-xs">
                  <span><strong>{l.title}</strong> · {l.author} ({l.category})</span>
                  <button type="button" onClick={() => persistSection('library', data.library.filter((x) => x.id !== l.id), 'Deleted.')} className="p-1 text-red-500 cursor-pointer"><Trash2 className="w-3.5 h-3.5" /></button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 13. ACHIEVEMENTS */}
        {tab === 'achievements' && (
          <div className="space-y-5">
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const item: Achievement = {
                  id: `ach-${Date.now()}`,
                  title: achTitle.trim(),
                  date: achDate,
                  awardType: achType.trim(),
                  description: achDesc.trim(),
                  imageUrl: achImg.trim(),
                };
                await persistSection('achievements', [item, ...data.achievements], 'Achievement added.');
                setAchTitle('');
                setAchDesc('');
                setAchImg('');
              }}
              className="rounded-2xl bg-[var(--bg-canvas)] border border-[var(--border-line)] p-4 space-y-3"
            >
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <input required value={achTitle} onChange={(e) => setAchTitle(e.target.value)} placeholder="Title" className="px-3 py-2 text-xs rounded-xl bg-[var(--bg-surface)] border border-[var(--border-line)]" />
                <input value={achType} onChange={(e) => setAchType(e.target.value)} placeholder="Award Type" className="px-3 py-2 text-xs rounded-xl bg-[var(--bg-surface)] border border-[var(--border-line)]" />
                <input type="date" value={achDate} onChange={(e) => setAchDate(e.target.value)} className="px-3 py-2 text-xs rounded-xl bg-[var(--bg-surface)] border border-[var(--border-line)]" />
              </div>
              <input value={achDesc} onChange={(e) => setAchDesc(e.target.value)} placeholder="Description" className="w-full px-3 py-2 text-xs rounded-xl bg-[var(--bg-surface)] border border-[var(--border-line)]" />
              <div className="flex gap-2">
                <input value={achImg} onChange={(e) => setAchImg(e.target.value)} placeholder="Photo URL or upload" className="flex-1 px-3 py-2 text-xs rounded-xl bg-[var(--bg-surface)] border border-[var(--border-line)]" />
                <label className="inline-flex items-center px-3 py-2 text-xs font-medium rounded-xl border border-[var(--border-line)] bg-[var(--bg-surface)] cursor-pointer shrink-0">
                  <Upload className="w-3.5 h-3.5 mr-1" /> Up
                  <input type="file" accept="image/*" className="hidden" onChange={(e) => handleUploadAsset(e.target.files?.[0] || null, (url) => setAchImg(url))} />
                </label>
                <button type="submit" disabled={saving} className="px-4 py-2 text-xs font-medium rounded-xl bg-[var(--accent)] text-white cursor-pointer">Add</button>
              </div>
            </form>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-80 overflow-y-auto pr-1">
              {data.achievements.map((a) => (
                <div key={a.id} className="flex items-center gap-3 p-3 rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-line)] text-xs">
                  <MediaFrame src={a.imageUrl} alt={a.title} className="w-14 h-12 rounded-lg shrink-0" fallbackTitle={a.title} />
                  <div className="flex-1 min-w-0">
                    <div className="font-semibold truncate">{a.title}</div>
                    <div className="text-[var(--ink-muted)]">{a.date}</div>
                  </div>
                  <button type="button" onClick={() => persistSection('achievements', data.achievements.filter((x) => x.id !== a.id), 'Deleted.')} className="p-1 text-red-500 cursor-pointer"><Trash2 className="w-3.5 h-3.5" /></button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 14. GALLERY */}
        {tab === 'gallery' && (
          <div className="space-y-5">
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!galUrl.trim()) {
                  setErrorMsg('Upload a photo/video or paste a URL first.');
                  return;
                }
                const item: GalleryItem = {
                  id: `gal-${Date.now()}`,
                  title: galTitle.trim() || 'AL-Misbah Friends Memory',
                  caption: galCaption.trim(),
                  mediaType: galType,
                  mediaUrl: galUrl.trim(),
                  date: galDate,
                };
                await persistSection('gallery', [item, ...data.gallery], 'Added to gallery.');
                setGalTitle('');
                setGalCaption('');
                setGalUrl('');
              }}
              className="rounded-2xl bg-[var(--bg-canvas)] border border-[var(--border-line)] p-4 space-y-3"
            >
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <input required value={galTitle} onChange={(e) => setGalTitle(e.target.value)} placeholder="Title" className="px-3 py-2 text-xs rounded-xl bg-[var(--bg-surface)] border border-[var(--border-line)]" />
                <input type="date" value={galDate} onChange={(e) => setGalDate(e.target.value)} className="px-3 py-2 text-xs rounded-xl bg-[var(--bg-surface)] border border-[var(--border-line)]" />
                <select value={galType} onChange={(e) => setGalType(e.target.value as 'photo' | 'video')} className="px-3 py-2 text-xs rounded-xl bg-[var(--bg-surface)] border border-[var(--border-line)]">
                  <option value="photo">Photo</option>
                  <option value="video">Video</option>
                </select>
              </div>
              <input value={galCaption} onChange={(e) => setGalCaption(e.target.value)} placeholder="Caption" className="w-full px-3 py-2 text-xs rounded-xl bg-[var(--bg-surface)] border border-[var(--border-line)]" />
              <div className="flex gap-2">
                <input value={galUrl} onChange={(e) => setGalUrl(e.target.value)} placeholder="Media URL or upload" className="flex-1 px-3 py-2 text-xs rounded-xl bg-[var(--bg-surface)] border border-[var(--border-line)]" />
                <label className="inline-flex items-center px-3 py-2 text-xs font-medium rounded-xl border border-[var(--border-line)] bg-[var(--bg-surface)] cursor-pointer shrink-0">
                  <Upload className="w-3.5 h-3.5 mr-1" /> Up
                  <input
                    type="file"
                    accept="image/*,video/*"
                    className="hidden"
                    onChange={(e) =>
                      handleUploadAsset(e.target.files?.[0] || null, (url, mt) => {
                        setGalUrl(url);
                        if (mt) setGalType(mt);
                      })
                    }
                  />
                </label>
                <button type="submit" disabled={saving} className="px-4 py-2 text-xs font-medium rounded-xl bg-[var(--accent)] text-white cursor-pointer">Publish</button>
              </div>
            </form>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 max-h-80 overflow-y-auto pr-1">
              {data.gallery.map((g) => (
                <div key={g.id} className="relative rounded-xl overflow-hidden border border-[var(--border-line)] bg-[var(--bg-canvas)]">
                  <MediaFrame src={g.mediaUrl} alt={g.title} className="w-full aspect-square" fallbackTitle={g.title} />
                  <button
                    type="button"
                    onClick={() => persistSection('gallery', data.gallery.filter((x) => x.id !== g.id), 'Removed.')}
                    className="absolute top-2 right-2 p-1.5 rounded-lg bg-black/70 text-white cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                  <div className="p-2 text-[11px] font-medium truncate">{g.title}</div>
                </div>
              ))}
            </div>
          </div>
        )}
        {/* 15. HOUSING APPROVAL, ALL 9 PAGES & MANAGEMENT */}
        {tab === 'housing' && (
          <div className="space-y-6">
            <div className="rounded-2xl bg-[var(--bg-canvas)] border border-[var(--border-line)] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  {brandingDraft.housingLocked !== false ? (
                    <Lock className="w-5 h-5 text-amber-600 dark:text-amber-400" />
                  ) : (
                    <Unlock className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                  )}
                  <h2 className="font-display text-xl font-semibold text-[var(--ink-main)]">
                    Housing Public Access is {brandingDraft.housingLocked !== false ? 'LOCKED' : 'APPROVED & OPEN'}
                  </h2>
                </div>
                <p className="text-xs text-[var(--ink-muted)]">
                  Keep public Housing locked or unlock it for visitors. Below, Admin can always browse all 9 Housing pages and manage Housing data directly.
                </p>
              </div>

              <button
                type="button"
                disabled={saving}
                onClick={async () => {
                  const nextLocked = brandingDraft.housingLocked === false;
                  const nextConfig: SiteConfig = { ...brandingDraft, housingLocked: nextLocked };
                  setSaving(true);
                  try {
                    const saved = await saveSiteConfig(nextConfig, adminToken);
                    setBrandingDraft(saved);
                    onUpdateSiteConfig(saved);
                    notify(nextLocked ? 'Housing page is now locked.' : 'Housing page approved and unlocked.');
                  } catch (err) {
                    fail(err);
                  } finally {
                    setSaving(false);
                  }
                }}
                className={`inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium rounded-xl text-white shrink-0 cursor-pointer ${
                  brandingDraft.housingLocked !== false
                    ? 'bg-emerald-700 hover:bg-emerald-800'
                    : 'bg-amber-700 hover:bg-amber-800'
                }`}
              >
                {brandingDraft.housingLocked !== false ? (
                  <>
                    <Unlock className="w-4 h-4" />
                    <span>Approve & Unlock Housing</span>
                  </>
                ) : (
                  <>
                    <Lock className="w-4 h-4" />
                    <span>Lock Housing Again</span>
                  </>
                )}
              </button>
            </div>

            <div className="rounded-2xl bg-[var(--bg-canvas)] border border-[var(--border-line)] p-4 flex flex-col sm:flex-row gap-2">
              <input
                value={brandingDraft.housingMessage || ''}
                onChange={(e) => setBrandingDraft((prev) => ({ ...prev, housingMessage: e.target.value }))}
                placeholder="Locked screen message (optional)"
                className="flex-1 px-3 py-2 text-xs rounded-xl bg-[var(--bg-surface)] border border-[var(--border-line)]"
              />
              <button
                type="button"
                disabled={saving}
                onClick={async () => {
                  setSaving(true);
                  try {
                    const saved = await saveSiteConfig(brandingDraft, adminToken);
                    onUpdateSiteConfig(saved);
                    notify('Housing message saved.');
                  } catch (err) {
                    fail(err);
                  } finally {
                    setSaving(false);
                  }
                }}
                className="px-4 py-2 text-xs font-medium rounded-xl bg-[var(--accent)] text-white cursor-pointer"
              >
                Save Message
              </button>
            </div>

            {/* Switch between browsing ALL 9 Housing pages & Managing Housing Data directly */}
            <div className="flex flex-wrap gap-2 border-b border-[var(--border-line)] pb-3">
              <button
                type="button"
                onClick={() => setHousingAdminMode('pages')}
                className={`px-4 py-2 text-xs font-medium rounded-xl cursor-pointer transition-colors ${
                  housingAdminMode === 'pages'
                    ? 'bg-[var(--accent)] text-white'
                    : 'bg-[var(--bg-canvas)] border border-[var(--border-line)] text-[var(--ink-muted)] hover:text-[var(--ink-main)]'
                }`}
              >
                All 9 Housing Pages (Wall, Dashboard, Teams, Programs, Notices, Results, Students, Gallery, Search)
              </button>
              <button
                type="button"
                onClick={() => setHousingAdminMode('manage')}
                className={`px-4 py-2 text-xs font-medium rounded-xl cursor-pointer transition-colors ${
                  housingAdminMode === 'manage'
                    ? 'bg-[var(--accent)] text-white'
                    : 'bg-[var(--bg-canvas)] border border-[var(--border-line)] text-[var(--ink-muted)] hover:text-[var(--ink-main)]'
                }`}
              >
                Manage Housing Data (Teams, Students, Programs, Results, Gallery)
              </button>
            </div>

            {housingAdminMode === 'pages' ? (
              <HousingPage
                entries={data.housing || []}
                housingPortal={
                  data.housingPortal || {
                    teams: [],
                    students: [],
                    programs: [],
                    results: [],
                    gallery: [],
                  }
                }
                locked={false}
                isDark={isDark}
                isAdmin={true}
                isHousingAdmin={true}
                onOpenHousingBoard={() => setHousingAdminMode('manage')}
              />
            ) : (
              <HousingBoardPage
                housingPortal={
                  data.housingPortal || {
                    teams: [],
                    students: [],
                    programs: [],
                    results: [],
                    gallery: [],
                  }
                }
                session={session}
                onUpdateHousingPortal={(next) => onUpdateSection('housingPortal', next)}
                onOpenHousingSite={() => setHousingAdminMode('pages')}
                onLogout={onLogout}
                embedded
              />
            )}
          </div>
        )}
      </section>
    </div>
  );
}
