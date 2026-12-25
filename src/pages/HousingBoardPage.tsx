import {
  Building2,
  Calendar,
  Image as ImageIcon,
  LogOut,
  Plus,
  Trash2,
  Trophy,
  Upload,
  Users,
} from 'lucide-react';
import { useState } from 'react';
import { MediaFrame } from '../components/MediaFrame';
import { saveHousingPortal, uploadGalleryMedia } from '../lib/api';
import type {
  HousingGalleryItem,
  HousingPortalData,
  HousingProgram,
  HousingResult,
  HousingStudent,
  HousingTeam,
} from '../types';
import type { RoleSession } from './RoleLoginPage';

export interface HousingBoardPageProps {
  housingPortal: HousingPortalData;
  session: RoleSession;
  onUpdateHousingPortal: (next: HousingPortalData) => void;
  onOpenHousingSite: () => void;
  onLogout: () => void;
  activeTab?: HousingBoardTab;
  onChangeTab?: (tab: HousingBoardTab) => void;
  hideTabs?: boolean;
  embedded?: boolean;
}

export type HousingBoardTab = 'teams' | 'students' | 'programs' | 'results' | 'gallery';

const EMPTY_PORTAL: HousingPortalData = {
  teams: [],
  students: [],
  programs: [],
  results: [],
  gallery: [],
};

export function HousingBoardPage({
  housingPortal,
  session,
  onUpdateHousingPortal,
  onOpenHousingSite,
  onLogout,
  activeTab,
  onChangeTab,
  hideTabs = false,
  embedded = false,
}: HousingBoardPageProps) {
  const portal = housingPortal || EMPTY_PORTAL;
  const [internalTab, setInternalTab] = useState<HousingBoardTab>('teams');
  const tab = activeTab ?? internalTab;
  const setTab = (next: HousingBoardTab) => {
    setInternalTab(next);
    onChangeTab?.(next);
  };
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  // Team editor
  const [teamEditId, setTeamEditId] = useState<string | null>(null);
  const [teamName, setTeamName] = useState('');
  const [teamTagline, setTeamTagline] = useState('');
  const [teamPhoto, setTeamPhoto] = useState('');
  const [teamColor, setTeamColor] = useState('#0F5132');

  // Student editor
  const [stuEditId, setStuEditId] = useState<string | null>(null);
  const [stuName, setStuName] = useState('');
  const [stuChest, setStuChest] = useState('');
  const [stuTeamId, setStuTeamId] = useState(portal.teams[0]?.id || '');
  const [stuRoom, setStuRoom] = useState('');
  const [stuSkills, setStuSkills] = useState('');
  const [stuBio, setStuBio] = useState('');
  const [stuAvatar, setStuAvatar] = useState('');
  const [stuPhone, setStuPhone] = useState('');
  const [stuEmail, setStuEmail] = useState('');

  // Program / Announcement editor
  const [progEditId, setProgEditId] = useState<string | null>(null);
  const [progTitle, setProgTitle] = useState('');
  const [progDate, setProgDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [progVenue, setProgVenue] = useState('');
  const [progCategory, setProgCategory] = useState('Competition');
  const [progDesc, setProgDesc] = useState('');
  const [progImg, setProgImg] = useState('');
  const [progIsAnn, setProgIsAnn] = useState(true);

  // Result editor
  const [resEditId, setResEditId] = useState<string | null>(null);
  const [resName, setResName] = useState('');
  const [resDate, setResDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [resCategory, setResCategory] = useState<'Sports' | 'Arts'>('Arts');
  const [resPoster, setResPoster] = useState('');
  const [resFirstStuId, setResFirstStuId] = useState('');
  const [resSecondStuId, setResSecondStuId] = useState('');
  const [resThirdStuId, setResThirdStuId] = useState('');
  const [resPts1, setResPts1] = useState(50);
  const [resPts2, setResPts2] = useState(30);
  const [resPts3, setResPts3] = useState(15);

  // Gallery editor
  const [galTitle, setGalTitle] = useState('');
  const [galCaption, setGalCaption] = useState('');
  const [galDate, setGalDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [galUrl, setGalUrl] = useState('');

  const persist = async (next: HousingPortalData, msg: string) => {
    setSaving(true);
    setErrorMsg('');
    setStatusMsg('');
    try {
      const saved = await saveHousingPortal(next, session.token);
      onUpdateHousingPortal(saved);
      setStatusMsg(msg);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to save housing data.');
    } finally {
      setSaving(false);
    }
  };

  const handleUpload = async (file: File | null, onDone: (url: string) => void) => {
    if (!file) return;
    setSaving(true);
    setErrorMsg('');
    try {
      const up = await uploadGalleryMedia(file, session.token);
      onDone(up.url);
      setStatusMsg('Image uploaded.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setSaving(false);
    }
  };

  const teamNameById = new Map(portal.teams.map((t) => [t.id, t.name]));

  const handleSaveTeam = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!teamName.trim()) return;
    if (!teamEditId && portal.teams.length >= 3) {
      setErrorMsg('Housing supports exactly 3 teams. Edit an existing team instead.');
      return;
    }
    const item: HousingTeam = {
      id: teamEditId || `house-${Date.now()}`,
      name: teamName.trim().toUpperCase(),
      tagline: teamTagline.trim() || undefined,
      photoUrl: teamPhoto.trim() || undefined,
      accentColor: teamColor || '#0F5132',
    };
    const nextTeams = teamEditId
      ? portal.teams.map((t) => (t.id === teamEditId ? item : t))
      : [...portal.teams, item];
    await persist({ ...portal, teams: nextTeams }, teamEditId ? 'Team updated.' : 'Team added.');
    setTeamEditId(null);
    setTeamName('');
    setTeamTagline('');
    setTeamPhoto('');
  };

  const handleSaveStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!stuName.trim() || !stuChest.trim()) return;
    const item: HousingStudent = {
      id: stuEditId || `hs-stu-${Date.now()}`,
      name: stuName.trim().toUpperCase(),
      chestNo: stuChest.trim().toUpperCase(),
      teamId: stuTeamId || portal.teams[0]?.id || '',
      room: stuRoom.trim() || undefined,
      skills: stuSkills.trim() || undefined,
      bio: stuBio.trim() || undefined,
      avatarUrl: stuAvatar.trim() || undefined,
      phone: stuPhone.trim() || undefined,
      email: stuEmail.trim() || undefined,
    };
    const nextStudents = stuEditId
      ? portal.students.map((s) => (s.id === stuEditId ? item : s))
      : [item, ...portal.students];
    await persist({ ...portal, students: nextStudents }, stuEditId ? 'Student updated.' : 'Student added.');
    setStuEditId(null);
    setStuName('');
    setStuChest('');
    setStuRoom('');
    setStuSkills('');
    setStuBio('');
    setStuAvatar('');
    setStuPhone('');
    setStuEmail('');
  };

  const handleSaveProgram = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!progTitle.trim()) return;
    const item: HousingProgram = {
      id: progEditId || `hs-prog-${Date.now()}`,
      title: progTitle.trim().toUpperCase(),
      date: progDate,
      venue: progVenue.trim() || 'Hostel Courtyard',
      category: progCategory.trim() || 'Competition',
      description: progDesc.trim() || 'Housing program.',
      imageUrl: progImg.trim() || undefined,
      isAnnouncement: progIsAnn,
    };
    const nextPrograms = progEditId
      ? portal.programs.map((p) => (p.id === progEditId ? item : p))
      : [item, ...portal.programs];
    await persist(
      { ...portal, programs: nextPrograms },
      progEditId ? 'Housing program updated.' : 'Housing program added (also synced to main Programs page).'
    );
    setProgEditId(null);
    setProgTitle('');
    setProgVenue('');
    setProgDesc('');
    setProgImg('');
    setProgIsAnn(true);
  };

  const handleSaveResult = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resName.trim()) return;
    const findStu = (id: string) => portal.students.find((s) => s.id === id);
    const s1 = findStu(resFirstStuId);
    const s2 = findStu(resSecondStuId);
    const s3 = findStu(resThirdStuId);
    const item: HousingResult = {
      id: resEditId || `hs-res-${Date.now()}`,
      programName: resName.trim().toUpperCase(),
      date: resDate,
      category: resCategory,
      posterUrl: resPoster.trim() || undefined,
      firstPlaceName: s1?.name || '—',
      firstPlaceChestNo: s1?.chestNo,
      firstPlaceTeamId: s1?.teamId,
      secondPlaceName: s2?.name || '—',
      secondPlaceChestNo: s2?.chestNo,
      secondPlaceTeamId: s2?.teamId,
      thirdPlaceName: s3?.name || '—',
      thirdPlaceChestNo: s3?.chestNo,
      thirdPlaceTeamId: s3?.teamId,
      pointsFirst: Number(resPts1) || 50,
      pointsSecond: Number(resPts2) || 30,
      pointsThird: Number(resPts3) || 15,
    };
    const nextResults = resEditId
      ? portal.results.map((r) => (r.id === resEditId ? item : r))
      : [item, ...portal.results];
    await persist({ ...portal, results: nextResults }, resEditId ? 'Housing result updated.' : 'Housing result published.');
    setResEditId(null);
    setResName('');
    setResPoster('');
    setResFirstStuId('');
    setResSecondStuId('');
    setResThirdStuId('');
  };

  const handleSaveGallery = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!galTitle.trim() || !galUrl.trim()) return;
    const item: HousingGalleryItem = {
      id: `hs-gal-${Date.now()}`,
      title: galTitle.trim(),
      caption: galCaption.trim(),
      date: galDate,
      imageUrl: galUrl.trim(),
    };
    await persist({ ...portal, gallery: [item, ...portal.gallery] }, 'Housing photo added.');
    setGalTitle('');
    setGalCaption('');
    setGalUrl('');
  };

  const tabs: Array<{ id: HousingBoardTab; label: string; icon: typeof Building2 }> = [
    { id: 'teams', label: `Teams (${portal.teams.length}/3)`, icon: Building2 },
    { id: 'students', label: `Students (${portal.students.length})`, icon: Users },
    { id: 'programs', label: `Programs & Notices (${portal.programs.length})`, icon: Calendar },
    { id: 'results', label: `Results (${portal.results.length})`, icon: Trophy },
    { id: 'gallery', label: `Gallery (${portal.gallery.length})`, icon: ImageIcon },
  ];

  return (
    <div className={embedded ? 'space-y-5' : 'space-y-6 pb-16'}>
      {!embedded && (
        <div className="rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-line)] p-6 sm:p-7 flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="text-xs font-mono uppercase tracking-wider text-[var(--accent-bright)] mb-1">
              Housing Admin Portal · {session.username}
            </div>
            <h1 className="font-display text-3xl font-semibold text-[var(--ink-main)]">
              Housing Management Board
            </h1>
            <p className="text-xs text-[var(--ink-muted)] mt-1">
              Manage the 3 teams, resident chest numbers, programs, announcements, results, and housing gallery.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onOpenHousingSite}
              className="px-3.5 py-2 text-xs font-medium rounded-xl bg-[var(--accent-soft)] text-[var(--accent-bright)] cursor-pointer"
            >
              View Housing Site
            </button>
            <button
              type="button"
              onClick={onLogout}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-xl border border-[var(--border-line)] text-red-600 dark:text-red-400 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      )}

      {!hideTabs && (
        <div className="flex flex-wrap gap-1.5">
          {tabs.map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  setTab(t.id);
                  setStatusMsg('');
                  setErrorMsg('');
                }}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-xl cursor-pointer transition-colors ${
                  tab === t.id
                    ? 'bg-[var(--accent)] text-white'
                    : 'bg-[var(--bg-surface)] border border-[var(--border-line)] text-[var(--ink-muted)] hover:text-[var(--ink-main)]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>
      )}

      {statusMsg && (
        <div className="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900 text-xs font-medium text-emerald-800 dark:text-emerald-300">
          {statusMsg}
        </div>
      )}
      {errorMsg && (
        <div className="p-3.5 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-xs font-medium text-red-700 dark:text-red-300">
          {errorMsg}
        </div>
      )}

      <section className="rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-line)] p-5 sm:p-7">
        {/* TEAMS */}
        {tab === 'teams' && (
          <div className="space-y-6">
            <form onSubmit={handleSaveTeam} className="rounded-2xl bg-[var(--bg-canvas)] border border-[var(--border-line)] p-5 space-y-3">
              <h2 className="font-display text-lg font-semibold text-[var(--ink-main)]">
                {teamEditId ? 'Edit Housing Team' : 'Add Housing Team (max 3)'}
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <input required value={teamName} onChange={(e) => setTeamName(e.target.value)} placeholder="TEAM NAME" className="px-3 py-2 text-sm uppercase rounded-xl bg-[var(--bg-surface)] border border-[var(--border-line)]" />
                <input value={teamTagline} onChange={(e) => setTeamTagline(e.target.value)} placeholder="Tagline" className="px-3 py-2 text-sm rounded-xl bg-[var(--bg-surface)] border border-[var(--border-line)]" />
                <input type="color" value={teamColor} onChange={(e) => setTeamColor(e.target.value)} className="h-10 w-full rounded-xl bg-[var(--bg-surface)] border border-[var(--border-line)] px-2 cursor-pointer" />
                <div className="flex gap-2">
                  <input value={teamPhoto} onChange={(e) => setTeamPhoto(e.target.value)} placeholder="Team Photo URL" className="flex-1 min-w-0 px-3 py-2 text-sm rounded-xl bg-[var(--bg-surface)] border border-[var(--border-line)]" />
                  <label className="inline-flex items-center px-3 py-2 rounded-xl border border-[var(--border-line)] bg-[var(--bg-surface)] cursor-pointer shrink-0">
                    <Upload className="w-4 h-4" />
                    <input type="file" accept="image/*" className="hidden" onChange={(e) => handleUpload(e.target.files?.[0] || null, setTeamPhoto)} />
                  </label>
                </div>
              </div>
              <div className="flex justify-end gap-2">
                {teamEditId && (
                  <button type="button" onClick={() => setTeamEditId(null)} className="px-3 py-1.5 text-xs rounded-lg border border-[var(--border-line)] cursor-pointer">Cancel</button>
                )}
                <button disabled={saving} type="submit" className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-xl bg-[var(--accent)] text-white cursor-pointer">
                  <Plus className="w-3.5 h-3.5" />
                  <span>{teamEditId ? 'Save Team' : 'Add Team'}</span>
                </button>
              </div>
            </form>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {portal.teams.map((t) => (
                <div key={t.id} className="rounded-2xl overflow-hidden bg-[var(--bg-canvas)] border border-[var(--border-line)] flex flex-col">
                  <div className="aspect-[16/10] bg-[var(--bg-subtle)] overflow-hidden">
                    <MediaFrame src={t.photoUrl} alt={t.name} className="w-full h-full" fallbackTitle={t.name} />
                  </div>
                  <div className="p-4 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="font-display text-base font-semibold text-[var(--ink-main)] truncate">{t.name}</div>
                      <div className="text-xs text-[var(--ink-muted)] truncate">
                        {portal.students.filter((s) => s.teamId === t.id).length} students
                      </div>
                    </div>
                    <div className="flex gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          setTeamEditId(t.id);
                          setTeamName(t.name);
                          setTeamTagline(t.tagline || '');
                          setTeamPhoto(t.photoUrl || '');
                          setTeamColor(t.accentColor || '#0F5132');
                        }}
                        className="px-2.5 py-1 text-xs rounded-lg border border-[var(--border-line)] cursor-pointer"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => persist({ ...portal, teams: portal.teams.filter((x) => x.id !== t.id) }, 'Team removed.')}
                        className="p-1.5 text-red-500 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* STUDENTS */}
        {tab === 'students' && (
          <div className="space-y-6">
            <form onSubmit={handleSaveStudent} className="rounded-2xl bg-[var(--bg-canvas)] border border-[var(--border-line)] p-5 space-y-3">
              <h2 className="font-display text-lg font-semibold text-[var(--ink-main)]">
                {stuEditId ? 'Edit Housing Student' : 'Add Housing Student'}
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <input required value={stuName} onChange={(e) => setStuName(e.target.value)} placeholder="STUDENT NAME" className="px-3 py-2 text-sm uppercase rounded-xl bg-[var(--bg-surface)] border border-[var(--border-line)]" />
                <input required value={stuChest} onChange={(e) => setStuChest(e.target.value)} placeholder="Chest No. (H-101)" className="px-3 py-2 text-sm font-mono uppercase rounded-xl bg-[var(--bg-surface)] border border-[var(--border-line)]" />
                <select value={stuTeamId} onChange={(e) => setStuTeamId(e.target.value)} className="px-3 py-2 text-sm rounded-xl bg-[var(--bg-surface)] border border-[var(--border-line)]">
                  {portal.teams.map((t) => (
                    <option key={t.id} value={t.id}>{t.name}</option>
                  ))}
                </select>
                <input value={stuRoom} onChange={(e) => setStuRoom(e.target.value)} placeholder="Room (Optional)" className="px-3 py-2 text-sm rounded-xl bg-[var(--bg-surface)] border border-[var(--border-line)]" />
                <input value={stuSkills} onChange={(e) => setStuSkills(e.target.value)} placeholder="Skills (Optional)" className="px-3 py-2 text-sm rounded-xl bg-[var(--bg-surface)] border border-[var(--border-line)]" />
                <input value={stuPhone} onChange={(e) => setStuPhone(e.target.value)} placeholder="Phone (Optional)" className="px-3 py-2 text-sm rounded-xl bg-[var(--bg-surface)] border border-[var(--border-line)]" />
                <input value={stuEmail} onChange={(e) => setStuEmail(e.target.value)} placeholder="Email (Optional)" className="px-3 py-2 text-sm rounded-xl bg-[var(--bg-surface)] border border-[var(--border-line)]" />
                <div className="flex gap-2">
                  <input value={stuAvatar} onChange={(e) => setStuAvatar(e.target.value)} placeholder="Photo URL" className="flex-1 min-w-0 px-3 py-2 text-sm rounded-xl bg-[var(--bg-surface)] border border-[var(--border-line)]" />
                  <label className="inline-flex items-center px-3 py-2 rounded-xl border border-[var(--border-line)] bg-[var(--bg-surface)] cursor-pointer shrink-0">
                    <Upload className="w-4 h-4" />
                    <input type="file" accept="image/*" className="hidden" onChange={(e) => handleUpload(e.target.files?.[0] || null, setStuAvatar)} />
                  </label>
                </div>
              </div>
              <textarea rows={2} value={stuBio} onChange={(e) => setStuBio(e.target.value)} placeholder="Short bio (optional)" className="w-full px-3 py-2 text-sm rounded-xl bg-[var(--bg-surface)] border border-[var(--border-line)]" />
              <div className="flex justify-end gap-2">
                {stuEditId && (
                  <button type="button" onClick={() => setStuEditId(null)} className="px-3 py-1.5 text-xs rounded-lg border border-[var(--border-line)] cursor-pointer">Cancel</button>
                )}
                <button disabled={saving} type="submit" className="px-4 py-2 text-xs font-medium rounded-xl bg-[var(--accent)] text-white cursor-pointer">
                  {stuEditId ? 'Update Student' : 'Add Student'}
                </button>
              </div>
            </form>

            <div className="max-h-96 overflow-y-auto space-y-2 pr-1">
              {portal.students.map((s) => (
                <div key={s.id} className="p-3.5 rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-line)] flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-[var(--ink-main)] truncate">
                      {s.name} <span className="font-mono text-xs text-[var(--accent-bright)]">({s.chestNo})</span>
                    </div>
                    <div className="text-xs text-[var(--ink-muted)] truncate">
                      {teamNameById.get(s.teamId) || 'Unassigned'} {s.room ? `· ${s.room}` : ''}
                    </div>
                  </div>
                  <div className="flex gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        setStuEditId(s.id);
                        setStuName(s.name);
                        setStuChest(s.chestNo);
                        setStuTeamId(s.teamId);
                        setStuRoom(s.room || '');
                        setStuSkills(s.skills || '');
                        setStuBio(s.bio || '');
                        setStuAvatar(s.avatarUrl || '');
                        setStuPhone(s.phone || '');
                        setStuEmail(s.email || '');
                      }}
                      className="px-2.5 py-1 text-xs rounded-lg border border-[var(--border-line)] cursor-pointer"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => persist({ ...portal, students: portal.students.filter((x) => x.id !== s.id) }, 'Student removed.')}
                      className="p-1.5 text-red-500 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* PROGRAMS & ANNOUNCEMENTS */}
        {tab === 'programs' && (
          <div className="space-y-6">
            <form onSubmit={handleSaveProgram} className="rounded-2xl bg-[var(--bg-canvas)] border border-[var(--border-line)] p-5 space-y-3">
              <h2 className="font-display text-lg font-semibold text-[var(--ink-main)]">
                {progEditId ? 'Edit Housing Program' : 'Add Housing Program / Announcement'}
              </h2>
              <p className="text-xs text-[var(--ink-muted)]">
                Programs added here also appear on the main AL-Misbah Friends Programs page with full detail.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <input required value={progTitle} onChange={(e) => setProgTitle(e.target.value)} placeholder="PROGRAM TITLE" className="px-3 py-2 text-sm uppercase rounded-xl bg-[var(--bg-surface)] border border-[var(--border-line)]" />
                <input type="date" value={progDate} onChange={(e) => setProgDate(e.target.value)} className="px-3 py-2 text-sm rounded-xl bg-[var(--bg-surface)] border border-[var(--border-line)]" />
                <input value={progVenue} onChange={(e) => setProgVenue(e.target.value)} placeholder="Venue" className="px-3 py-2 text-sm rounded-xl bg-[var(--bg-surface)] border border-[var(--border-line)]" />
                <input value={progCategory} onChange={(e) => setProgCategory(e.target.value)} placeholder="Category (Quiz, Sports...)" className="px-3 py-2 text-sm rounded-xl bg-[var(--bg-surface)] border border-[var(--border-line)]" />
              </div>
              <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center">
                <div className="flex gap-2 flex-1 w-full">
                  <input value={progImg} onChange={(e) => setProgImg(e.target.value)} placeholder="Banner / Poster URL" className="flex-1 min-w-0 px-3 py-2 text-sm rounded-xl bg-[var(--bg-surface)] border border-[var(--border-line)]" />
                  <label className="inline-flex items-center px-3 py-2 rounded-xl border border-[var(--border-line)] bg-[var(--bg-surface)] cursor-pointer shrink-0">
                    <Upload className="w-4 h-4" />
                    <input type="file" accept="image/*" className="hidden" onChange={(e) => handleUpload(e.target.files?.[0] || null, setProgImg)} />
                  </label>
                </div>
                <label className="inline-flex items-center gap-2 text-xs font-medium text-[var(--ink-main)] cursor-pointer shrink-0">
                  <input type="checkbox" checked={progIsAnn} onChange={(e) => setProgIsAnn(e.target.checked)} className="rounded" />
                  <span>Show in Housing Announcements</span>
                </label>
              </div>
              <textarea rows={2} value={progDesc} onChange={(e) => setProgDesc(e.target.value)} placeholder="Program description & rules" className="w-full px-3 py-2 text-sm rounded-xl bg-[var(--bg-surface)] border border-[var(--border-line)]" />
              <div className="flex justify-end gap-2">
                {progEditId && (
                  <button type="button" onClick={() => setProgEditId(null)} className="px-3 py-1.5 text-xs rounded-lg border border-[var(--border-line)] cursor-pointer">Cancel</button>
                )}
                <button disabled={saving} type="submit" className="px-4 py-2 text-xs font-medium rounded-xl bg-[var(--accent)] text-white cursor-pointer">
                  {progEditId ? 'Update Program' : 'Add Program'}
                </button>
              </div>
            </form>

            <div className="space-y-2 max-h-96 overflow-y-auto pr-1">
              {portal.programs.map((p) => (
                <div key={p.id} className="p-3.5 rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-line)] flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-[var(--ink-main)] truncate">{p.title}</div>
                    <div className="text-xs text-[var(--ink-muted)] truncate">
                      {p.date} · {p.venue} · {p.category} {p.isAnnouncement ? '· Announcement' : ''}
                    </div>
                  </div>
                  <div className="flex gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        setProgEditId(p.id);
                        setProgTitle(p.title);
                        setProgDate(p.date);
                        setProgVenue(p.venue);
                        setProgCategory(p.category);
                        setProgDesc(p.description);
                        setProgImg(p.imageUrl || '');
                        setProgIsAnn(Boolean(p.isAnnouncement));
                      }}
                      className="px-2.5 py-1 text-xs rounded-lg border border-[var(--border-line)] cursor-pointer"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => persist({ ...portal, programs: portal.programs.filter((x) => x.id !== p.id) }, 'Program deleted.')}
                      className="p-1.5 text-red-500 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* RESULTS */}
        {tab === 'results' && (
          <div className="space-y-6">
            <form onSubmit={handleSaveResult} className="rounded-2xl bg-[var(--bg-canvas)] border border-[var(--border-line)] p-5 space-y-3">
              <h2 className="font-display text-lg font-semibold text-[var(--ink-main)]">
                {resEditId ? 'Edit Housing Result' : 'Publish Housing Result'}
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <input required value={resName} onChange={(e) => setResName(e.target.value)} placeholder="PROGRAM NAME" className="px-3 py-2 text-sm uppercase rounded-xl bg-[var(--bg-surface)] border border-[var(--border-line)]" />
                <select value={resCategory} onChange={(e) => setResCategory(e.target.value as 'Sports' | 'Arts')} aria-label="Result category" className="px-3 py-2 text-sm rounded-xl bg-[var(--bg-surface)] border border-[var(--border-line)] cursor-pointer">
                  <option value="Arts">Arts</option>
                  <option value="Sports">Sports</option>
                </select>
                <input type="date" value={resDate} onChange={(e) => setResDate(e.target.value)} className="px-3 py-2 text-sm rounded-xl bg-[var(--bg-surface)] border border-[var(--border-line)]" />
                <div className="flex gap-2">
                  <input value={resPoster} onChange={(e) => setResPoster(e.target.value)} placeholder="Poster URL (Optional)" className="flex-1 min-w-0 px-3 py-2 text-sm rounded-xl bg-[var(--bg-surface)] border border-[var(--border-line)]" />
                  <label className="inline-flex items-center px-3 py-2 rounded-xl border border-[var(--border-line)] bg-[var(--bg-surface)] cursor-pointer shrink-0">
                    <Upload className="w-4 h-4" />
                    <input type="file" accept="image/*" className="hidden" onChange={(e) => handleUpload(e.target.files?.[0] || null, setResPoster)} />
                  </label>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[11px] font-medium text-[var(--ink-muted)] mb-1">1st Place (Gold)</label>
                  <select value={resFirstStuId} onChange={(e) => setResFirstStuId(e.target.value)} className="w-full px-3 py-2 text-sm rounded-xl bg-[var(--bg-surface)] border border-[var(--border-line)]">
                    <option value="">Select student...</option>
                    {portal.students.map((s) => (
                      <option key={s.id} value={s.id}>{s.chestNo} — {s.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-[var(--ink-muted)] mb-1">2nd Place (Silver)</label>
                  <select value={resSecondStuId} onChange={(e) => setResSecondStuId(e.target.value)} className="w-full px-3 py-2 text-sm rounded-xl bg-[var(--bg-surface)] border border-[var(--border-line)]">
                    <option value="">Select student...</option>
                    {portal.students.map((s) => (
                      <option key={s.id} value={s.id}>{s.chestNo} — {s.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-[var(--ink-muted)] mb-1">3rd Place (Bronze)</label>
                  <select value={resThirdStuId} onChange={(e) => setResThirdStuId(e.target.value)} className="w-full px-3 py-2 text-sm rounded-xl bg-[var(--bg-surface)] border border-[var(--border-line)]">
                    <option value="">Select student...</option>
                    {portal.students.map((s) => (
                      <option key={s.id} value={s.id}>{s.chestNo} — {s.name}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3 max-w-md">
                <div>
                  <label className="block text-[10px] text-[var(--ink-muted)] mb-1">1st Pts</label>
                  <input type="number" value={resPts1} onChange={(e) => setResPts1(Number(e.target.value))} className="w-full px-2.5 py-1.5 text-xs font-mono rounded-lg bg-[var(--bg-surface)] border border-[var(--border-line)]" />
                </div>
                <div>
                  <label className="block text-[10px] text-[var(--ink-muted)] mb-1">2nd Pts</label>
                  <input type="number" value={resPts2} onChange={(e) => setResPts2(Number(e.target.value))} className="w-full px-2.5 py-1.5 text-xs font-mono rounded-lg bg-[var(--bg-surface)] border border-[var(--border-line)]" />
                </div>
                <div>
                  <label className="block text-[10px] text-[var(--ink-muted)] mb-1">3rd Pts</label>
                  <input type="number" value={resPts3} onChange={(e) => setResPts3(Number(e.target.value))} className="w-full px-2.5 py-1.5 text-xs font-mono rounded-lg bg-[var(--bg-surface)] border border-[var(--border-line)]" />
                </div>
              </div>

              <div className="flex justify-end gap-2">
                {resEditId && (
                  <button type="button" onClick={() => setResEditId(null)} className="px-3 py-1.5 text-xs rounded-lg border border-[var(--border-line)] cursor-pointer">Cancel</button>
                )}
                <button disabled={saving} type="submit" className="px-4 py-2 text-xs font-medium rounded-xl bg-[var(--accent)] text-white cursor-pointer">
                  {resEditId ? 'Update Result' : 'Publish Result'}
                </button>
              </div>
            </form>

            <div className="space-y-2 max-h-96 overflow-y-auto pr-1">
              {portal.results.map((r) => (
                <div key={r.id} className="p-3.5 rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-line)] flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-[var(--ink-main)] truncate">{r.programName}</div>
                    <div className="text-xs text-[var(--ink-muted)] truncate">
                      {r.category || 'Arts'} · {r.date} · 1st: {r.firstPlaceName} · 2nd: {r.secondPlaceName} · 3rd: {r.thirdPlaceName}
                    </div>
                  </div>
                  <div className="flex gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        setResEditId(r.id);
                        setResName(r.programName);
                        setResCategory(r.category === 'Sports' ? 'Sports' : 'Arts');
                        setResDate(r.date);
                        setResPoster(r.posterUrl || '');
                        setResPts1(r.pointsFirst || 50);
                        setResPts2(r.pointsSecond || 30);
                        setResPts3(r.pointsThird || 15);
                        setResFirstStuId(portal.students.find((s) => s.name === r.firstPlaceName)?.id || '');
                        setResSecondStuId(portal.students.find((s) => s.name === r.secondPlaceName)?.id || '');
                        setResThirdStuId(portal.students.find((s) => s.name === r.thirdPlaceName)?.id || '');
                      }}
                      className="px-2.5 py-1 text-xs rounded-lg border border-[var(--border-line)] cursor-pointer"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => persist({ ...portal, results: portal.results.filter((x) => x.id !== r.id) }, 'Result deleted.')}
                      className="p-1.5 text-red-500 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* GALLERY */}
        {tab === 'gallery' && (
          <div className="space-y-6">
            <form onSubmit={handleSaveGallery} className="rounded-2xl bg-[var(--bg-canvas)] border border-[var(--border-line)] p-5 space-y-3">
              <h2 className="font-display text-lg font-semibold text-[var(--ink-main)]">
                Add Housing Gallery Photo
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <input required value={galTitle} onChange={(e) => setGalTitle(e.target.value)} placeholder="Title" className="px-3 py-2 text-sm rounded-xl bg-[var(--bg-surface)] border border-[var(--border-line)]" />
                <input type="date" value={galDate} onChange={(e) => setGalDate(e.target.value)} className="px-3 py-2 text-sm rounded-xl bg-[var(--bg-surface)] border border-[var(--border-line)]" />
                <div className="flex gap-2">
                  <input required value={galUrl} onChange={(e) => setGalUrl(e.target.value)} placeholder="Image URL" className="flex-1 min-w-0 px-3 py-2 text-sm rounded-xl bg-[var(--bg-surface)] border border-[var(--border-line)]" />
                  <label className="inline-flex items-center px-3 py-2 rounded-xl border border-[var(--border-line)] bg-[var(--bg-surface)] cursor-pointer shrink-0">
                    <Upload className="w-4 h-4" />
                    <input type="file" accept="image/*" className="hidden" onChange={(e) => handleUpload(e.target.files?.[0] || null, setGalUrl)} />
                  </label>
                </div>
              </div>
              <input value={galCaption} onChange={(e) => setGalCaption(e.target.value)} placeholder="Caption (optional)" className="w-full px-3 py-2 text-sm rounded-xl bg-[var(--bg-surface)] border border-[var(--border-line)]" />
              <div className="flex justify-end">
                <button disabled={saving} type="submit" className="px-4 py-2 text-xs font-medium rounded-xl bg-[var(--accent)] text-white cursor-pointer">
                  Add Photo
                </button>
              </div>
            </form>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {portal.gallery.map((g) => (
                <div key={g.id} className="rounded-2xl overflow-hidden bg-[var(--bg-canvas)] border border-[var(--border-line)]">
                  <div className="aspect-[16/10] bg-[var(--bg-subtle)] overflow-hidden">
                    <MediaFrame src={g.imageUrl} alt={g.title} className="w-full h-full" fallbackTitle={g.title} />
                  </div>
                  <div className="p-3.5 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-[var(--ink-main)] truncate">{g.title}</div>
                      <div className="text-[11px] text-[var(--ink-muted)] font-mono">{g.date}</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => persist({ ...portal, gallery: portal.gallery.filter((x) => x.id !== g.id) }, 'Photo deleted.')}
                      className="p-1.5 text-red-500 cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
