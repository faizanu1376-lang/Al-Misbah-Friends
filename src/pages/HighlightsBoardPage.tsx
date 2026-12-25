import { LogOut, Sparkles, Trash2, Upload } from 'lucide-react';
import { useMemo, useState } from 'react';
import { MediaFrame } from '../components/MediaFrame';
import { saveHighlights, uploadGalleryMedia } from '../lib/api';
import type { ClassDataState, HighlightEntry } from '../types';
import type { RoleSession } from './RoleLoginPage';

interface HighlightsBoardPageProps {
  data: ClassDataState;
  session: RoleSession;
  onUpdateHighlights: (items: HighlightEntry[]) => void;
  onLogout: () => void;
}

export function HighlightsBoardPage({
  data,
  session,
  onUpdateHighlights,
  onLogout,
}: HighlightsBoardPageProps) {
  const studentNames = useMemo(
    () => Array.from(new Set(data.students.map((s) => s.name.trim().toUpperCase()))).sort(),
    [data.students]
  );

  const [editingId, setEditingId] = useState<string | null>(null);
  const [programName, setProgramName] = useState('');
  const [studentName, setStudentName] = useState(studentNames[0] || '');
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [prize, setPrize] = useState('');
  const [points, setPoints] = useState<number>(20);
  const [posterUrl, setPosterUrl] = useState('');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const resetForm = () => {
    setEditingId(null);
    setProgramName('');
    setStudentName(studentNames[0] || '');
    setDate(new Date().toISOString().slice(0, 10));
    setPrize('');
    setPoints(20);
    setPosterUrl('');
    setNotes('');
  };

  const handleUpload = async (file: File | null) => {
    if (!file) return;
    setUploading(true);
    setErrorMsg('');
    try {
      const up = await uploadGalleryMedia(file, session.token);
      setPosterUrl(up.url);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setUploading(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setErrorMsg('');
    setStatusMsg('');

    const item: HighlightEntry = {
      id: editingId || `hl-${Date.now()}`,
      programName: programName.trim().toUpperCase(),
      studentName: studentName.trim().toUpperCase(),
      date,
      prize: prize.trim(),
      points: Number(points) || 0,
      posterUrl: posterUrl.trim(),
      notes: notes.trim(),
    };

    const next = editingId
      ? data.highlights.map((h) => (h.id === editingId ? item : h))
      : [item, ...data.highlights];

    try {
      await saveHighlights(next, session.token);
      onUpdateHighlights(next);
      setStatusMsg(editingId ? 'Highlight updated.' : 'Highlight added.');
      resetForm();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not save highlight.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    setSaving(true);
    setErrorMsg('');
    try {
      const next = data.highlights.filter((h) => h.id !== id);
      await saveHighlights(next, session.token);
      onUpdateHighlights(next);
      if (editingId === id) resetForm();
      setStatusMsg('Highlight removed.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not delete highlight.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-8 pb-16">
      <div className="rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-line)] p-6 sm:p-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="text-xs font-mono uppercase tracking-wider text-[var(--accent-bright)] mb-1">
            Highlights Management Board
          </div>
          <h1 className="font-display text-3xl font-semibold text-[var(--ink-main)]">
            Highlighted Programs
          </h1>
          <p className="text-xs text-[var(--ink-muted)] mt-1">
            Add inter-school and campus honors — they automatically appear in All Programs, and upcoming dates also show in Announcements.
          </p>
        </div>
        <button
          onClick={onLogout}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-xl border border-[var(--border-line)] text-red-600 dark:text-red-400 cursor-pointer"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>Sign Out</span>
        </button>
      </div>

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

      <form
        onSubmit={handleSave}
        className="rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-line)] p-6 sm:p-8 space-y-4"
      >
        <h2 className="font-display text-xl font-semibold text-[var(--ink-main)] flex items-center gap-2">
          <Sparkles className="w-5 h-5 text-[var(--accent-bright)]" />
          <span>{editingId ? 'Edit Highlight' : 'Add Highlight Entry'}</span>
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-medium text-[var(--ink-muted)] mb-1">Program Name *</label>
            <input
              type="text"
              required
              value={programName}
              onChange={(e) => setProgramName(e.target.value)}
              placeholder="e.g., SPELLING BEE FINALS"
              className="w-full px-3.5 py-2.5 text-sm uppercase rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-line)] text-[var(--ink-main)]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[var(--ink-muted)] mb-1">Student Name *</label>
            <select
              required
              value={studentName}
              onChange={(e) => setStudentName(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-line)] text-[var(--ink-main)]"
            >
              {studentNames.map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-[var(--ink-muted)] mb-1">Date *</label>
            <input
              type="date"
              required
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-line)] text-[var(--ink-main)]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[var(--ink-muted)] mb-1">Prize / Distinction *</label>
            <input
              type="text"
              required
              value={prize}
              onChange={(e) => setPrize(e.target.value)}
              placeholder="e.g., 1st Place · Gold Medal"
              className="w-full px-3.5 py-2.5 text-sm rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-line)] text-[var(--ink-main)]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[var(--ink-muted)] mb-1">Merit Points</label>
            <input
              type="number"
              min={0}
              value={points}
              onChange={(e) => setPoints(Number(e.target.value))}
              className="w-full px-3.5 py-2.5 text-sm rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-line)] text-[var(--ink-main)]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[var(--ink-muted)] mb-1">Poster (Optional)</label>
            <div className="flex gap-2">
              <input
                type="url"
                value={posterUrl}
                onChange={(e) => setPosterUrl(e.target.value)}
                placeholder="URL or upload"
                className="flex-1 px-3 py-2.5 text-sm rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-line)] text-[var(--ink-main)]"
              />
              <label className="inline-flex items-center px-3 py-2 text-xs font-medium rounded-xl border border-[var(--border-line)] bg-[var(--bg-canvas)] cursor-pointer shrink-0">
                <Upload className="w-3.5 h-3.5 mr-1" />
                {uploading ? '...' : 'Up'}
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => handleUpload(e.target.files?.[0] || null)}
                />
              </label>
            </div>
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-[var(--ink-muted)] mb-1">Notes (Optional)</label>
          <textarea
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            className="w-full px-3.5 py-2.5 text-sm rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-line)] text-[var(--ink-main)]"
          />
        </div>

        <div className="flex justify-end gap-2">
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="px-4 py-2 text-xs rounded-xl border border-[var(--border-line)] text-[var(--ink-muted)] cursor-pointer"
            >
              Cancel
            </button>
          )}
          <button
            type="submit"
            disabled={saving}
            className="px-5 py-2.5 text-sm font-medium rounded-xl bg-[var(--accent)] text-white hover:bg-[var(--accent-hover)] disabled:opacity-60 cursor-pointer"
          >
            {saving ? 'Saving...' : editingId ? 'Update Highlight' : 'Add Highlight'}
          </button>
        </div>
      </form>

      <section className="rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-line)] p-6 sm:p-8 space-y-3">
        <h2 className="font-display text-xl font-semibold text-[var(--ink-main)]">
          Recorded Highlights ({data.highlights.length})
        </h2>
        <div className="max-h-96 overflow-y-auto space-y-3 pr-1">
          {data.highlights.map((h) => (
            <div
              key={h.id}
              className="flex items-center justify-between gap-4 p-4 rounded-2xl bg-[var(--bg-canvas)] border border-[var(--border-line)]"
            >
              <div className="flex items-center gap-3 min-w-0">
                {h.posterUrl && (
                  <MediaFrame
                    src={h.posterUrl}
                    alt={h.programName}
                    className="w-16 h-12 rounded-lg shrink-0"
                    fallbackTitle={h.programName}
                  />
                )}
                <div className="min-w-0">
                  <div className="font-display text-base font-semibold text-[var(--ink-main)] truncate">
                    {h.programName}
                  </div>
                  <div className="text-xs text-[var(--ink-muted)]">
                    <strong className="text-[var(--ink-main)]">{h.studentName}</strong> · {h.prize} · {h.date} · <span className="font-mono text-[var(--accent-bright)]">+{h.points} pts</span>
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setEditingId(h.id);
                    setProgramName(h.programName);
                    setStudentName(h.studentName);
                    setDate(h.date);
                    setPrize(h.prize);
                    setPoints(h.points);
                    setPosterUrl(h.posterUrl || '');
                    setNotes(h.notes || '');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="px-3 py-1.5 text-xs rounded-lg border border-[var(--border-line)] cursor-pointer"
                >
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(h.id)}
                  className="p-1.5 rounded-lg text-red-500 hover:bg-red-50 dark:hover:bg-red-950/30 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
