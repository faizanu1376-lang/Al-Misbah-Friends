import { ChevronRight, Search } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { DetailView } from '../components/DetailView';
import { PodiumResultCard } from '../components/PodiumResultCard';
import { assignRanksWithTies, getPodiumGroups } from '../lib/scoring';
import type { Club, CompetitionResult, Member, ResultPeriod } from '../types';

interface ResultsPageProps {
  results: CompetitionResult[];
  clubs: Club[];
  students: Member[];
  periods: ResultPeriod[];
  onSelectPerson?: (name: string, adNo?: string) => void;
  initialResultId?: string | null;
  onConsumeInitialResult?: () => void;
}

export function ResultsPage({
  results,
  clubs,
  students,
  periods,
  onSelectPerson,
  initialResultId,
  onConsumeInitialResult,
}: ResultsPageProps) {
  const [search, setSearch] = useState('');
  const [selectedClub, setSelectedClub] = useState('all');
  const [selectedStudent, setSelectedStudent] = useState('all');
  const [selectedPeriod, setSelectedPeriod] = useState('all');
  const [selectedResult, setSelectedResult] = useState<CompetitionResult | null>(() =>
    initialResultId ? results.find((r) => r.id === initialResultId) || null : null
  );

  useEffect(() => {
    if (!initialResultId) return;
    const hit = results.find((r) => r.id === initialResultId) || null;
    if (hit) {
      setSelectedResult(hit);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
    onConsumeInitialResult?.();
  }, [initialResultId, results, onConsumeInitialResult]);

  const clubMap = useMemo(() => new Map(clubs.map((c) => [c.id, c.name])), [clubs]);
  const studentNames = useMemo(
    () => Array.from(new Set(students.map((s) => s.name.trim().toUpperCase()))).sort(),
    [students]
  );
  const avatarByName = useMemo(() => {
    const map = new Map<string, string>();
    for (const s of students) {
      if (s.avatarUrl && s.avatarUrl.trim()) {
        map.set(s.name.trim().toUpperCase(), s.avatarUrl.trim());
      }
    }
    return map;
  }, [students]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...results]
      .sort((a, b) => b.date.localeCompare(a.date))
      .filter((item) => {
        if (selectedPeriod !== 'all' && item.periodId !== selectedPeriod) return false;
        if (selectedClub !== 'all' && item.clubId !== selectedClub) return false;

        const allNames = (item.entries || []).map((e) => e.studentName.trim().toUpperCase());
        if (selectedStudent !== 'all' && !allNames.includes(selectedStudent)) return false;

        if (!q) return true;
        const clubName = (clubMap.get(item.clubId) || '').toLowerCase();
        const matchesProgram = item.programName.toLowerCase().includes(q);
        const matchesStudent = allNames.some((n) => n.toLowerCase().includes(q));
        return matchesProgram || matchesStudent || clubName.includes(q);
      });
  }, [results, selectedPeriod, selectedClub, selectedStudent, search, clubMap]);

  // If a specific student is selected/typed, show their personal result ledger right under the search bar!
  const studentLedger = useMemo(() => {
    const target = selectedStudent !== 'all' ? selectedStudent : '';
    if (!target) return [];
    const rows: Array<{
      id: string;
      result: CompetitionResult;
      programName: string;
      clubName: string;
      date: string;
      rank: number | null | undefined;
      marks?: number | null;
      totalMarks?: number | null;
      grade?: string;
    }> = [];
    for (const res of results) {
      const { first, second, third, others } = getPodiumGroups(res);
      const all = [...first, ...second, ...third, ...others];
      const hit = all.find((e) => e.studentName.trim().toUpperCase() === target);
      if (hit) {
        rows.push({
          id: `${res.id}-${hit.id}`,
          result: res,
          programName: res.programName,
          clubName: clubMap.get(res.clubId) || 'AL-MISBAH',
          date: res.date,
          rank: hit.rank,
          marks: hit.marks,
          totalMarks: hit.totalMarks,
          grade: hit.grade,
        });
      }
    }
    return rows.sort((a, b) => b.date.localeCompare(a.date));
  }, [selectedStudent, results, clubMap]);

  if (selectedResult) {
    const clubName = clubMap.get(selectedResult.clubId) || 'AL-MISBAH FRIENDS';
    const rankedEntries = assignRanksWithTies(selectedResult.entries || []);
    const others = [...results]
      .sort((a, b) => b.date.localeCompare(a.date))
      .filter((r) => r.id !== selectedResult.id);

    return (
      <DetailView
        backLabel="Back to Results"
        onBack={() => setSelectedResult(null)}
        badge="Competition Result"
        title={selectedResult.programName}
        subtitle={`${clubName} · ${selectedResult.date}`}
        hideHeroImage
        meta={[
          { label: 'Club', value: clubName },
          { label: 'Date', value: selectedResult.date },
          ...(selectedResult.conductedBy
            ? [{ label: 'Conducted By', value: selectedResult.conductedBy }]
            : []),
          { label: 'Entries', value: String(rankedEntries.length) },
        ]}
        moreHeading="Other Competition Results"
        moreItems={others.map((r) => ({
          id: r.id,
          title: r.programName,
          subtitle: `1st: ${r.firstPlaceName || '—'} · 2nd: ${r.secondPlaceName || '—'} · 3rd: ${r.thirdPlaceName || '—'}`,
          badge: clubMap.get(r.clubId) || 'Club',
          imageUrl: r.posterUrl,
          meta: r.date,
          onSelect: () => setSelectedResult(r),
        }))}
        emptyMoreText="No other competition results published yet."
      >
        <div className="space-y-6">
          <div className="max-w-2xl">
            <PodiumResultCard
              result={selectedResult}
              clubName={clubName}
              avatarByName={avatarByName}
              onSelectWinner={onSelectPerson}
            />
          </div>

          {rankedEntries.length > 0 && (
            <div className="space-y-3">
              <h3 className="font-display text-xl font-semibold text-[var(--ink-main)]">
                Complete Standings
              </h3>
              <div className="overflow-x-auto rounded-2xl border border-[var(--border-line)]">
                <table className="w-full text-left text-sm">
                  <thead className="bg-[var(--bg-canvas)] text-[11px] uppercase tracking-wider text-[var(--ink-muted)]">
                    <tr>
                      <th className="px-4 py-3 font-semibold">Rank</th>
                      <th className="px-4 py-3 font-semibold">Student</th>
                      <th className="px-4 py-3 font-semibold">Marks</th>
                      <th className="px-4 py-3 font-semibold">Grade</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-line)]">
                    {rankedEntries.map((entry) => (
                      <tr key={entry.id} className="hover:bg-[var(--bg-subtle)]/50">
                        <td className="px-4 py-3 font-mono font-semibold text-[var(--accent-bright)]">
                          {entry.rank ? `#${entry.rank}` : '—'}
                        </td>
                        <td className="px-4 py-3">
                          <button
                            type="button"
                            onClick={() => onSelectPerson?.(entry.studentName)}
                            className="font-semibold text-[var(--ink-main)] hover:text-[var(--accent-bright)] hover:underline cursor-pointer"
                          >
                            {entry.studentName}
                          </button>
                        </td>
                        <td className="px-4 py-3 font-mono tabular-nums text-[var(--ink-muted)]">
                          {typeof entry.marks === 'number'
                            ? `${entry.marks}${entry.totalMarks ? ` / ${entry.totalMarks}` : ''}`
                            : '—'}
                        </td>
                        <td className="px-4 py-3 font-mono font-semibold text-[#B47B1D] dark:text-[#E0A947]">
                          {entry.grade || '—'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </DetailView>
    );
  }

  return (
    <div className="space-y-8 pb-12">
      {/* Header cleanly above the search area */}
      <div className="border-b border-[var(--border-line)] pb-6">
        <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[var(--ink-main)] tracking-tight">
          Competition Results
        </h1>
        <p className="text-sm text-[var(--ink-muted)] mt-2 max-w-2xl leading-relaxed">
          Public search with no login required — look up any student name, select a club, or search by program name to view 1st, 2nd, and 3rd honors.
        </p>
      </div>

      {/* Extra breathing room so search bar sits cleanly below the intro */}
      <div className="pt-4 sm:pt-6">
        <div className="bg-[var(--bg-surface)] border border-[var(--border-line)] rounded-2xl p-5 sm:p-6 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
            <div className="md:col-span-5 relative">
              <Search className="w-4 h-4 text-[var(--ink-muted)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                list="program-student-suggestions"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Type program name or student name..."
                className="w-full pl-10 pr-4 py-2.5 text-sm rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-line)] text-[var(--ink-main)] placeholder:text-[var(--ink-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-border)]"
              />
              <datalist id="program-student-suggestions">
                {results.map((r) => (
                  <option key={r.id} value={r.programName} />
                ))}
                {studentNames.map((n) => (
                  <option key={n} value={n} />
                ))}
              </datalist>
            </div>

            <select
              value={selectedStudent}
              onChange={(e) => setSelectedStudent(e.target.value)}
              aria-label="Select student name"
              className="md:col-span-3 px-3.5 py-2.5 text-sm rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-line)] text-[var(--ink-main)] cursor-pointer"
            >
              <option value="all">All Students</option>
              {studentNames.map((name) => (
                <option key={name} value={name}>{name}</option>
              ))}
            </select>

            <select
              value={selectedClub}
              onChange={(e) => setSelectedClub(e.target.value)}
              aria-label="Select club"
              className="md:col-span-2 px-3.5 py-2.5 text-sm rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-line)] text-[var(--ink-main)] cursor-pointer"
            >
              <option value="all">All Clubs</option>
              {clubs.map((club) => (
                <option key={club.id} value={club.id}>{club.name}</option>
              ))}
            </select>

            <select
              value={selectedPeriod}
              onChange={(e) => setSelectedPeriod(e.target.value)}
              aria-label="Select award period"
              className="md:col-span-2 px-3.5 py-2.5 text-sm rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-line)] text-[var(--ink-main)] cursor-pointer"
            >
              <option value="all">All Periods</option>
              {periods.map((p) => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </select>
          </div>

          <div className="flex items-center justify-between text-xs text-[var(--ink-muted)]">
            <span className="font-mono tabular-nums">Showing {filtered.length} programs</span>
            {(search || selectedClub !== 'all' || selectedStudent !== 'all' || selectedPeriod !== 'all') && (
              <button
                onClick={() => {
                  setSearch('');
                  setSelectedClub('all');
                  setSelectedStudent('all');
                  setSelectedPeriod('all');
                }}
                className="text-[var(--accent-bright)] font-medium hover:underline cursor-pointer"
              >
                Reset Search
              </button>
            )}
          </div>

          {/* Student Summary Strip right under search bar when a student is selected */}
          {selectedStudent !== 'all' && (
            <div className="pt-4 border-t border-[var(--border-line)] space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-[var(--ink-main)]">
                  ALL RESULTS FOR {selectedStudent} ({studentLedger.length})
                </span>
                <button
                  onClick={() => onSelectPerson?.(selectedStudent)}
                  className="text-xs font-medium text-[var(--accent-bright)] hover:underline cursor-pointer"
                >
                  Open Full Profile
                </button>
              </div>
              {studentLedger.length === 0 ? (
                <p className="text-xs text-[var(--ink-muted)]">No results published yet for {selectedStudent}.</p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                  {studentLedger.map((row) => (
                    <button
                      type="button"
                      key={row.id}
                      onClick={() => {
                        setSelectedResult(row.result);
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      className="text-left p-3 rounded-xl bg-[var(--bg-subtle)] border border-[var(--border-line)] hover:border-[var(--accent-border)] transition-colors text-xs cursor-pointer"
                    >
                      <div className="font-semibold text-[var(--ink-main)] truncate">{row.programName}</div>
                      <div className="text-[var(--ink-muted)] mt-0.5">
                        {row.clubName} · <span className="font-mono tabular-nums">{row.date}</span>
                      </div>
                      <div className="font-mono tabular-nums text-[var(--accent-bright)] font-semibold mt-1">
                        {row.rank ? `Rank #${row.rank}` : 'Participant'}
                        {typeof row.marks === 'number' ? ` · ${row.marks}${row.totalMarks ? `/${row.totalMarks}` : ''}` : ''}
                        {row.grade ? ` · Grade ${row.grade}` : ''}
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Results List */}
      {filtered.length === 0 ? (
        <div className="bg-[var(--bg-surface)] border border-[var(--border-line)] rounded-2xl p-12 text-center text-sm text-[var(--ink-muted)]">
          No competition results matched your search.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {filtered.map((result) => (
            <div key={result.id} className="flex flex-col gap-2">
              <PodiumResultCard
                result={result}
                clubName={clubMap.get(result.clubId) || 'AL-MISBAH FRIENDS'}
                avatarByName={avatarByName}
                onOpenResult={() => {
                  setSelectedResult(result);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
              />
              <button
                type="button"
                onClick={() => {
                  setSelectedResult(result);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[var(--border-line)] bg-[var(--bg-surface)] px-4 py-2 text-xs font-semibold text-[var(--ink-main)] transition-colors hover:border-[var(--accent-border)] hover:text-[var(--accent-bright)] cursor-pointer"
              >
                <span>Open Full Result</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
