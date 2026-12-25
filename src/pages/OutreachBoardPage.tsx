import { Globe, LogOut, Trash2, Upload } from 'lucide-react';
import { useMemo, useState } from 'react';
import { MediaFrame } from '../components/MediaFrame';
import { saveOutreach, uploadGalleryMedia } from '../lib/api';
import type { ClassDataState, OutreachEntry } from '../types';
import type { RoleSession } from './RoleLoginPage';

interface OutreachBoardPageProps {
  data: ClassDataState;
  session: RoleSession;
  onUpdateOutreach: (items: OutreachEntry[]) => void;
  onLogout: () => void;
}

const WORK_TYPES = ['Article', 'Essay', 'Poem', 'Story', 'Review', 'Column', 'Other'];

export function OutreachBoardPage({
  data,
  session,
  onUpdateOutreach,
  onLogout,
}: OutreachBoardPageProps) {
  const studentNames = useMemo(
    () => Array.from(new Set(data.students.map((s) => s.name.trim().toUpperCase()))).sort(),
    [data.students]
  );

  const [editingId, setEditingId] = useState<string | null>(null);
  const [studentName, setStudentName] = useState(studentNames[0] || '');
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [topic, setTopic] = useState('');
  const [platform, setPlatform] = useState('');
  const [workType, setWorkType] = useState('Article');
  const [points, setPoints] = useState<number>(10);
  const [linkUrl, setLinkUrl] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const resetForm = () => {
    setEditingId(null);
    setStudentName(studentNames[0] || '');
    setDate(new Date().toISOString().slice(0, 10));
    setTopic('');
    setPlatform('');
    setWorkType('Article');
    setPoints(10);
    setLinkUrl('');
    setImageUrl('');
  };

  const handleUploadPhoto = async (file: File | null) => {
    if (!file) return;
    setUploading(true);
    setErrorMsg('');
    try {
      const up = await uploadGalleryMedia(file, session.token);
      setImageUrl(up.url);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Photo upload failed.');
    } finally {
      setUploading(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setErrorMsg('');
    setStatusMsg('');

    const item: OutreachEntry = {
      id: editingId || `out-${Date.now()}`,
      studentName: studentName.trim().toUpperCase(),
      date,
      topic: topic.trim(),
      platform: platform.trim(),
      workType,
      points: Number(points) || 10,
      linkUrl: linkUrl.trim(),
      imageUrl: imageUrl.trim(),
    };

    const next = editingId
      ? data.outreach.map((o) => (o.id === editingId ? item : o))
      : [item, ...data.outreach];

    try {
      await saveOutreach(next, session.token);
      onUpdateOutreach(next);
      setStatusMsg(editingId ? 'Publication updated.' : 'Publication recorded (+points added to student).');
      resetForm();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not save outreach entry.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    setSaving(true);
    setErrorMsg('');
    try {
      const next = data.outreach.filter((o) => o.id !== id);
      await saveOutreach(next, session.token);
      onUpdateOutreach(next);
      if (editingId === id) resetForm();
      setStatusMsg('Publication removed.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not delete entry.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-8 pb-16">
      <div className="rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-line)] p-6 sm:p-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="text-xs font-mono uppercase tracking-wider text-[var(--accent-bright)] mb-1">
            Outreach Management Board
          </div>
          <h1 className="font-display text-3xl font-semibold text-[var(--ink-main)]">
            Outreach Published
          </h1>
          <p className="text-xs text-[var(--ink-muted)] mt-1">
            Record poems, essays, and articles published on external websites or apps (default +10 pts).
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
          <Globe className="w-5 h-5 text-[var(--accent-bright)]" />
          <span>{editingId ? 'Edit Publication' : 'Add Outreach Publication'}</span>
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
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
            <label className="block text-xs font-medium text-[var(--ink-muted)] mb-1">Topic / Title *</label>
            <input
              type="text"
              required
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="Title of published piece"
              className="w-full px-3.5 py-2.5 text-sm rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-line)] text-[var(--ink-main)]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[var(--ink-muted)] mb-1">Web / App / Journal Name *</label>
            <input
              type="text"
              required
              value={platform}
              onChange={(e) => setPlatform(e.target.value)}
              placeholder="e.g., Campus Digest Online"
              className="w-full px-3.5 py-2.5 text-sm rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-line)] text-[var(--ink-main)]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[var(--ink-muted)] mb-1">Work Type</label>
            <select
              value={workType}
              onChange={(e) => setWorkType(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-line)] text-[var(--ink-main)]"
            >
              {WORK_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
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
            <label className="block text-xs font-medium text-[var(--ink-muted)] mb-1">Points</label>
            <input
              type="number"
              min={0}
              value={points}
              onChange={(e) => setPoints(Number(e.target.value))}
              className="w-full px-3.5 py-2.5 text-sm rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-line)] text-[var(--ink-main)]"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-[var(--ink-muted)] mb-1">Publication Link (Optional)</label>
            <input
              type="url"
              value={linkUrl}
              onChange={(e) => setLinkUrl(e.target.value)}
              placeholder="https://..."
              className="w-full px-3.5 py-2.5 text-sm rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-line)] text-[var(--ink-main)]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[var(--ink-muted)] mb-1">Photo (URL or Upload)</label>
            <div className="flex gap-2">
              <input
                type="url"
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
                placeholder="Paste photo URL or upload"
                className="flex-1 px-3.5 py-2.5 text-sm rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-line)] text-[var(--ink-main)]"
              />
              <label className="inline-flex items-center px-3 py-2 text-xs font-medium rounded-xl border border-[var(--border-line)] bg-[var(--bg-canvas)] cursor-pointer shrink-0">
                <Upload className="w-3.5 h-3.5 mr-1" />
                {uploading ? '...' : 'Upload'}
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => handleUploadPhoto(e.target.files?.[0] || null)}
                />
              </label>
            </div>
          </div>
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
            {saving ? 'Saving...' : editingId ? 'Update Entry' : 'Publish Outreach Entry'}
          </button>
        </div>
      </form>

      <section className="rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-line)] p-6 sm:p-8 space-y-3">
        <h2 className="font-display text-xl font-semibold text-[var(--ink-main)]">
          Recorded Publications ({data.outreach.length})
        </h2>
        <div className="max-h-96 overflow-y-auto space-y-3 pr-1">
          {data.outreach.map((o) => (
            <div
              key={o.id}
              className="flex items-center justify-between gap-4 p-4 rounded-2xl bg-[var(--bg-canvas)] border border-[var(--border-line)]"
            >
              <div className="flex items-center gap-3 min-w-0">
                {o.imageUrl && (
                  <MediaFrame
                    src={o.imageUrl}
                    alt={o.topic}
                    className="w-16 h-12 rounded-lg shrink-0"
                    fallbackTitle={o.topic}
                  />
                )}
                <div className="min-w-0">
                  <div className="font-display text-base font-semibold text-[var(--ink-main)] truncate">
                    {o.topic}
                  </div>
                  <div className="text-xs text-[var(--ink-muted)]">
                    <strong className="text-[var(--ink-main)]">{o.studentName}</strong> · {o.workType} · {o.platform} · {o.date} · <span className="font-mono text-[var(--accent-bright)]">+{o.points} pts</span>
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setEditingId(o.id);
                    setStudentName(o.studentName);
                    setDate(o.date);
                    setTopic(o.topic);
                    setPlatform(o.platform);
                    setWorkType(o.workType);
                    setPoints(o.points);
                    setLinkUrl(o.linkUrl || '');
                    setImageUrl(o.imageUrl || '');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="px-3 py-1.5 text-xs rounded-lg border border-[var(--border-line)] cursor-pointer"
                >
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(o.id)}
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
