import { Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import { PodiumResultCard } from '../components/PodiumResultCard';
import { getPodiumGroups } from '../lib/scoring';
import type { Club, CompetitionResult, Member, ResultPeriod } from '../types';

interface ResultsPageProps {
  results: CompetitionResult[];
  clubs: Club[];
  students: Member[];
  periods: ResultPeriod[];
  onSelectPerson?: (name: string, adNo?: string) => void;
}

export function ResultsPage({
  results,
  clubs,
  students,
  periods,
  onSelectPerson,
}: ResultsPageProps) {
  const [search, setSearch] = useState('');
  const [selectedClub, setSelectedClub] = useState('all');
  const [selectedStudent, setSelectedStudent] = useState('all');
  const [selectedPeriod, setSelectedPeriod] = useState('all');

  const clubMap = useMemo(() => new Map(clubs.map((c) => [c.id, c.name])), [clubs]);
  const studentNames = useMemo(
    () => Array.from(new Set(students.map((s) => s.name.trim().toUpperCase()))).sort(),
    [students]
  );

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
                    <div
                      key={row.id}
                      className="p-3 rounded-xl bg-[var(--bg-subtle)] border border-[var(--border-line)] text-xs"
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
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Results List (scrollable container so it stays sleek and compact) */}
      {filtered.length === 0 ? (
        <div className="bg-[var(--bg-surface)] border border-[var(--border-line)] rounded-2xl p-12 text-center text-sm text-[var(--ink-muted)]">
          No competition results matched your search.
        </div>
      ) : (
        <div className="space-y-6 max-h-[1250px] overflow-y-auto pr-1">
          {filtered.map((result) => (
            <PodiumResultCard
              key={result.id}
              result={result}
              clubName={clubMap.get(result.clubId) || 'AL-MISBAH FRIENDS'}
              onSelectWinner={onSelectPerson}
            />
          ))}
        </div>
      )}
    </div>
  );
}
