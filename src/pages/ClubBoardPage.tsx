import {
  Calendar,
  Check,
  FileSpreadsheet,
  Image as ImageIcon,
  KeyRound,
  LogOut,
  Plus,
  Trash2,
  Trophy,
  Upload,
  X,
} from 'lucide-react';
import { useMemo, useRef, useState } from 'react';
import * as XLSX from 'xlsx';
import { MediaFrame } from '../components/MediaFrame';
import { saveClubResults, updateOwnClubCredentials, uploadGalleryMedia } from '../lib/api';
import {
  assignRanksWithTies,
  getProgramClubPoints,
  normalizeResultRecord,
} from '../lib/scoring';
import type {
  ClassDataState,
  CompetitionResult,
  ParticipantEntry,
} from '../types';
import type { RoleSession } from './RoleLoginPage';

export type ClubBoardTab = 'programs' | 'excel' | 'credentials';

interface ClubBoardPageProps {
  data: ClassDataState;
  session: RoleSession;
  onUpdateResults: (results: CompetitionResult[]) => void;
  onUpdateUsername: (username: string) => void;
  onLogout: () => void;
  activeSection?: ClubBoardTab;
}

interface ParsedExcelProgram {
  programName: string;
  date: string;
  conductedBy: string;
  entries: ParticipantEntry[];
  isDuplicate: boolean;
}

const makeId = (prefix: string) => `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

export function ClubBoardPage({
  data,
  session,
  onUpdateResults,
  onUpdateUsername,
  onLogout,
  activeSection,
}: ClubBoardPageProps) {
  const club = data.clubs.find((c) => c.id === session.clubId);
  const activePeriod = data.periods.find((p) => p.kind === 'active') || data.periods[0];
  const studentNames = useMemo(
    () => Array.from(new Set(data.students.map((s) => s.name.trim().toUpperCase()))).sort(),
    [data.students]
  );

  const clubPrograms = useMemo(
    () =>
      data.results
        .filter((r) => r.clubId === session.clubId)
        .sort((a, b) => b.date.localeCompare(a.date)),
    [data.results, session.clubId]
  );

  const activePeriodPrograms = clubPrograms.filter((r) => r.periodId === activePeriod?.id);
  const activePeriodPoints = activePeriodPrograms.reduce((sum, r) => sum + getProgramClubPoints(r), 0);
  const allTimePoints = clubPrograms.reduce((sum, r) => sum + getProgramClubPoints(r), 0);

  // Program Editor State
  const [editingId, setEditingId] = useState<string | null>(null);
  const [programName, setProgramName] = useState('');
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [periodId, setPeriodId] = useState(activePeriod?.id || data.periods[0]?.id || 'period-active');
  const [conductedBy, setConductedBy] = useState(session.username.toUpperCase());
  const [posterUrl, setPosterUrl] = useState('');
  const [entries, setEntries] = useState<ParticipantEntry[]>([]);
  const [uploadingPoster, setUploadingPoster] = useState(false);

  // Credential editor state
  const [showCreds, setShowCreds] = useState(false);
  const [newUsername, setNewUsername] = useState(session.username);
  const [newPassword, setNewPassword] = useState('');
  const [savingCreds, setSavingCreds] = useState(false);

  // Excel importer state
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [excelPreview, setExcelPreview] = useState<ParsedExcelProgram[]>([]);
  const [excelPeriodId, setExcelPeriodId] = useState(activePeriod?.id || data.periods[0]?.id || 'period-active');

  // Feedback
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  if (!club) {
    return (
      <div className="bg-[var(--bg-surface)] border border-[var(--border-line)] rounded-2xl p-10 text-center space-y-4">
        <p className="text-sm text-[var(--ink-muted)]">
          No wing is linked to this club account. Contact the Admin to assign a club.
        </p>
        <button
          onClick={onLogout}
          className="px-4 py-2 text-sm font-medium rounded-xl bg-[var(--accent)] text-white cursor-pointer"
        >
          Sign Out
        </button>
      </div>
    );
  }

  const resetForm = () => {
    setEditingId(null);
    setProgramName('');
    setDate(new Date().toISOString().slice(0, 10));
    setPeriodId(activePeriod?.id || data.periods[0]?.id || 'period-active');
    setConductedBy(session.username.toUpperCase());
    setPosterUrl('');
    setEntries([]);
  };

  const handleLoadProgram = (res: CompetitionResult) => {
    setEditingId(res.id);
    setProgramName(res.programName);
    setDate(res.date);
    setPeriodId(res.periodId || activePeriod?.id || 'period-active');
    setConductedBy(res.conductedBy || '');
    setPosterUrl(res.posterUrl || '');
    setEntries(res.entries || []);
    setErrorMsg('');
    setStatusMsg('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleAddEntryRow = () => {
    setEntries((prev) => [
      ...prev,
      {
        id: makeId('ent'),
        studentName: studentNames[0] || '',
        marks: null,
        totalMarks: 100,
        grade: '',
        rank: null,
      },
    ]);
  };

  const handleUpdateEntry = (idx: number, patch: Partial<ParticipantEntry>) => {
    setEntries((prev) => prev.map((row, i) => (i === idx ? { ...row, ...patch } : row)));
  };

  const handleRemoveEntry = (idx: number) => {
    setEntries((prev) => prev.filter((_, i) => i !== idx));
  };

  const previewRanked = useMemo(() => assignRanksWithTies(entries), [entries]);

  const handleUploadPoster = async (file: File | null) => {
    if (!file) return;
    setUploadingPoster(true);
    setErrorMsg('');
    try {
      const uploaded = await uploadGalleryMedia(file, session.token);
      setPosterUrl(uploaded.url);
      setStatusMsg('Poster uploaded. This program qualifies for 8 award points when saved.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Poster upload failed.');
    } finally {
      setUploadingPoster(false);
    }
  };

  const handleSaveProgram = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setStatusMsg('');

    const cleanName = programName.trim().toUpperCase();
    if (!cleanName) {
      setErrorMsg('Please enter a program name.');
      return;
    }

    const duplicate = data.results.find(
      (r) => r.id !== editingId && r.programName.trim().toUpperCase() === cleanName
    );
    if (duplicate) {
      setErrorMsg(`Program name "${cleanName}" already exists. Program names must be unique across all clubs.`);
      return;
    }

    const cleanEntries = entries
      .filter((en) => en.studentName.trim().length > 0)
      .map((en) => ({
        ...en,
        studentName: en.studentName.trim().toUpperCase(),
        marks: en.marks === null || en.marks === undefined || Number.isNaN(en.marks) ? null : Number(en.marks),
        totalMarks:
          en.totalMarks === null || en.totalMarks === undefined || Number.isNaN(en.totalMarks)
            ? null
            : Number(en.totalMarks),
        grade: en.grade?.trim().toUpperCase() || '',
        rank: en.rank === null || en.rank === undefined || Number.isNaN(en.rank) ? null : Number(en.rank),
      }));

    const record: CompetitionResult = normalizeResultRecord({
      id: editingId || makeId('res'),
      programName: cleanName,
      clubId: club.id,
      date,
      periodId,
      conductedBy: conductedBy.trim().toUpperCase(),
      posterUrl: posterUrl.trim(),
      entries: cleanEntries,
      firstPlaceName: '',
      firstPlaceAdNo: '',
      secondPlaceName: '',
      secondPlaceAdNo: '',
      thirdPlaceName: '',
      thirdPlaceAdNo: '',
      pointsFirst: 50,
      pointsSecond: 30,
      pointsThird: 15,
    });

    const nextClubResults = editingId
      ? clubPrograms.map((r) => (r.id === editingId ? record : r))
      : [record, ...clubPrograms];
    const otherResults = data.results.filter((r) => r.clubId !== club.id);

    setSaving(true);
    try {
      const merged = await saveClubResults(club.id, nextClubResults, otherResults, session.token);
      onUpdateResults(merged);
      setStatusMsg(editingId ? `Updated "${cleanName}".` : `Published "${cleanName}".`);
      resetForm();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to publish program.');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteProgram = async (target: CompetitionResult) => {
    setSaving(true);
    setErrorMsg('');
    setStatusMsg('');
    const nextClubResults = clubPrograms.filter((r) => r.id !== target.id);
    const otherResults = data.results.filter((r) => r.clubId !== club.id);
    try {
      const merged = await saveClubResults(club.id, nextClubResults, otherResults, session.token);
      onUpdateResults(merged);
      if (editingId === target.id) resetForm();
      setStatusMsg(`Removed "${target.programName}".`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not delete program.');
    } finally {
      setSaving(false);
    }
  };

  const handleUpdateCreds = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingCreds(true);
    setErrorMsg('');
    setStatusMsg('');
    try {
      const updatedUser = await updateOwnClubCredentials(session.token, {
        username: newUsername.trim() || undefined,
        password: newPassword || undefined,
      });
      onUpdateUsername(updatedUser);
      setNewPassword('');
      setShowCreds(false);
      setStatusMsg(`Club login credentials updated (${updatedUser}).`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to update login credentials.');
    } finally {
      setSavingCreds(false);
    }
  };

  const handleExcelFile = async (file: File | null) => {
    if (!file) return;
    setErrorMsg('');
    setStatusMsg('');
    try {
      const buffer = await file.arrayBuffer();
      const workbook = XLSX.read(buffer, { type: 'array' });
      const firstSheet = workbook.Sheets[workbook.SheetNames[0]];
      const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(firstSheet, { defval: '' });

      if (rows.length === 0) {
        setErrorMsg('The selected Excel sheet is empty.');
        return;
      }

      const pick = (row: Record<string, unknown>, keys: string[]): string => {
        for (const rowKey of Object.keys(row)) {
          const norm = rowKey.toLowerCase().replace(/[^a-z0-9]/g, '');
          if (keys.some((k) => norm.includes(k))) {
            return String(row[rowKey] ?? '').trim();
          }
        }
        return '';
      };

      const existingNames = new Set(data.results.map((r) => r.programName.trim().toUpperCase()));
      const grouped = new Map<string, ParsedExcelProgram>();

      for (const row of rows) {
        const prog = pick(row, ['program', 'event', 'competition', 'title']).toUpperCase();
        const student = pick(row, ['student', 'name', 'winner', 'participant']).toUpperCase();
        if (!prog || !student) continue;

        const rawDate = pick(row, ['date']);
        const parsedDate = /^\d{4}-\d{2}-\d{2}/.test(rawDate)
          ? rawDate.slice(0, 10)
          : new Date().toISOString().slice(0, 10);
        const rawMarks = pick(row, ['mark', 'score', 'point']);
        const rawTotal = pick(row, ['total', 'max', 'outof']);
        const grade = pick(row, ['grade']).toUpperCase();
        const rawRank = pick(row, ['rank', 'position', 'place']);
        const cond = pick(row, ['conducted', 'host', 'by']).toUpperCase();

        if (!grouped.has(prog)) {
          grouped.set(prog, {
            programName: prog,
            date: parsedDate,
            conductedBy: cond || session.username.toUpperCase(),
            entries: [],
            isDuplicate: existingNames.has(prog),
          });
        }

        grouped.get(prog)!.entries.push({
          id: makeId('xl'),
          studentName: student,
          marks: rawMarks !== '' && !Number.isNaN(Number(rawMarks)) ? Number(rawMarks) : null,
          totalMarks: rawTotal !== '' && !Number.isNaN(Number(rawTotal)) ? Number(rawTotal) : 100,
          grade,
          rank: rawRank !== '' && !Number.isNaN(Number(rawRank)) ? Number(rawRank) : null,
        });
      }

      const list = Array.from(grouped.values());
      if (list.length === 0) {
        setErrorMsg('No valid rows found. Include columns such as Program Name and Student Name (Marks, Total, Grade, Rank, Date are optional).');
        return;
      }

      setExcelPreview(list);
      setStatusMsg(`Detected ${list.length} program(s) from Excel. Review below and click Publish.`);
    } catch {
      setErrorMsg('Could not read the Excel file. Upload a valid .xlsx or .xls workbook.');
    }
  };

  const handlePublishExcel = async () => {
    const fresh = excelPreview.filter((p) => !p.isDuplicate);
    if (fresh.length === 0) {
      setErrorMsg('All programs in this sheet already exist.');
      return;
    }

    const created: CompetitionResult[] = fresh.map((p) =>
      normalizeResultRecord({
        id: makeId('res'),
        programName: p.programName,
        clubId: club.id,
        date: p.date,
        periodId: excelPeriodId,
        conductedBy: p.conductedBy,
        posterUrl: '',
        entries: assignRanksWithTies(p.entries),
        firstPlaceName: '',
        firstPlaceAdNo: '',
        secondPlaceName: '',
        secondPlaceAdNo: '',
        thirdPlaceName: '',
        thirdPlaceAdNo: '',
        pointsFirst: 50,
        pointsSecond: 30,
        pointsThird: 15,
      })
    );

    setSaving(true);
    setErrorMsg('');
    setStatusMsg('');
    try {
      const merged = await saveClubResults(
        club.id,
        [...created, ...clubPrograms],
        data.results.filter((r) => r.clubId !== club.id),
        session.token
      );
      onUpdateResults(merged);
      setExcelPreview([]);
      if (fileInputRef.current) fileInputRef.current.value = '';
      setStatusMsg(`Imported ${created.length} program(s) successfully! You can add posters later to earn 8 pts each.`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Excel import failed.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-8 pb-16">
      {/* Header Banner */}
      <section className="rounded-3xl border border-[var(--border-line)] bg-[var(--bg-surface)] p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div>
          <div className="text-xs font-mono uppercase tracking-wider text-[var(--accent-bright)] mb-1">
            Club Management Board
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[var(--ink-main)] tracking-tight">
            {club.name}
          </h1>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[var(--ink-muted)] mt-2">
            {activePeriod && (
              <span className="inline-flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-[var(--accent-bright)]" />
                Active Period: <strong className="text-[var(--ink-main)]">{activePeriod.name}</strong> ({activePeriod.startDate} → {activePeriod.endDate})
              </span>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="px-4 py-2.5 rounded-2xl bg-[var(--bg-canvas)] border border-[var(--border-line)] text-center">
            <div className="font-display text-2xl font-semibold text-[var(--accent-bright)] tabular-nums leading-none">
              {activePeriodPoints}
            </div>
            <div className="text-[11px] text-[var(--ink-muted)] mt-1">Period Pts</div>
          </div>
          <div className="px-4 py-2.5 rounded-2xl bg-[var(--bg-canvas)] border border-[var(--border-line)] text-center">
            <div className="font-display text-2xl font-semibold text-[#B47B1D] dark:text-[#E0A947] tabular-nums leading-none">
              {clubPrograms.length}
            </div>
            <div className="text-[11px] text-[var(--ink-muted)] mt-1">Programs</div>
          </div>
          <button
            type="button"
            onClick={() => setShowCreds((p) => !p)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-xl border border-[var(--border-line)] text-[var(--ink-main)] hover:border-[var(--accent-border)] cursor-pointer"
          >
            <KeyRound className="w-3.5 h-3.5" />
            <span>Club Login</span>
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
      </section>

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

      {/* Self-service Club Credentials Editor */}
      {(showCreds || activeSection === 'credentials') && (
        <form
          onSubmit={handleUpdateCreds}
          className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-line)] p-6 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h2 className="font-display text-xl font-semibold text-[var(--ink-main)]">
              Update Your Club Credentials
            </h2>
            <button
              type="button"
              onClick={() => setShowCreds(false)}
              className="p-1.5 rounded-lg text-[var(--ink-muted)] hover:bg-[var(--bg-subtle)] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[var(--ink-muted)] mb-1">
                Username
              </label>
              <input
                type="text"
                required
                value={newUsername}
                onChange={(e) => setNewUsername(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-line)] text-[var(--ink-main)]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--ink-muted)] mb-1">
                New Password (leave blank to keep current)
              </label>
              <input
                type="password"
                minLength={4}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="••••••"
                className="w-full px-3.5 py-2.5 text-sm rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-line)] text-[var(--ink-main)]"
              />
            </div>
          </div>
          <button
            type="submit"
            disabled={savingCreds}
            className="px-4 py-2 text-xs font-medium rounded-xl bg-[var(--accent)] text-white hover:bg-[var(--accent-hover)] disabled:opacity-60 cursor-pointer"
          >
            {savingCreds ? 'Updating...' : 'Save Club Login'}
          </button>
        </form>
      )}

      {/* Add Program & Publish Results Form */}
      {(!activeSection || activeSection === 'programs') && (
      <form
        onSubmit={handleSaveProgram}
        className="rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-line)] p-6 sm:p-8 space-y-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-line)] pb-4">
          <div>
            <h2 className="font-display text-2xl font-semibold text-[var(--ink-main)]">
              {editingId ? 'Edit Program & Results' : 'Add Program & Publish Results'}
            </h2>
            <p className="text-xs text-[var(--ink-muted)] mt-1">
              5 award points per conducted program · 8 points when a poster is uploaded.
            </p>
          </div>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="text-xs font-medium text-[var(--ink-muted)] hover:text-[var(--ink-main)] underline cursor-pointer"
            >
              Cancel Edit
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="lg:col-span-2">
            <label className="block text-xs font-medium text-[var(--ink-muted)] mb-1">
              Unique Program Name *
            </label>
            <input
              type="text"
              required
              value={programName}
              onChange={(e) => setProgramName(e.target.value)}
              placeholder="e.g., URDU POETIC QUIZ 2026"
              className="w-full px-3.5 py-2.5 text-sm uppercase rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-line)] text-[var(--ink-main)]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[var(--ink-muted)] mb-1">
              Date *
            </label>
            <input
              type="date"
              required
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-line)] text-[var(--ink-main)]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[var(--ink-muted)] mb-1">
              Result Period *
            </label>
            <select
              value={periodId}
              onChange={(e) => setPeriodId(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-line)] text-[var(--ink-main)]"
            >
              {data.periods.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.kind === 'active' ? 'Active' : 'Archive'})
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-end">
          <div>
            <label className="block text-xs font-medium text-[var(--ink-muted)] mb-1">
              Conducted By (Optional)
            </label>
            <input
              type="text"
              value={conductedBy}
              onChange={(e) => setConductedBy(e.target.value)}
              placeholder="Name of coordinator"
              className="w-full px-3.5 py-2.5 text-sm uppercase rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-line)] text-[var(--ink-main)]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[var(--ink-muted)] mb-1">
              Program Poster (Optional — boosts program from 5 to 8 pts)
            </label>
            <div className="flex items-center gap-2">
              <input
                type="url"
                value={posterUrl}
                onChange={(e) => setPosterUrl(e.target.value)}
                placeholder="Paste poster URL or upload"
                className="flex-1 px-3.5 py-2.5 text-sm rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-line)] text-[var(--ink-main)]"
              />
              <label className="inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-medium rounded-xl border border-[var(--border-line)] bg-[var(--bg-canvas)] hover:border-[var(--accent-border)] text-[var(--ink-main)] cursor-pointer shrink-0">
                <Upload className="w-3.5 h-3.5" />
                <span>{uploadingPoster ? '...' : 'Upload'}</span>
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => handleUploadPoster(e.target.files?.[0] || null)}
                />
              </label>
            </div>
          </div>
        </div>

        {posterUrl && (
          <div className="flex items-center gap-3 p-3 rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-line)]">
            <MediaFrame
              src={posterUrl}
              alt="Program poster preview"
              className="w-20 h-14 rounded-lg shrink-0"
              fallbackTitle={programName || 'Poster'}
            />
            <div className="text-xs text-[var(--ink-muted)] flex-1">
              Poster attached · <strong className="text-[var(--accent-bright)]">8 pts</strong> will be awarded to {club.name}.
            </div>
            <button
              type="button"
              onClick={() => setPosterUrl('')}
              className="text-xs text-red-600 dark:text-red-400 hover:underline cursor-pointer"
            >
              Remove
            </button>
          </div>
        )}

        {/* Participants / Winners List */}
        <div className="space-y-3 pt-2 border-t border-[var(--border-line)]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-display text-lg font-semibold text-[var(--ink-main)]">
                Participants & Marks
              </h3>
              <p className="text-xs text-[var(--ink-muted)]">
                Only Student Name is required. Equal marks automatically share the exact same rank.
              </p>
            </div>
            <button
              type="button"
              onClick={handleAddEntryRow}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-xl bg-[var(--accent-soft)] text-[var(--accent-bright)] hover:opacity-90 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Student</span>
            </button>
          </div>

          {entries.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[var(--border-line)] p-6 text-center text-xs text-[var(--ink-muted)]">
              No participants added yet. Click &ldquo;Add Student&rdquo; or save the program first and add results later.
            </div>
          ) : (
            <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
              {entries.map((row, idx) => {
                const autoRank = previewRanked[idx]?.rank;
                return (
                  <div
                    key={row.id}
                    className="grid grid-cols-12 gap-2 items-center p-2.5 rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-line)]"
                  >
                    <select
                      value={row.studentName}
                      onChange={(e) => handleUpdateEntry(idx, { studentName: e.target.value })}
                      className="col-span-12 sm:col-span-5 px-2.5 py-2 text-xs font-medium rounded-lg bg-[var(--bg-surface)] border border-[var(--border-line)] text-[var(--ink-main)]"
                    >
                      <option value="">Select student...</option>
                      {studentNames.map((n) => (
                        <option key={n} value={n}>
                          {n}
                        </option>
                      ))}
                    </select>

                    <input
                      type="number"
                      step="any"
                      value={row.marks ?? ''}
                      onChange={(e) =>
                        handleUpdateEntry(idx, {
                          marks: e.target.value === '' ? null : Number(e.target.value),
                        })
                      }
                      placeholder="Marks"
                      className="col-span-3 sm:col-span-2 px-2.5 py-2 text-xs rounded-lg bg-[var(--bg-surface)] border border-[var(--border-line)] text-[var(--ink-main)]"
                    />

                    <input
                      type="number"
                      step="any"
                      value={row.totalMarks ?? ''}
                      onChange={(e) =>
                        handleUpdateEntry(idx, {
                          totalMarks: e.target.value === '' ? null : Number(e.target.value),
                        })
                      }
                      placeholder="Out of"
                      className="col-span-3 sm:col-span-1 px-2 py-2 text-xs rounded-lg bg-[var(--bg-surface)] border border-[var(--border-line)] text-[var(--ink-main)]"
                    />

                    <input
                      type="text"
                      value={row.grade ?? ''}
                      onChange={(e) => handleUpdateEntry(idx, { grade: e.target.value })}
                      placeholder="Grade"
                      className="col-span-2 sm:col-span-1 px-2 py-2 text-xs uppercase rounded-lg bg-[var(--bg-surface)] border border-[var(--border-line)] text-[var(--ink-main)]"
                    />

                    <input
                      type="number"
                      min={1}
                      value={row.rank ?? ''}
                      onChange={(e) =>
                        handleUpdateEntry(idx, {
                          rank: e.target.value === '' ? null : Number(e.target.value),
                        })
                      }
                      placeholder={autoRank ? `Auto ${autoRank}` : 'Rank'}
                      className="col-span-3 sm:col-span-2 px-2.5 py-2 text-xs rounded-lg bg-[var(--bg-surface)] border border-[var(--border-line)] text-[var(--ink-main)]"
                    />

                    <button
                      type="button"
                      onClick={() => handleRemoveEntry(idx)}
                      aria-label="Remove participant"
                      className="col-span-1 flex items-center justify-center p-1.5 rounded-lg text-red-500 hover:bg-red-50 dark:hover:bg-red-950/30 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="flex items-center justify-end gap-3 pt-2">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-6 py-2.5 text-sm font-medium rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white disabled:opacity-60 cursor-pointer"
          >
            <Trophy className="w-4 h-4" />
            <span>{saving ? 'Saving...' : editingId ? 'Update Program' : 'Publish Program & Result'}</span>
          </button>
        </div>
      </form>
      )}

      {/* Excel Bulk Importer */}
      {(!activeSection || activeSection === 'excel') && (
      <section className="rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-line)] p-6 sm:p-8 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl font-semibold text-[var(--ink-main)] flex items-center gap-2">
              <FileSpreadsheet className="w-5 h-5 text-[var(--accent-bright)]" />
              <span>Import Results from Excel (.xlsx)</span>
            </h2>
            <p className="text-xs text-[var(--ink-muted)] mt-1">
              Upload a spreadsheet with columns like Program Name, Student Name, Marks, Total, Grade, Rank, Date. Duplicate program names are skipped automatically.
            </p>
          </div>
          <label className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-medium rounded-xl bg-[var(--accent-soft)] text-[var(--accent-bright)] cursor-pointer shrink-0">
            <Upload className="w-4 h-4" />
            <span>Choose Excel File</span>
            <input
              ref={fileInputRef}
              type="file"
              accept=".xlsx,.xls,.csv"
              className="hidden"
              onChange={(e) => handleExcelFile(e.target.files?.[0] || null)}
            />
          </label>
        </div>

        {excelPreview.length > 0 && (
          <div className="space-y-4 pt-3 border-t border-[var(--border-line)]">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-xs text-[var(--ink-muted)]">
                <span>Assign Period:</span>
                <select
                  value={excelPeriodId}
                  onChange={(e) => setExcelPeriodId(e.target.value)}
                  className="px-3 py-1.5 rounded-lg bg-[var(--bg-canvas)] border border-[var(--border-line)] text-[var(--ink-main)]"
                >
                  {data.periods.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setExcelPreview([])}
                  className="px-3 py-1.5 text-xs rounded-lg border border-[var(--border-line)] text-[var(--ink-muted)] cursor-pointer"
                >
                  Clear
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={handlePublishExcel}
                  className="inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-medium rounded-lg bg-[var(--accent)] text-white cursor-pointer"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>Publish {excelPreview.filter((p) => !p.isDuplicate).length} Program(s)</span>
                </button>
              </div>
            </div>

            <div className="max-h-56 overflow-y-auto space-y-2 pr-1">
              {excelPreview.map((p) => (
                <div
                  key={p.programName}
                  className={`flex items-center justify-between gap-3 p-3 rounded-xl border text-xs ${
                    p.isDuplicate
                      ? 'bg-amber-50/60 dark:bg-amber-950/20 border-amber-300 dark:border-amber-800'
                      : 'bg-[var(--bg-canvas)] border-[var(--border-line)]'
                  }`}
                >
                  <div>
                    <div className="font-semibold text-[var(--ink-main)]">{p.programName}</div>
                    <div className="text-[var(--ink-muted)]">
                      {p.entries.length} student(s) · {p.date}
                    </div>
                  </div>
                  <span className="font-mono text-[11px] font-semibold">
                    {p.isDuplicate ? 'SKIP (Duplicate)' : 'READY'}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>
      )}

      {/* Scrollable Club Programs List (3 visible nicely, scroll for rest) */}
      {(!activeSection || activeSection === 'programs') && (
      <section className="rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-line)] p-6 sm:p-8 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-2xl font-semibold text-[var(--ink-main)]">
            Published Programs ({clubPrograms.length})
          </h2>
          <div className="text-xs font-mono text-[var(--ink-muted)]">
            Total Club Points: <strong className="text-[var(--accent-bright)]">{allTimePoints} pts</strong>
          </div>
        </div>

        {clubPrograms.length === 0 ? (
          <p className="text-sm text-[var(--ink-muted)] py-6 text-center">
            No programs published yet. Add your first program above.
          </p>
        ) : (
          <div className="max-h-[340px] overflow-y-auto space-y-3 pr-1">
            {clubPrograms.map((res) => {
              const pts = getProgramClubPoints(res);
              const periodName = data.periods.find((p) => p.id === res.periodId)?.name || 'General';
              return (
                <div
                  key={res.id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-2xl bg-[var(--bg-canvas)] border border-[var(--border-line)]"
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <div className="w-14 h-12 rounded-xl overflow-hidden bg-[var(--bg-subtle)] shrink-0 flex items-center justify-center">
                      {res.posterUrl ? (
                        <MediaFrame
                          src={res.posterUrl}
                          alt={res.programName}
                          className="w-full h-full"
                          fallbackTitle={res.programName}
                        />
                      ) : (
                        <ImageIcon className="w-4 h-4 text-[var(--ink-muted)]" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <div className="font-display text-base font-semibold text-[var(--ink-main)] truncate">
                        {res.programName}
                      </div>
                      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-xs text-[var(--ink-muted)] mt-0.5">
                        <span className="font-mono tabular-nums">{res.date}</span>
                        <span>·</span>
                        <span>{periodName}</span>
                        <span>·</span>
                        <span>{res.entries?.length || 0} entries</span>
                        <span>·</span>
                        <span className="font-semibold text-[var(--accent-bright)]">
                          {pts} pts {pts === 8 ? '(Poster)' : '(No Poster)'}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleLoadProgram(res)}
                      className="px-3 py-1.5 text-xs font-medium rounded-lg border border-[var(--border-line)] bg-[var(--bg-surface)] hover:border-[var(--accent-border)] text-[var(--ink-main)] cursor-pointer"
                    >
                      Edit / Results
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteProgram(res)}
                      aria-label={`Delete ${res.programName}`}
                      className="p-2 rounded-lg text-red-500 hover:bg-red-50 dark:hover:bg-red-950/30 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
      )}
    </div>
  );
}
